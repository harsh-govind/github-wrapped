import type { Person } from "@/types";

export type GlobeProps = { places: LivePlace[]; you: Place | null };

export type Vector = [number, number, number];

export type LiveState = Live & { you: Place | null };

export type LivePlace = Place & { now: number; week: number };

export type Live = {
  here: number;
  watching: number;
  week: number;
  places: LivePlace[];
  latest: (Pick<Person, "id" | "login"> & { secondsAgo: number })[];
  people: number;
};
export type Place = { country: string; lat: number; lon: number };

export type CheckIn = { id: string; zone: string; login: string | null };
