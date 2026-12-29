import "server-only";

import { MINUTE_MS, SEARCH_MAX_WAIT } from "@/constants";
import type { SearchBudget } from "@/types";

const shared = globalThis as unknown as {
  searchBudgets?: Map<string, SearchBudget>;
};

export const searchBudgets = (shared.searchBudgets ??= new Map<
  string,
  SearchBudget
>());

function budgetFor(key: string): SearchBudget {
  const now = Date.now();
  for (const [known, budget] of searchBudgets) {
    budget.sent = budget.sent.filter((at) => now - at < MINUTE_MS);
    if (!budget.sent.length && budget.blockedUntil <= now) {
      searchBudgets.delete(known);
    }
  }
  const budget = searchBudgets.get(key) ?? { sent: [], blockedUntil: 0 };
  searchBudgets.set(key, budget);
  return budget;
}

export async function takeSearch(
  key: string,
  limit: number,
  isBackground: boolean,
): Promise<number | null> {
  const giveUpAt = Date.now() + (isBackground ? 0 : SEARCH_MAX_WAIT);
  while (true) {
    const { sent, blockedUntil } = budgetFor(key);
    const now = Date.now();
    if (blockedUntil <= now && sent.length < limit) {
      sent.push(now);
      return null;
    }
    const next = isBackground ? sent.at(-1) : sent.at(-limit);
    const freeAt = Math.max(
      blockedUntil,
      next !== undefined && sent.length >= limit ? next + MINUTE_MS : 0,
    );
    if (freeAt > giveUpAt) return freeAt;
    await new Promise((done) => setTimeout(done, freeAt - now + 1));
  }
}

export function blockSearches(key: string, until: number) {
  const budget = budgetFor(key);
  budget.blockedUntil = Math.max(budget.blockedUntil, until);
}
