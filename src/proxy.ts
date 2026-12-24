import { NextResponse, type NextRequest } from "next/server";
import { PAGES } from "@/constants";

export function proxy(request: NextRequest) {
  if (PAGES.has(request.nextUrl.pathname.slice(1))) return NextResponse.next();
  return NextResponse.rewrite(
    new URL(`/api/recap${request.nextUrl.pathname}`, request.url),
  );
}

export const config = {
  matcher: [
    {
      source: "/:username([A-Za-z0-9][A-Za-z0-9-]{0,38})",
      has: [
        {
          type: "header",
          key: "user-agent",
          value: "(curl|Wget|HTTPie|xh)/.*",
        },
      ],
    },
  ],
};
