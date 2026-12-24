import { LAND_BITS, LAND_STEP } from "@/constants/land.constants";

export function landPoints(): [number, number][] {
  const bytes = atob(LAND_BITS);
  const points: [number, number][] = [];
  let bit = 0;
  for (let lat = -90 + LAND_STEP / 2; lat < 90; lat += LAND_STEP) {
    const count = Math.max(
      1,
      Math.round((Math.cos((lat * Math.PI) / 180) * 360) / LAND_STEP),
    );
    for (let i = 0; i < count; i++, bit++) {
      if (bytes.charCodeAt(bit >> 3) & (1 << (bit & 7)))
        points.push([lat, -180 + ((i + 0.5) * 360) / count]);
    }
  }
  return points;
}
