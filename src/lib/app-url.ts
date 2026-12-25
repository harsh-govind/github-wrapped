import { APP_HOST } from "@/constants";

export const APP_URL = process.env.SITE_URL
  ? new URL(process.env.SITE_URL).origin
  : `https://${APP_HOST}`;

export const absoluteUrl = (path: string) => new URL(path, APP_URL).toString();

export const AUTH_URL =
  process.env.NODE_ENV === "production" || process.env.SITE_URL
    ? APP_URL
    : `http://localhost:${process.env.PORT ?? 3000}`;
