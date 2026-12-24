import type { CardTheme } from "@/types";

export const LEVELS = ["#17181b", "#0e4429", "#157347", "#2fb872", "#6df0a8"];
export const GREEN = "#52d697";

export const CARD_THEMES: Record<string, CardTheme> = {
  green: { name: "Green", accent: GREEN, levels: LEVELS },
  blue: {
    name: "Blue",
    accent: "#6ea8ff",
    levels: ["#17181b", "#10294f", "#1c4c99", "#3b82f6", "#8dbbff"],
  },
  violet: {
    name: "Violet",
    accent: "#b18cff",
    levels: ["#17181b", "#2e1a57", "#5530a3", "#8b5cf6", "#c4a7ff"],
  },
  orange: {
    name: "Orange",
    accent: "#ff9d5c",
    levels: ["#17181b", "#4a2208", "#96420c", "#f97316", "#ffb98a"],
  },
  white: {
    name: "White",
    accent: "#f4f4f5",
    levels: ["#17181b", "#3a3a40", "#6b6b74", "#a8a8b1", "#f4f4f5"],
  },
};
