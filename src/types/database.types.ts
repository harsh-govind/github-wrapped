export type LocalDatabaseOptions = { path?: string; port?: number };

export type LocalDatabase = { url: string; stop: () => Promise<void> };
