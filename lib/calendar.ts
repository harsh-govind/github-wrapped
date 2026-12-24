import { GitHubError } from "./api.ts";

export type Day = { date: string; count: number; level: number };

/**
 * The public contribution calendar, the same one shown on a profile page. There is no
 * REST endpoint for it and GraphQL requires a token, so this reads the HTML fragment.
 */
export async function fetchCalendar(login: string, year: number): Promise<Day[]> {
  const response = await fetch(
    `https://github.com/users/${login}/contributions?from=${year}-01-01&to=${year}-12-31`,
    { headers: { "User-Agent": "github-recap" }, signal: AbortSignal.timeout(15_000) },
  );
  if (response.status === 404) throw new GitHubError("missing");
  if (response.status === 429) throw new GitHubError("limited");
  if (!response.ok) throw new GitHubError("failed");
  const html = await response.text();

  const counts = new Map<string, number>();
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)/g)) {
    counts.set(id, parseInt(text.replaceAll(",", ""), 10) || 0);
  }

  const today = new Date().toISOString().slice(0, 10);
  const days: Day[] = [];
  for (const [cell] of html.matchAll(/<td[^>]*\bdata-date="[^>]*>/g)) {
    const attribute = (name: string) => cell.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
    const date = attribute("data-date");
    if (!date.startsWith(`${year}-`) || date > today) continue;
    days.push({
      date,
      count: counts.get(attribute("id")) ?? 0,
      level: Number(attribute("data-level")) || 0,
    });
  }
  // An empty or tooltip-less page means GitHub changed its markup, not a quiet year.
  if (days.length === 0 || counts.size === 0) throw new GitHubError("failed");
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
