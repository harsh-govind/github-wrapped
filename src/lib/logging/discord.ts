import "server-only";

import {
  APP_HOST,
  CLIENT_LOG_KINDS,
  LOG_BATCH_DELAY,
  LOG_BATCH_SIZE,
  LOG_ONCE_KINDS,
  LOG_QUEUE_LIMIT,
  LOG_REPEAT_AFTER,
  LOG_STYLES,
} from "@/constants";
import { trackOnServer } from "@/lib/analytics/server";
import { appEnv } from "@/lib/env";
import { number } from "@/lib/utils/dates";
import type { DiscordEmbed, LogEvent } from "@/types";

const queue: DiscordEmbed[] = [];
const lastSent = new Map<string, number>();
let sending: Promise<void> | null = null;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const plain = (value: string, length: number) =>
  value.replace(/([\\*_~`|>[\]])/g, "\\$1").slice(0, length);

function toEmbed({
  kind,
  login,
  title,
  detail,
  path,
  fields = {},
}: LogEvent): DiscordEmbed {
  const style = LOG_STYLES[kind];
  const shown = Object.entries({ ...fields, Page: path }).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );
  return {
    title: plain(`${title ?? style.title}${login ? `: ${login}` : ""}`, 240),
    description: detail ? plain(detail, 1500) : undefined,
    url: login ? `https://github.com/${login}` : undefined,
    color: style.color,
    thumbnail: login
      ? { url: `https://github.com/${login}.png?size=96` }
      : undefined,
    fields: shown.slice(0, 12).map(([name, value]) => ({
      name,
      value: plain(
        typeof value === "number" ? number(value) : String(value),
        900,
      ),
      inline: String(value).length < 40,
    })),
    footer: { text: `${APP_HOST} · ${appEnv()}` },
    timestamp: new Date().toISOString(),
  };
}

function isRepeat({ kind, login, title, detail }: LogEvent) {
  if (!LOG_ONCE_KINDS.has(kind)) return false;
  const key = [kind, login, title, detail].join("|");
  const now = Date.now();
  for (const [known, at] of lastSent) {
    if (now - at > LOG_REPEAT_AFTER) lastSent.delete(known);
  }
  if (lastSent.has(key)) return true;
  lastSent.set(key, now);
  return false;
}

async function post(webhook: string, embeds: DiscordEmbed[]) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ embeds, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(8_000),
    });
    if (response.status !== 429) {
      if (!response.ok) {
        console.error(`Discord didn't take the log: ${response.status}`);
      }
      return;
    }
    const seconds = Number(response.headers.get("retry-after")) || 1;
    await wait(Math.min(seconds, 10) * 1000);
  }
}

async function send(webhook: string) {
  await wait(LOG_BATCH_DELAY);
  while (queue.length) {
    await post(webhook, queue.splice(0, LOG_BATCH_SIZE));
  }
}

async function sendToDiscord(event: LogEvent) {
  const webhook = process.env.DISCORD_WEBHOOK_URL;
  if (!webhook) return;
  if (queue.length < LOG_QUEUE_LIMIT) queue.push(toEmbed(event));
  sending ??= send(webhook)
    .catch((error: Error) => {
      console.error(`Couldn't reach Discord: ${error.name}`);
    })
    .finally(() => {
      sending = null;
    });
  await sending;
}

async function sendToAnalytics(event: LogEvent) {
  const { kind, actorId, login, title, detail, path, fields } = event;
  if (kind === "error" || CLIENT_LOG_KINDS.has(kind)) return;
  await trackOnServer(kind, actorId, {
    ...fields,
    login,
    title,
    detail,
    path,
  });
}

export async function logEvent(event: LogEvent): Promise<void> {
  if (isRepeat(event)) return;
  await Promise.all([sendToDiscord(event), sendToAnalytics(event)]);
}
