import { getStars } from "@/lib/github/stars";
import { number } from "@/lib/utils/dates";

export async function StarCount() {
  const stars = await getStars();
  return stars === null ? null : <b className="star-count">{number(stars)}</b>;
}
