import "server-only";

import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { revalidateTag } from "next/cache";
import { after } from "next/server";

import {
  APP_NAME,
  AUTH_BASE_PATH,
  githubTag,
  NO_REPLY_DOMAIN,
  SESSION_CACHE_SECONDS,
  SESSION_REFRESH_SECONDS,
  SESSION_SECONDS,
  SIGN_IN_ERROR_URL,
} from "@/constants";
import { AUTH_URL } from "@/lib/app-url";
import { joinLeaderboard } from "@/lib/auth/join";
import { prisma } from "@/lib/db/prisma";
import { api } from "@/lib/github/client";
import { refreshYear } from "@/lib/recap/data";
import { syncNewcomer } from "@/lib/leaderboard/sync";
import { dayOf } from "@/lib/utils/dates";
import type { GithubProfile } from "better-auth/social-providers";

export const isAuthConfigured = () =>
  Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);

function createAuth() {
  return betterAuth({
    appName: APP_NAME,
    baseURL: AUTH_URL,
    basePath: AUTH_BASE_PATH,
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    user: {
      additionalFields: {
        githubId: { type: "number", required: true },
        login: { type: "string", required: true },
      },
    },
    session: {
      expiresIn: SESSION_SECONDS,
      updateAge: SESSION_REFRESH_SECONDS,
      cookieCache: { enabled: true, maxAge: SESSION_CACHE_SECONDS },
    },
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID ?? "",
        clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
        disableDefaultScope: true,
        overrideUserInfoOnSignIn: true,
        async getUserInfo({ accessToken }) {
          const auth = `Bearer ${accessToken}`;
          const profile = await api<GithubProfile>("/user", auth);
          const { login, avatar_url } = profile;
          const id = Number(profile.id);
          const name = profile.name?.trim() || login;
          await joinLeaderboard({ id, login, name });
          revalidateTag(githubTag(login), { expire: 0 });
          after(async () => {
            await refreshYear(login);
            await syncNewcomer(id, `${dayOf(Date.now()).slice(0, 7)}-01`, auth);
          });
          return {
            user: {
              name,
              email: `${id}@${NO_REPLY_DOMAIN}`,
              emailVerified: false,
              image: avatar_url,
              githubId: id,
              login,
            },
            data: profile,
          };
        },
      },
    },
    databaseHooks: {
      account: {
        create: { before: async (account) => ({ data: forget(account) }) },
        update: { before: async (account) => ({ data: forget(account) }) },
      },
      session: {
        create: {
          before: async (session) => ({ data: { ...session, userAgent: "" } }),
        },
      },
    },
    advanced: { ipAddress: { disableIpTracking: true } },
    onAPIError: { errorURL: SIGN_IN_ERROR_URL },
    telemetry: { enabled: false },
    plugins: [nextCookies()],
  });
}

const forget = <T extends object>(account: T) => ({
  ...account,
  accessToken: null,
  refreshToken: null,
  idToken: null,
});

let instance: ReturnType<typeof createAuth> | undefined;

export const getAuth = () => (instance ??= createAuth());
