import type { Place } from "@/types";
import { TIME_ZONES, TIME_ZONE_ALIASES } from "@/constants/zones.constants";

const rows = (text: string) =>
  text
    .trim()
    .split("\n")
    .map((line) => line.split(" "));
const places = new Map<string, Place>(
  rows(TIME_ZONES).map(([zone, country, lat, lon]) => [
    zone,
    { country, lat: Number(lat), lon: Number(lon) },
  ]),
);
for (const [alias, zone] of rows(TIME_ZONE_ALIASES))
  places.set(alias, places.get(zone)!);

export const placeOf = (zone: string): Place | undefined => places.get(zone);
