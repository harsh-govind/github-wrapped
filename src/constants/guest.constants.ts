import type { Guest } from "@/types";

export const GUEST_STORAGE_KEY = "github-recap:guest";

export const EMPTY_GUEST: Guest = { me: null, recent: [], starAsked: false };

export const RECENT_LIMIT = 6;

export const CHEER_EVENT = "github-wrapped:cheer";
