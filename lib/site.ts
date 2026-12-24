import "server-only";
import { headers } from "next/headers";
import { siteAddress } from "./address";

/** The address visitors see, for things they copy out of the page. */
export async function siteUrl(): Promise<string> {
  if (siteAddress) return siteAddress;
  const incoming = await headers();
  const host = incoming.get("x-forwarded-host") ?? incoming.get("host") ?? "localhost:3000";
  const protocol = incoming.get("x-forwarded-proto") ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https");
  return `${protocol}://${host}`;
}
