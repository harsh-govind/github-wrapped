import { checkIn, readLive, type Live } from "@/lib/live";
import { isUsername } from "@/lib/username";
import { placeOf } from "@/lib/zones";

// Everyone gets the same answer, so a busy moment reads it once every couple of seconds.
let shared: { at: number; live: Promise<Live> } | null = null;

/** A tab saying it is still open. Answers with the state of the site. */
export async function POST(request: Request) {
  if ((request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin") return new Response(null, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const { id, zone, login } = (body ?? {}) as Record<string, unknown>;
  if (typeof id !== "string" || !/^[a-z0-9]{16,40}$/.test(id) || typeof zone !== "string") {
    return new Response(null, { status: 400 });
  }
  await checkIn({ id, zone, login: typeof login === "string" && isUsername(login) ? login : null });
  if (!shared || Date.now() - shared.at > 2000) {
    const live = readLive();
    shared = { at: Date.now(), live };
    live.catch(() => { shared = null; });
  }
  return Response.json({ ...(await shared.live), you: placeOf(zone) ?? null }, { headers: { "Cache-Control": "no-store" } });
}
