<p align="center">
  <img src="public/icons/icon.svg" width="72" alt="" />
</p>

<h1 align="center">GitHub Recap</h1>

<p align="center">
  Your year on GitHub as a short film, a video with sound and a card to share.
</p>

<p align="center">
  <a href="https://githubwrapped.devs.dev">Website</a> ·
  <a href="#run-it-yourself">Run it yourself</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

![The home page](docs/images/home.jpg)

Type any GitHub username and watch its 2026. No sign-in needed.

An independent project, not made by, endorsed by or affiliated with GitHub.

## What it does

- **Film**: thirteen 3D scenes you scroll through, one block for every day of the year.
- **Video**: the same film as a 44-second MP4 with a soundtrack, made in the visitor's own browser.
- **Card**: an image in five colours and two shapes, with a dialog that prepares the post for X.
- **Compare**: any two people, round by round, and who was ahead when.
- **Leaderboard**: by year, month, week and day, back to 2022, with a calendar of daily winners.
- **Type and twin**: Night Owl or Marathoner? And who else had a year like yours?
- **Live**: who is on the site right now, on a globe you can spin.
- **Terminal**: `curl -L githubwrapped.devs.dev/<username>` prints a recap as text.

|                                                |                                                 |
| ---------------------------------------------- | ----------------------------------------------- |
| ![A scene from the film](docs/images/film.jpg) | ![Two people compared](docs/images/compare.jpg) |

## Run it yourself

You need Node 22 or newer and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/harsh-govind/github-wrapped.git
cd github-wrapped
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000. It works with an empty `.env.local`: a small built-in Postgres
(PGlite) keeps its data in `data/postgres`, so there is no database to install. Fill in the rest when you need it.

| Setting                                    | What it's for                                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Signing in with GitHub                                                                      |
| `BETTER_AUTH_SECRET`                       | Signs the session cookies. `openssl rand -base64 32` makes one                              |
| `GITHUB_TOKEN`                             | Raises GitHub's limits. A classic token with **no** scopes is enough                        |
| `DATABASE_URL`                             | A hosted Postgres database, such as [Neon](https://neon.tech). Empty means the built-in one |
| `DATABASE_URL_UNPOOLED`                    | Its direct address, used only to update the tables. Optional                                |
| `DISCORD_WEBHOOK_URL`                      | Sends events and errors to a Discord channel. Empty means no logs                           |
| `TURNSTILE_SECRET`, `TURNSTILE_HOSTNAMES`  | Cloudflare Turnstile, which keeps bots from loading new profiles. Empty turns it off        |
| `SITE_URL`                                 | Only if the site runs somewhere other than its own domain                                   |

### Commands

| Command                                      | What it does                                                           |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| `pnpm dev`                                   | Updates the database and starts the site                               |
| `pnpm build`, `pnpm start`                   | Production build, then serve it                                        |
| `pnpm test`                                  | Unit tests, on a temporary database                                    |
| `pnpm lint`, `pnpm typecheck`, `pnpm format` | Code checks                                                            |
| `pnpm db:migrate [file]`                     | Updates the tables of the database in `.env.local`, or in another file |

## How it's built

Next.js 16, React 19, TypeScript, Prisma 7 on Postgres, Better Auth, three.js and Remotion.

```
prisma/            schema and migrations
public/            logo, icons and sample cards
src/app/           pages and routes, grouped by area
src/components/    components, one folder per area
src/constants/     every constant, *.constants.ts
src/hooks/         shared React hooks
src/lib/           logic, one folder per area
src/types/         every type, *.types.ts
```

Good places to start reading:

- **Recap** (`src/lib/recap`): loads a year and works out milestones, badges, scenes, type and twin.
- **GitHub** (`src/lib/github`): the contribution calendar comes from GitHub's public HTML, because its API
  needs a token. If GitHub changes that page, `calendar.ts` is what breaks. Everything else is optional, so
  a recap still works when GitHub limits requests.
- **Film** (`src/components/film`): `choreography.tsx` decides where every block and the camera go in each
  scene. The page and the video share it.
- **Video** (`src/components/video`, `src/lib/video`): Remotion in the browser. The soundtrack is generated
  by code and cut to the same edit.
- **Leaderboard** (`src/lib/leaderboard`): SQL over one row per person per day. Visits trigger the syncing, so
  there is no scheduler.
- **Live** (`src/lib/live`, `src/components/live`): open tabs check in every 20 seconds with a random id and
  a time zone. No IP lookup.

### The rules of the leaderboard

- Anyone looked up joins it. Signing in and choosing "Leave the leaderboard" removes someone for good.
- The most GitHub contributions in a period wins it, and a tie shares the win.
- It is the count on a person's profile. Private work is in it only if they chose to show it there, and
  nobody else can check it.
- A result is final 12 hours after midnight UTC.

### The next edition

Change `YEAR` in `src/constants/app.constants.ts`.

## Hosting it

Any host that runs Next.js works. On one without a lasting disk, such as Vercel, use a hosted Postgres
database. Keep its settings in `.env.prod`, which git ignores, and run `pnpm db:migrate .env.prod` before each
release that adds a migration. The live site's GitHub OAuth app
needs the callback `https://<your domain>/auth/callback/github`.

If you run your own copy, change `APP_HOST`, the name and the policy page: they describe this site.
PostHog and Microsoft Clarity only run on the live address. Put your own keys in
`src/constants/analytics.constants.ts`, or remove them.
In Europe they wait for a yes, and `src/lib/analytics/consent.ts` decides who is asked.

The live site runs on Heroku from the `main` branch: `git push heroku main`. Work happens on `dev` first.

## Licences

The code is [MIT](LICENSE). Two things in it are not covered:

- **Remotion** is free for individuals and companies of up to three people, and needs a
  [paid licence](https://www.remotion.dev/docs/license) beyond that. It is told about each video made.
- **GitHub's name and logo** belong to GitHub. Follow their [brand rules](https://brand.github.com/foundations/logo).

The map comes from [Natural Earth](https://www.naturalearthdata.com) and the places from the
[tz database](https://www.iana.org/time-zones), both public domain. The fonts are Geist and Commit Mono, under
the SIL Open Font License.
