import { NextResponse, type NextRequest } from "next/server";

/** `curl site/torvalds` gets the recap as text; browsers get the page. */
export function proxy(request: NextRequest) {
  return NextResponse.rewrite(new URL(`/api/recap${request.nextUrl.pathname}`, request.url));
}

// Next reads this at build time, so it has to be written out in full.
export const config = {
  matcher: [
    {
      source: "/:username([A-Za-z0-9][A-Za-z0-9-]{0,38})",
      has: [{ type: "header", key: "user-agent", value: "(curl|Wget|HTTPie|xh)/.*" }],
    },
  ],
};
