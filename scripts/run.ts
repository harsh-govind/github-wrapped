import { spawn } from "node:child_process";
import { config } from "dotenv";

import { LOCAL_DATABASE_PATH, LOCAL_DATABASE_PORT } from "@/constants";
import { startLocalDatabase } from "@/lib/db/local-database";
import { migrate } from "@/lib/db/migrate";
import type { LocalDatabase } from "@/types";

config({ path: [".env.local", ".env"], quiet: true });

let local: LocalDatabase | null = null;
if (!process.env.DATABASE_URL) {
  local = await startLocalDatabase({
    path: LOCAL_DATABASE_PATH,
    port: LOCAL_DATABASE_PORT,
  }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "EADDRINUSE") throw error;
    console.error("The site is already running. Stop it first.");
    process.exit(1);
  });
  process.env.DATABASE_URL = local.url;
  process.env.DATABASE_POOL_SIZE = "1";
}
const applied = await migrate(
  process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
);
if (applied.length) console.log(`Applied ${applied.join(", ")}`);

const site = spawn("next", process.argv.slice(2), { stdio: "inherit" });
let isStopping = false;
const stop = (signal: NodeJS.Signals) => {
  if (isStopping) return;
  isStopping = true;
  site.kill(signal);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
site.on("exit", async (code) => {
  await local?.stop();
  process.exit(code ?? 0);
});
