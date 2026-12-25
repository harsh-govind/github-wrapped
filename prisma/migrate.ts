import { config } from "dotenv";

import { migrate } from "@/lib/db/migrate";

config({ path: process.argv[2] ?? [".env.local", ".env"], quiet: true });

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL is empty. The local database updates by itself.");
  process.exit();
}
const applied = await migrate(url);
console.log(
  applied.length
    ? `Applied ${applied.join(", ")}`
    : "The database is up to date",
);
