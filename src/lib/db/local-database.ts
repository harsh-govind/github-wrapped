import { mkdir } from "node:fs/promises";
import { createServer } from "node:net";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

import type { LocalDatabase, LocalDatabaseOptions } from "@/types";

const findPort = (port: number) =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const address = server.address();
      server.close(() =>
        resolve(typeof address === "object" && address ? address.port : port),
      );
    });
  });

export async function startLocalDatabase({
  path,
  port: wanted = 0,
}: LocalDatabaseOptions = {}): Promise<LocalDatabase> {
  const port = await findPort(wanted);
  if (path) await mkdir(path, { recursive: true });
  const db = await PGlite.create(path);
  const server = new PGLiteSocketServer({
    db,
    port,
    host: "127.0.0.1",
    maxConnections: 20,
  });
  await server.start();
  return {
    url: `postgresql://postgres@127.0.0.1:${port}/postgres?sslmode=disable`,
    stop: async () => {
      await server.stop();
      await db.close();
    },
  };
}
