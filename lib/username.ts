const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

// First path segments on github.com that are pages rather than people.
const NOT_PEOPLE = new Set([
  "about", "apps", "collections", "customer-stories", "enterprise", "explore", "features",
  "issues", "login", "marketplace", "new", "notifications", "orgs", "pricing", "pulls",
  "search", "security", "settings", "signup", "sponsors", "topics", "trending",
]);

export const isUsername = (value: string) => USERNAME.test(value);

/**
 * Accepts a profile URL, a repository URL (uses its owner), "@name" or a bare name.
 * Returns null when there is no plausible username in the input.
 */
export function parseUsername(input: string): string | null {
  const value = input.trim();
  const url = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)/i);
  const name = url ? url[1] : value.replace(/^@/, "");
  if (!isUsername(name)) return null;
  if (url && NOT_PEOPLE.has(name.toLowerCase())) return null;
  return name;
}
