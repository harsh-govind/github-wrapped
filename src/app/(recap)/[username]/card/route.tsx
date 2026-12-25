import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import {
  daysInYear,
  longDate,
  number,
  plural,
  utcTime,
  weekday,
} from "@/lib/utils/dates";
import { loadYear } from "@/lib/recap/data";
import {
  APP_HOST,
  CARD_THEMES,
  CARD_DIM,
  CARD_LINE,
  FIRST_DAY,
  GITHUB_MARK,
  SHARE_IMAGE_PATH,
} from "@/constants";
import type { CornersProps } from "@/types";
import { needsHumanCheck } from "@/lib/security/access";
import { absoluteUrl } from "@/lib/app-url";

const asset = (name: string) => readFile(join(process.cwd(), "assets", name));

export async function GET(
  request: Request,
  { params }: RouteContext<"/[username]/card">,
) {
  const { username } = await params;
  if (await needsHumanCheck(username)) {
    return Response.redirect(absoluteUrl(SHARE_IMAGE_PATH), 307);
  }
  const result = await loadYear(username);
  if (!result.ok) {
    const status =
      result.reason === "limited"
        ? 503
        : result.reason === "failed"
          ? 502
          : 404;
    return new Response("No card for this year", { status });
  }

  const query = new URL(request.url).searchParams;
  const tall = query.get("shape") === "tall";
  const { accent, levels } =
    CARD_THEMES[query.get("color") ?? "green"] ?? CARD_THEMES.green;
  const { profile, stats, year, days, pulls } = result.data;
  const [bold, sans, medium, mono] = await Promise.all([
    asset("geist-sans-latin-600-normal.woff"),
    asset("geist-sans-latin-400-normal.woff"),
    asset("geist-sans-latin-500-normal.woff"),
    asset("commit-mono-latin-400-normal.woff"),
  ]);
  const facts: [string, string, string?][] = [
    ["Longest streak", plural(stats.streak?.days ?? 0, "day")],
    ["Active days", `${stats.activeDays} of ${stats.daysSoFar}`],
  ];
  if (stats.busiestDay)
    facts.push([
      "Best day",
      `${number(stats.busiestDay.count)} on ${longDate(stats.busiestDay.date)}`,
    ]);
  if (pulls?.merged) facts.push(["Pull requests merged", number(pulls.merged)]);

  const [width, height] = tall ? [1080, 1350] : [1600, 900];
  const pad = tall ? 76 : 84;
  const inner = width - pad * 2;
  const weeks = Math.ceil((daysInYear(year) + weekday(FIRST_DAY)) / 7);
  const graphHeight = (inner * 70) / (weeks * 10);
  const graph = (
    <svg width={inner} height={graphHeight} viewBox={`0 0 ${weeks * 10} 70`}>
      {Array.from({ length: daysInYear(year) }, (_, i) => {
        const slot = i + weekday(FIRST_DAY);
        return (
          <rect
            key={i}
            x={Math.floor(slot / 7) * 10 + 0.9}
            y={(slot % 7) * 10 + 0.9}
            width="8.2"
            height="8.2"
            fill={days[i] ? levels[days[i].level] : "#0f1012"}
          />
        );
      })}
    </svg>
  );
  const person = (
    <div style={{ display: "flex", alignItems: "center" }}>
      <img
        src={profile.avatar}
        width={76}
        height={76}
        alt=""
        style={{ marginRight: 24 }}
      />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontWeight: 500,
            fontSize: 34,
            lineHeight: 1.2,
          }}
        >
          {profile.name.slice(0, 28)}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginTop: 4,
            fontFamily: "Commit Mono",
            fontSize: 23,
            color: CARD_DIM,
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 16 16"
            style={{ marginRight: 12 }}
          >
            <path fill="#ffffff" d={GITHUB_MARK} />
          </svg>
          {profile.login}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-end",
          alignSelf: "flex-start",
          marginLeft: "auto",
          fontFamily: "Commit Mono",
        }}
      >
        <div style={{ display: "flex", fontSize: 25 }}>
          <span>{APP_HOST.split(".")[0]}</span>
          <span style={{ color: accent }}>
            {APP_HOST.slice(APP_HOST.indexOf("."))}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 10,
            fontSize: 19,
            color: CARD_DIM,
          }}
        >
          {utcTime(result.loadedAt)}
        </div>
      </div>
    </div>
  );
  const total = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        paddingTop: tall ? 34 : 0,
      }}
    >
      <div
        style={{
          display: "flex",
          fontWeight: 600,
          fontSize: 240,
          lineHeight: 0.8,
          letterSpacing: -15,
          marginLeft: -12,
        }}
      >
        {number(stats.total)}
      </div>
      <div
        style={{
          display: "flex",
          fontWeight: 500,
          fontSize: tall ? 50 : 44,
          letterSpacing: -2,
          color: CARD_DIM,
          marginTop: 40,
        }}
      >
        <span>contributions in&nbsp;</span>
        <span style={{ color: "#f4f4f5" }}>{year}</span>
      </div>
    </div>
  );
  const list = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: tall ? inner : 520,
      }}
    >
      {facts.map(([label, value], i) => (
        <div
          key={label}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "16px 0",
            fontSize: tall ? 30 : 27,
            borderTop: i ? `1px solid ${CARD_LINE}` : "none",
          }}
        >
          <span style={{ color: CARD_DIM }}>{label}</span>
          <span style={{ fontWeight: 500 }}>{value}</span>
        </div>
      ))}
    </div>
  );
  const column = {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    width: "100%",
    padding: pad,
  } as const;

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background: "#000000",
        color: "#f4f4f5",
        fontFamily: "Geist",
      }}
    >
      <Corners width={width} height={height} />
      {tall ? (
        <div style={column}>
          {person}
          {total}
          {list}
          {graph}
        </div>
      ) : (
        <div style={column}>
          {person}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            {total}
            {list}
          </div>
          {graph}
        </div>
      )}
    </div>,
    {
      width,
      height,
      headers: { "Cache-Control": "public, max-age=3600" },
      fonts: [
        { name: "Geist", data: bold, weight: 600 },
        { name: "Geist", data: sans, weight: 400 },
        { name: "Geist", data: medium, weight: 500 },
        { name: "Commit Mono", data: mono, weight: 400 },
      ],
    },
  );
}

function Corners({ width, height }: CornersProps) {
  const [m, l] = [32, 26];
  const [r, b] = [width - m, height - m];
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", top: 0, left: 0 }}
    >
      <path
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.5"
        d={`M${m} ${m + l}V${m}H${m + l}M${r - l} ${m}H${r}V${m + l}M${r} ${b - l}V${b}H${r - l}M${m + l} ${b}H${m}V${b - l}`}
      />
    </svg>
  );
}
