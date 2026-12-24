import { config } from "dotenv";

import { YEAR } from "@/constants";

import { DEVELOPERS } from "./developers";

config({ path: [".env.local", ".env"], quiet: true });
delete process.env.DISCORD_WEBHOOK_URL;

const { prisma } = await import("@/lib/db/prisma");
const { api } = await import("@/lib/github/client");
const { fetchCalendar } = await import("@/lib/github/calendar");
const { missingFrom, recordDeveloper, syncPast } =
  await import("@/lib/leaderboard/sync");

for (const name of DEVELOPERS) {
  try {
    const user = await api<{ id: number; login: string; name: string | null }>(
      `/users/${name}`,
    );
    const days = await fetchCalendar(user.login, YEAR);
    await recordDeveloper(
      { id: user.id, login: user.login, name: user.name?.trim() || user.login },
      days,
    );
    console.log(`Added ${user.login}`);
  } catch (error) {
    console.log(`Skipped ${name}: ${(error as Error).message}`);
  }
}

await syncPast();
for (let turn = 0; turn < 10 && (await missingFrom(2022)) > 0; turn++) {
  await syncPast();
}
console.log(`${await prisma.developer.count()} people on the leaderboard`);
await prisma.$disconnect();
