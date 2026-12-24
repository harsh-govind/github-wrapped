import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { number, plural, shortDate, yearFraction } from "@/lib/dates";
import { hillPath } from "@/lib/hills";
import { monthName } from "@/lib/milestones";
import { loadYear } from "@/lib/year";

const CAPS = { contributions: "#e0a100", code: "#0b7a4b", repositories: "#4a8fe8", rhythm: "#8a2d5c" };
const font = (weight: 700 | 900) =>
  readFile(join(process.cwd(), `assets/overpass-latin-${weight}-normal.woff`));

export async function GET(_: Request, { params }: RouteContext<"/[username]/[year]/card">) {
  const { username, year: yearText } = await params;
  const result = await loadYear(username, yearText);
  if (!result.ok) {
    const status = result.reason === "limited" ? 503 : result.reason === "failed" ? 502 : 404;
    return new Response("No card for this year", { status });
  }

  const { profile, stats, year, milestones } = result.data;
  const [bold, black] = await Promise.all([font(700), font(900)]);
  const rows = [
    ["Active days", number(stats.activeDays)],
    ["Longest streak", plural(stats.streak?.days ?? 0, "day")],
    ["Busiest day", stats.busiestDay ? shortDate(stats.busiestDay.date) : "None"],
    ["Busiest month", stats.total ? monthName(stats.busiestMonth.month) : "None"],
  ];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#d6e5eb", fontFamily: "Overpass", fontWeight: 700 }}>
        <div style={{ display: "flex", margin: "40px 48px 0", padding: 8, background: "#00694a", borderRadius: 28 }}>
          <div style={{ display: "flex", flex: 1, justifyContent: "space-between", border: "4px solid #fff", borderRadius: 21, padding: "26px 40px 22px", color: "#fff" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", fontSize: 34 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={profile.avatar} width={56} height={56} alt="" style={{ borderRadius: 28, marginRight: 16 }} />
                {`${profile.login} in ${year}`}
              </div>
              <div style={{ display: "flex", fontWeight: 900, fontSize: 150, lineHeight: 1, marginTop: 24, letterSpacing: -4 }}>{number(stats.total)}</div>
              <div style={{ display: "flex", fontSize: 34 }}>contributions</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 430 }}>
              {rows.map(([label, value]) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 32, padding: "9px 0" }}>
                  <span>{label}</span>
                  <span style={{ fontWeight: 900 }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", position: "relative", flex: 1, alignItems: "flex-end" }}>
          <svg width="1200" height="150" viewBox="0 0 1000 100" preserveAspectRatio="none">
            <path fill="#2e8b62" d={hillPath(stats.weeks, year, Math.max(...stats.weeks.map((w) => w.count)))} />
          </svg>
          {milestones.map((milestone) => (
            <div key={milestone.id} style={{ position: "absolute", bottom: 0, left: Math.min(yearFraction(milestone.date) * 1200 - 11, 1174), display: "flex", flexDirection: "column", width: 26, height: 38, background: "#fff", border: "2px solid #2b3134", borderRadius: "13px 13px 0 0" }}>
              <div style={{ display: "flex", height: 16, background: CAPS[milestone.kind], borderRadius: "11px 11px 0 0" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 44, background: "#2b3134", padding: "0 20px" }}>
          {Array.from({ length: 18 }, (_, i) => (
            <div key={i} style={{ width: 34, height: 5, background: "#f2c230" }} />
          ))}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=3600" },
      fonts: [
        { name: "Overpass", data: bold, weight: 700 },
        { name: "Overpass", data: black, weight: 900 },
      ],
    },
  );
}
