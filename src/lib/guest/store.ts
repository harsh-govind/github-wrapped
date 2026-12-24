import { EMPTY_GUEST, GUEST_STORAGE_KEY, RECENT_LIMIT } from "@/constants";
import { isUsername } from "@/lib/github/username";
import type { Guest } from "@/types";

const listeners = new Set<() => void>();
let raw: string | null | undefined;
let guest = EMPTY_GUEST;

function read(): string | null {
  try {
    return localStorage.getItem(GUEST_STORAGE_KEY);
  } catch {
    return null;
  }
}

function parse(value: string | null): Guest {
  try {
    const saved = JSON.parse(value ?? "{}") as Partial<Guest>;
    const isName = (name: unknown): name is string =>
      typeof name === "string" && isUsername(name);
    return {
      me: isName(saved.me) ? saved.me : null,
      recent: Array.isArray(saved.recent) ? saved.recent.filter(isName) : [],
      starAsked: saved.starAsked === true,
    };
  } catch {
    return EMPTY_GUEST;
  }
}

export function getGuest(): Guest {
  const value = read();
  if (value !== raw) {
    raw = value;
    guest = parse(value);
  }
  return guest;
}

export function updateGuest(change: Partial<Guest>) {
  try {
    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify({ ...getGuest(), ...change }),
    );
  } catch {
    return;
  }
  for (const listener of listeners) listener();
}

export function rememberVisit(login: string) {
  const others = getGuest().recent.filter(
    (name) => name.toLowerCase() !== login.toLowerCase(),
  );
  updateGuest({ recent: [login, ...others].slice(0, RECENT_LIMIT) });
}

export function subscribeToGuest(listener: () => void) {
  listeners.add(listener);
  addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    removeEventListener("storage", listener);
  };
}
