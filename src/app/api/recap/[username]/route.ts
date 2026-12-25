import { absoluteUrl } from "@/lib/app-url";
import { sparkline } from "@/lib/utils/sparkline";
import { longDate, number, plural, shortDate } from "@/lib/utils/dates";
import { loadYear } from "@/lib/recap/data";
import { YEAR } from "@/constants";
import { needsHumanCheck } from "@/lib/security/access";

const paint = (code: string) => (text: string) => `\x1b[${code}m${text}\x1b[0m`;
const green = paint("32");
const dim = paint("2");
const bold = paint("1");

export async function GET(
  _: Request,
  { params }: RouteContext<"/api/recap/[username]">,
) {
  const { username } = await params;
  if (await needsHumanCheck(username)) {
    return new Response(
      `\n  Nobody has opened this recap yet. Open it once in a browser:\n  ${absoluteUrl(encodeURIComponent(username))}\n\n`,
      { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
  const result = await loadYear(username);
  const reply = (lines: string[], status = 200) =>
    new Response(
      `\n${lines.map((line) => (line ? `  ${line}` : "")).join("\n")}\n\n`,
      { status, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  if (!result.ok) {
    const [text, status] = {
      missing: ["GitHub has nobody by that name.", 404],
      organization: ["That's an organization. Try one of its people.", 404],
      limited: ["GitHub is limiting requests. Try again in a minute.", 503],
      failed: ["Couldn't read GitHub. Try again in a moment.", 502],
    }[result.reason] as [string, number];
    return reply([text], status);
  }

  const { profile, stats, milestones } = result.data;
  const facts: [string, string][] = [
    ["contributions", number(stats.total)],
    ["active days", `${stats.activeDays} of ${stats.daysSoFar}`],
    ["longest streak", plural(stats.streak?.days ?? 0, "day")],
  ];
  if (stats.busiestDay)
    facts.push([
      "best day",
      `${number(stats.busiestDay.count)} on ${longDate(stats.busiestDay.date)}`,
    ]);
  return reply([
    `${bold(profile.login)} ${dim(String(YEAR))}`,
    "",
    green(sparkline(stats.weeks.map((week) => week.count))),
    "",
    ...facts.map(([label, value]) => `${dim(label.padEnd(16))}${value}`),
    "",
    ...milestones.map(
      (milestone) =>
        `${dim(shortDate(milestone.date).padEnd(8))}${milestone.title}`,
    ),
    "",
    `${dim("watch it")}  ${absoluteUrl(profile.login)}`,
  ]);
}
