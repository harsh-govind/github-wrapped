import type { Badge, Year } from "@/types";

export type CompareFormProps = { a?: string; b?: string };

export type Runner = { login: string; totals: number[] };

export type RaceProps = { a: Runner; b: Runner; year: number; first: string };

export type Round = { label: string; a: number; b: number };

export type CompareSide = { data: Year; badges: Badge[] };

export type RoundRowProps = { round: Round; index: number };
