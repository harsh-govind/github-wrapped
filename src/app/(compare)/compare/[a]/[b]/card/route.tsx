import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { runningTotal, verdict } from "@/lib/compare/rounds";
import { daysInYear, number } from "@/lib/utils/dates";
import { loadVersus } from "@/lib/compare/data";
import {
  APP_HOST,
  CARD_DIM,
  CARD_LIGHT,
  GITHUB_MARK,
  GREEN,
  VERSUS_CARD,
  YEAR,
  SHARE_IMAGE_PATH,
} from "@/constants";
import { needsHumanCheck } from "@/lib/security/access";
import { absoluteUrl } from "@/lib/app-url";

const asset = (name: string) => readFile(join(process.cwd(), "assets", name));

export async function GET(
  _: Request,
  { params }: RouteContext<"/compare/[a]/[b]/card">,
) {
  const { a, b } = await params;
  if (await needsHumanCheck(a, b)) {
    return Response.redirect(absoluteUrl(SHARE_IMAGE_PATH), 307);
  }
  const result = await loadVersus(a, b);
  if (!result.ok) {
    const status =
      result.reason === "limited"
        ? 503
        : result.reason === "failed"
          ? 502
          : 404;
    return new Response("No card for these two", { status });
  }
  const [bold, medium, mono] = await Promise.all([
    asset("geist-sans-latin-600-normal.woff"),
    asset("geist-sans-latin-500-normal.woff"),
    asset("commit-mono-latin-400-normal.woff"),
  ]);
  const sides = [result.a, result.b].map((data, i) => ({
    ...data,
    totals: runningTotal(data.days),
    color: i ? CARD_LIGHT : GREEN,
  }));
  const top = Math.max(1, ...sides.map(({ stats }) => stats.total));
  const line = (totals: number[]) =>
    totals
      .map(
        (value, i) =>
          `${i ? "L" : "M"}${((i / (daysInYear(YEAR) - 1)) * VERSUS_CARD.inner).toFixed(1)} ${(4 + (1 - value / top) * (VERSUS_CARD.chart - 8)).toFixed(1)}`,
      )
      .join("");

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: VERSUS_CARD.padding,
        background: "#000000",
        color: CARD_LIGHT,
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontWeight: 500,
          fontSize: 30,
          color: CARD_DIM,
        }}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 16 16"
          style={{ marginRight: 16 }}
        >
          <path fill="#ffffff" d={GITHUB_MARK} />
        </svg>
        <span>{YEAR}, head to head</span>
        <div
          style={{
            display: "flex",
            marginLeft: "auto",
            fontFamily: "Commit Mono",
            fontSize: 25,
            color: CARD_LIGHT,
          }}
        >
          <span>{APP_HOST.split(".")[0]}</span>
          <span style={{ color: GREEN }}>
            {APP_HOST.slice(APP_HOST.indexOf("."))}
          </span>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        {sides.map(({ profile, stats, color }, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              flexDirection: "column",
              width: VERSUS_CARD.inner / 2 - 30,
              alignItems: i ? "flex-end" : "flex-start",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexDirection: i ? "row-reverse" : "row",
              }}
            >
              <img
                src={profile.avatar}
                width={84}
                height={84}
                alt=""
                style={{ borderRadius: 24 }}
              />
              <div
                style={{
                  display: "flex",
                  margin: "0 24px",
                  fontWeight: 600,
                  fontSize: Math.min(46, 980 / profile.login.length),
                  letterSpacing: -2,
                }}
              >
                {profile.login}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 34,
                fontWeight: 600,
                fontSize: top > 99_999 ? 130 : 170,
                lineHeight: 0.85,
                letterSpacing: -10,
                color,
              }}
            >
              {number(stats.total)}
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 26,
                fontWeight: 500,
                fontSize: 32,
                color: CARD_DIM,
              }}
            >
              contributions
            </div>
          </div>
        ))}
      </div>
      <svg
        width={VERSUS_CARD.inner}
        height={VERSUS_CARD.chart}
        viewBox={`0 0 ${VERSUS_CARD.inner} ${VERSUS_CARD.chart}`}
      >
        {sides.toReversed().map(({ totals, color }, i) => (
          <path
            key={i}
            d={line(totals)}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div
        style={{
          display: "flex",
          fontWeight: 600,
          fontSize: 52,
          letterSpacing: -2,
        }}
      >
        {verdict(result.a.profile.login, result.b.profile.login, result.rounds)}
      </div>
    </div>,
    {
      width: VERSUS_CARD.width,
      height: VERSUS_CARD.height,
      headers: { "Cache-Control": "public, max-age=3600" },
      fonts: [
        { name: "Geist", data: bold, weight: 600 },
        { name: "Geist", data: medium, weight: 500 },
        { name: "Commit Mono", data: mono, weight: 400 },
      ],
    },
  );
}
