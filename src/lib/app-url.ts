import { APP_HOST } from "@/constants";

export const siteAddress: string | null = process.env.SITE_URL
  ? new URL(process.env.SITE_URL).origin
  : process.env.NODE_ENV === "production"
    ? `https://${APP_HOST}`
    : null;
