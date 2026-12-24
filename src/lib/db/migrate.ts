import { mkdir, readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createClient } from "@libsql/client";

import { MIGRATIONS_PATH } from "@/constants";

export async function migrate(url: string, authToken?: string) {
  if (url.startsWith("file:")) {
    await mkdir(dirname(url.slice("file:".length)), { recursive: true });
  }
  const client = createClient({ url, authToken });
  try {
    if (url.startsWith("file:")) {
      await client.execute("pragma journal_mode = wal");
    }
    await client.execute(
      "create table if not exists _migration (name text primary key, appliedAt integer not null)",
    );
    const { rows } = await client.execute("select name from _migration");
    const applied = new Set(rows.map((row) => String(row.name)));
    const folders = (await readdir(MIGRATIONS_PATH, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory() && !applied.has(entry.name))
      .map((entry) => entry.name)
      .sort();
    for (const name of folders) {
      const sql = await readFile(
        join(MIGRATIONS_PATH, name, "migration.sql"),
        "utf8",
      );
      await client.executeMultiple(
        `begin;\n${sql}\ninsert into _migration values ('${name}', ${Date.now()});\ncommit;`,
      );
    }
    return folders;
  } finally {
    client.close();
  }
}
