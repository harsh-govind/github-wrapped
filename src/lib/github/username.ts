import { GITHUB_PAGES, USERNAME_PATTERN } from "@/constants";

export const isUsername = (value: string) => USERNAME_PATTERN.test(value);

export function parseUsername(input: string): string | null {
  const value = input.trim();
  const url = value.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)/i);
  const name = url ? url[1] : value.replace(/^@/, "");
  if (!isUsername(name)) return null;
  if (url && GITHUB_PAGES.has(name.toLowerCase())) return null;
  return name;
}
