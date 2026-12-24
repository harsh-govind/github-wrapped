import { checkIn, readLive } from "@/lib/live/data";
import { isUsername } from "@/lib/github/username";
import { placeOf } from "@/lib/live/zones";
import type { Live } from "@/types";

let shared: { at: number; live: Promise<Live> } | null = null;

export async function POST(request: Request) {
  if (
    (request.headers.get("sec-fetch-site") ?? "same-origin") !== "same-origin"
  )
    return new Response(null, { status: 403 });
  const body: unknown = await request.json().catch(() => null);
  const { id, zone, login } = (body ?? {}) as Record<string, unknown>;
  if (
    typeof id !== "string" ||
    !/^[a-z0-9]{16,40}$/.test(id) ||
    typeof zone !== "string"
  ) {
    return new Response(null, { status: 400 });
  }
  await checkIn({
    id,
    zone,
    login: typeof login === "string" && isUsername(login) ? login : null,
  });
  if (!shared || Date.now() - shared.at > 2000) {
    const live = readLive();
    shared = { at: Date.now(), live };
    live.catch(() => {
      shared = null;
    });
  }
  return Response.json(
    { ...(await shared.live), you: placeOf(zone) ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
