import { LIVE_SHARED_FOR, VISIT_ID_PATTERN } from "@/constants";
import { isUsername } from "@/lib/github/username";
import { checkIn, readLive } from "@/lib/live/data";
import { placeOf } from "@/lib/live/zones";
import { isSameOrigin, readBody } from "@/lib/utils/request";
import type { Live } from "@/types";

let shared: { at: number; live: Promise<Live> } | null = null;

function readShared() {
  if (!shared || Date.now() - shared.at > LIVE_SHARED_FOR) {
    const live = readLive();
    shared = { at: Date.now(), live };
    live.catch(() => {
      shared = null;
    });
  }
  return shared.live;
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const { id, zone, login } = await readBody(request);
  if (
    typeof id !== "string" ||
    typeof zone !== "string" ||
    !VISIT_ID_PATTERN.test(id)
  ) {
    return new Response(null, { status: 400 });
  }
  await checkIn({
    id,
    zone,
    login: typeof login === "string" && isUsername(login) ? login : null,
  });
  return Response.json(
    { ...(await readShared()), you: placeOf(zone) ?? null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
