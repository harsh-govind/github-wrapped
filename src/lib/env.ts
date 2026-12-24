import type { AppEnv } from "@/types";

export function appEnv(): AppEnv {
  if (process.env.APP_ENV) return process.env.APP_ENV as AppEnv;
  return process.env.NODE_ENV === "production" ? "production" : "local";
}
