/** Where the site lives. Shown on cards, and used for links whenever it runs in production. */
export const HOST = "githubrecap.devs.dev";

/**
 * The address to put in QR codes, share links and sign-in. Null in development, where the
 * address of the request is the right one. SITE_URL overrides it, for a preview or a test.
 */
export const siteAddress: string | null = process.env.SITE_URL
  ? new URL(process.env.SITE_URL).origin
  : process.env.NODE_ENV === "production"
    ? `https://${HOST}`
    : null;
