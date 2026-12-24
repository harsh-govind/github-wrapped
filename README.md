# GitHub Recap

Type a GitHub username and watch 2026 as a short film. Then scroll through the roadmap, badges and
calendar, and share a card on X. Sign in to compete on the leaderboard.

An independent project, not made by, endorsed by or affiliated with GitHub.

```sh
pnpm install
cp .env.example .env.local   # add your GitHub keys
pnpm dev                     # http://localhost:3000
pnpm test
```

| Page | What it shows |
| --- | --- |
| `/` | One input, and who leads this month |
| `/<username>` | The film, share card, roadmap, badges, calendar and details |
| `/<username>/card` | The card as a 1600×900 PNG. `?shape=tall` is 1080×1350 |
| `/v/<code>` | Where a card's QR code leads: proof that its numbers are real |
| `/leaderboard` | Winners by day, with a calendar. Also `/week`, `/month` and `/year` |
| `/policy` | Not affiliated with GitHub, what is stored and how to delete it |

`curl -L githubrecap.devs.dev/<username>` prints the recap as text.

## Going live

The site lives at https://githubrecap.devs.dev, set in `lib/address.ts`. The host needs four settings,
explained in `.env.example`: the live OAuth app's `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, a
`GITHUB_TOKEN`, and a hosted database in `DATABASE_URL` (with `DATABASE_AUTH_TOKEN`).

Cards made in development carry a `localhost` QR code, so only share ones from the live site.

## One year at a time

Everything covers 2026 and nothing else, set in `lib/edition.ts`. When 2026 ends the leaderboard
freezes with its final results. Change the number there to start the next edition.

## GitHub's logo

Their [brand rules](https://brand.github.com/foundations/logo) say not to recolour the logo, combine it
with other artwork, use it as your own logo or suggest an affiliation. So it only appears unaltered in
white or black, by itself, next to things that come from or link to GitHub.

## Rules

- Anyone can look up any public profile, and nothing about them goes in the database. Only people
  who sign in are saved and ranked.
- The most public commits in a period wins it. A tie shares the win.
- Commits count on default branches, in your own repositories, your public organizations, and up to
  8 projects you recently sent pull requests to. Searching wider would count every mirror of a project.
- A commit counts on its author's local date. A result is final 12 hours after midnight UTC, when the
  day is over everywhere.

Recaps show GitHub's own contribution count, which can include private work. The leaderboard only
counts public commits, so the two numbers differ.

## How it works

- **Recap** (`lib/year.ts`, `lib/github.ts`): the calendar comes from GitHub's public HTML, because its
  API needs a token. A GitHub redesign could break it (`getCalendar`). Everything else is optional, so
  the page still works when GitHub limits requests.
- **Film** (`components/film`, `lib/scenes.ts`): three.js, drawn live. One block per day; each scene says
  which days light up and where the camera goes, and the last one folds them into the contribution graph.
- **Card** (`app/[username]/[year]/card`, `lib/card.ts`): the QR code holds the numbers and a signature.
  The signing key is made once and kept in the database, so **keep the database** or old cards stop
  verifying.
- **Badges** (`lib/badges.ts`): one per family, showing the best tier. The seals are drawn from a formula
  in `lib/seal.ts`, and higher tiers are finer.
- **Leaderboard** (`lib/ranking.ts`, `lib/periods.ts`): SQL over a table of commits per person per day.
- **Sync** (`lib/sync.ts`): visiting the leaderboard fetches whatever is new and fills in the rest of the
  year a page at a time. It resumes after rate limits and needs no scheduler.
- **Sign-in** (`lib/auth.ts`, `app/auth`): GitHub OAuth with no scopes. The access token is used for the
  first sync and never stored. "Leave the leaderboard" deletes everything held about a member.
