import { startLocalDatabase } from "@/lib/db/local-database";
import { migrate } from "@/lib/db/migrate";

export async function prepareTestDatabase() {
  const { url, stop } = await startLocalDatabase();
  process.env.DATABASE_URL = url;
  delete process.env.DISCORD_WEBHOOK_URL;
  await migrate(url);
  return stop;
}
