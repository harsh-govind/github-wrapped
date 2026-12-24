import { config } from "dotenv";

import { LOCAL_DATABASE_URL } from "@/constants";
import { migrate } from "@/lib/db/migrate";

config({ path: [".env.local", ".env"], quiet: true });

const applied = await migrate(
  process.env.DATABASE_URL || LOCAL_DATABASE_URL,
  process.env.DATABASE_AUTH_TOKEN || undefined,
);
console.log(
  applied.length
    ? `Applied ${applied.join(", ")}`
    : "The database is up to date",
);
