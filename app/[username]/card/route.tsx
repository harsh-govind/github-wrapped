import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { encode } from "uqr";
import { HOST } from "@/lib/address";
import { siteOrigin } from "@/lib/auth";
import { encodeCard } from "@/lib/card";
import { dayOf, daysInYear, longDate, number, plural, weekday } from "@/lib/dates";
import { FIRST_DAY } from "@/lib/edition";
import { GITHUB_MARK } from "@/lib/github-mark";
import { GREEN, LEVELS } from "@/lib/palette";
import { loadYear } from "@/lib/year";

const asset = (name: string) => readFile(join(process.cwd(), "assets", name));
const DIM = "#8d8d96";
const LINE = "rgba(255,255,255,0.13)";

/** `?shape=tall` is 4:5, the tallest a post shows without cropping. The default is 16:9. */
export async function GET(request: Request, { params }: RouteContext<"/[username]/card">) {
  const { username } = await params;
  const result = await loadYear(username);
  if (!result.ok) {
    const status = result.reason === "limited" ? 503 : result.reason === "failed" ? 502 : 404;
    return new Response("No card for this year", { status });
  }

  const tall = new URL(request.url).searchParams.get("shape") === "tall";
  const { profile, stats, year, days, pulls } = result.data;
  const [serif, sans, medium, mono] = await Promise.all([
    asset("instrument-serif-latin-400-normal.woff"), asset("geist-sans-latin-400-normal.woff"),
    asset("geist-sans-latin-500-normal.woff"), asset("commit-mono-latin-400-normal.woff"),
  ]);
  const code = await encodeCard({
    login: profile.login, year, total: stats.total, activeDays: stats.activeDays,
    streak: stats.streak?.days ?? 0, best: stats.busiestDay?.count ?? 0, issued: dayOf(Date.now()),
  });
  const verify = `${siteOrigin(request)}/v/${code}`;

  const facts: [string, string, string?][] = [
    ["Longest streak", plural(stats.streak?.days ?? 0, "day")],
    ["Active days", `${stats.activeDays} of ${stats.daysSoFar}`],
  ];
  if (stats.busiestDay) facts.push(["Best day", `${number(stats.busiestDay.count)} on ${longDate(stats.busiestDay.date)}`]);
  if (pulls?.merged) facts.push(["Pull requests merged", number(pulls.merged)]);

  const [width, height] = tall ? [1080, 1350] : [1600, 900];
  const pad = tall ? 76 : 84;
  const inner = width - pad * 2;
  const codeSize = tall ? 176 : 164;
  // The graph is as wide as the space allows, and seven rows of the same squares tall.
  const weeks = Math.ceil((daysInYear(year) + weekday(FIRST_DAY)) / 7);
  const graphWidth = tall ? inner : inner - codeSize - 40;
  const graphHeight = (graphWidth * 70) / (weeks * 10);
  const graph = (
    <svg width={graphWidth} height={graphHeight} viewBox={`0 0 ${weeks * 10} 70`}>
      {Array.from({ length: daysInYear(year) }, (_, i) => {
        const slot = i + weekday(FIRST_DAY);
        return (
          <rect
            key={i} x={Math.floor(slot / 7) * 10 + 0.9} y={(slot % 7) * 10 + 0.9} width="8.2" height="8.2"
            fill={days[i] ? LEVELS[days[i].level] : "#0f1012"}
          />
        );
      })}
    </svg>
  );
  const person = (
    <div style={{ display: "flex", alignItems: "center" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={profile.avatar} width={76} height={76} alt="" style={{ marginRight: 24 }} />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontWeight: 500, fontSize: 34, lineHeight: 1.2 }}>{profile.name.slice(0, 28)}</div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 4, fontFamily: "Commit Mono", fontSize: 23, color: DIM }}>
          <svg width="24" height="24" viewBox="0 0 16 16" style={{ marginRight: 12 }}><path fill="#ffffff" d={GITHUB_MARK} /></svg>
          {profile.login}
        </div>
      </div>
      <div style={{ display: "flex", alignSelf: "flex-start", marginLeft: "auto", fontFamily: "Commit Mono", fontSize: 25 }}>
        <span>{HOST.split(".")[0]}</span><span style={{ color: GREEN }}>{HOST.slice(HOST.indexOf("."))}</span>
      </div>
    </div>
  );
  const total = (
    <div style={{ display: "flex", flexDirection: "column", paddingTop: tall ? 34 : 0 }}>
      <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: 330, lineHeight: 0.8, letterSpacing: -14, marginLeft: -10 }}>
        {number(stats.total)}
      </div>
      <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: tall ? 72 : 64, letterSpacing: -1.5, color: DIM, marginTop: 36 }}>
        <span>contributions in&nbsp;</span><span style={{ color: "#f4f4f5" }}>{year}</span>
      </div>
    </div>
  );
  const list = (
    <div style={{ display: "flex", flexDirection: "column", width: tall ? inner : 520 }}>
      {facts.map(([label, value], i) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "16px 0", fontSize: tall ? 30 : 27, borderTop: i ? `1px solid ${LINE}` : "none" }}>
          <span style={{ color: DIM }}>{label}</span>
          <span style={{ fontWeight: 500 }}>{value}</span>
        </div>
      ))}
    </div>
  );
  const proof = <Code text={verify} size={codeSize} />;
  // The image renderer lays out fragments as rows, so each shape is one column of its own.
  const column = { display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", padding: pad } as const;

  return new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", background: "#08080a", color: "#f4f4f5", fontFamily: "Geist" }}>
        <Corners width={width} height={height} />
        {tall ? (
          <div style={column}>
            {person}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>{total}{proof}</div>
            {list}
            {graph}
          </div>
        ) : (
          <div style={column}>
            {person}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>{total}{list}</div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>{graph}{proof}</div>
          </div>
        )}
      </div>
    ),
    {
      width, height,
      headers: { "Cache-Control": "public, max-age=3600" },
      fonts: [
        { name: "Instrument Serif", data: serif, weight: 400 },
        { name: "Geist", data: sans, weight: 400 },
        { name: "Geist", data: medium, weight: 500 },
        { name: "Commit Mono", data: mono, weight: 400 },
      ],
    },
  );
}

/** Dark on light, because many phone cameras won't read an inverted code. */
function Code({ text, size }: { text: string; size: number }) {
  const { data, size: modules } = encode(text, { ecc: "L", border: 2 });
  let path = "";
  data.forEach((row, y) => row.forEach((on, x) => { if (on) path += `M${x} ${y}h1v1h-1z`; }));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${modules} ${modules}`} shapeRendering="crispEdges">
      <rect width={modules} height={modules} fill="#f4f4f5" />
      <path d={path} fill="#08080a" />
    </svg>
  );
}

function Corners({ width, height }: { width: number; height: number }) {
  const [m, l] = [32, 26];
  const [r, b] = [width - m, height - m];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", top: 0, left: 0 }}>
      <path
        fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5"
        d={`M${m} ${m + l}V${m}H${m + l}M${r - l} ${m}H${r}V${m + l}M${r} ${b - l}V${b}H${r - l}M${m + l} ${b}H${m}V${b - l}`}
      />
    </svg>
  );
}
