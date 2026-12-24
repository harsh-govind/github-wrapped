import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { migrate } from "@/lib/db/migrate";

export async function prepareTestDatabase() {
  const url = `file:${join(mkdtempSync(join(tmpdir(), "recap-")), "test.db")}`;
  process.env.DATABASE_URL = url;
  delete process.env.DISCORD_WEBHOOK_URL;
  await migrate(url);
}
