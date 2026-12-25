import type { Faq, FeaturedDeveloper } from "@/types";

import { APP_NAME, YEAR } from "./app.constants";

export const SIGN_IN_NOTICES: Record<string, string> = {
  access_denied: "Sign-in was cancelled. Nothing was saved.",
  failed: "GitHub sign-in didn’t go through. Try again.",
  setup:
    "Sign-in isn’t set up on this site yet. The owner needs to add GitHub OAuth keys.",
};

export const TILE_COLUMNS = 20;

export const FEATURED: FeaturedDeveloper[] = [
  { login: "torvalds", known: "Linux and Git" },
  { login: "gaearon", known: "Redux and React" },
  { login: "yyx990803", known: "Vue and Vite" },
  { login: "sindresorhus", known: "A thousand npm packages" },
  { login: "shadcn", known: "shadcn/ui" },
  { login: "antfu", known: "Vitest and Slidev" },
  { login: "karpathy", known: "nanoGPT and llm.c" },
  { login: "taylorotwell", known: "Laravel" },
];

export const WALL_SIZE = 40;

export const FAQS: Faq[] = [
  {
    question: `What is ${APP_NAME}?`,
    answer: `It turns anyone’s public ${YEAR} on GitHub into a short film, a video with sound, a card to post, badges and a place on a leaderboard. Type a username and it plays.`,
  },
  {
    question: "Do I need to sign in?",
    answer:
      "No. Any public profile works without signing in, and this browser remembers which one is yours. Signing in marks your place on the leaderboard and lets you take yourself off it.",
  },
  {
    question: "Does it cost anything?",
    answer: "No. There are no ads and nothing to buy.",
  },
  {
    question: "Can it see my private repositories?",
    answer:
      "No. It asks GitHub for no permissions. If you chose to show private contributions on your profile, they are in your total as a number, and that number is all anyone can see.",
  },
  {
    question: "Why is my number different from my commit count?",
    answer:
      "It is GitHub’s own contribution count, the one on your profile: commits, pull requests, issues and reviews together.",
  },
  {
    question: "How do I share it on X?",
    answer:
      "Open your recap and choose “Post on X”. The text and link are filled in and the card is copied, ready to paste. On a phone, the image goes along by itself.",
  },
  {
    question: "Is this made by GitHub?",
    answer:
      "No. It is an independent project, not made, endorsed or sponsored by GitHub.",
  },
];

export const SAMPLE_CARDS = [
  "/samples/torvalds.webp",
  "/samples/gaearon.webp",
  "/samples/harsh-govind.webp",
];

export const SAMPLE_SEALS = [
  { family: 0, level: 4, value: 5000 },
  { family: 1, level: 3, value: 100 },
  { family: 4, level: 4, value: 250 },
  { family: 8, level: 2, value: 30 },
];

export const WALL_MINIMUM = 8;

export const TOGETHER_MINIMUM = 3;
