import { after } from "next/server";

import { CLIENT_LOG_KINDS, EVENTS_PER_MINUTE } from "@/constants";
import { currentMember } from "@/lib/auth/session";
import { logEvent } from "@/lib/logging/discord";
import { createLimiter } from "@/lib/utils/limiter";
import { deviceOf, isSameOrigin, readBody } from "@/lib/utils/request";
import type { LogKind } from "@/types";

const allow = createLimiter(EVENTS_PER_MINUTE);

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const { kind, path, detail } = await readBody(request);
  if (
    typeof kind !== "string" ||
    typeof path !== "string" ||
    !CLIENT_LOG_KINDS.has(kind as LogKind)
  ) {
    return new Response(null, { status: 400 });
  }
  if (!allow()) return new Response(null, { status: 429 });
  const me = await currentMember();
  after(() =>
    logEvent({
      kind: kind as LogKind,
      login: me?.login,
      path: path.slice(0, 120),
      fields: {
        Details: typeof detail === "string" ? detail.slice(0, 120) : undefined,
        By: me ? undefined : "Someone not signed in",
        Device: deviceOf(request.headers.get("user-agent")),
      },
    }),
  );
  return new Response(null, { status: 204 });
}
