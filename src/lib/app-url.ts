import { APP_HOST } from "@/constants";

export const APP_URL = process.env.SITE_URL
  ? new URL(process.env.SITE_URL).origin
  : `https://${APP_HOST}`;

export const absoluteUrl = (path: string) => new URL(path, APP_URL).toString();
