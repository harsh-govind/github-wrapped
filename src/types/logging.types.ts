export type LogKind =
  | "signed_up"
  | "signed_in"
  | "left"
  | "refreshed"
  | "developer_added"
  | "compared"
  | "card_shared"
  | "card_downloaded"
  | "video_made"
  | "video_shared"
  | "star_clicked"
  | "rate_limited"
  | "client_error"
  | "error";

export type LogEvent = {
  kind: LogKind;
  actorId?: number;
  login?: string;
  title?: string;
  detail?: string;
  path?: string;
  fields?: Record<string, string | number | null | undefined>;
};

export type LogStyle = { title: string; color: number };

export type DiscordEmbed = {
  title: string;
  description?: string;
  url?: string;
  color: number;
  thumbnail?: { url: string };
  fields: { name: string; value: string; inline: boolean }[];
  footer: { text: string };
  timestamp: string;
};
