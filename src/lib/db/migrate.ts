import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";

import { MIGRATIONS_PATH } from "@/constants";

export async function migrate(connectionString: string): Promise<string[]> {
  const client = new Client({ connectionString });
  await client.connect();
  try {
    await client.query(
      `create table if not exists "_migration" (name text primary key, "appliedAt" timestamptz not null default now())`,
    );
    const { rows } = await client.query<{ name: string }>(
      `select name from "_migration"`,
    );
    const applied = new Set(rows.map(({ name }) => name));
    const waiting = (await readdir(MIGRATIONS_PATH, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory() && !applied.has(entry.name))
      .map(({ name }) => name)
      .sort();
    for (const name of waiting) {
      const sql = await readFile(
        join(MIGRATIONS_PATH, name, "migration.sql"),
        "utf8",
      );
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query(`insert into "_migration" (name) values ($1)`, [
          name,
        ]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
    return waiting;
  } finally {
    await client.end();
  }
}
