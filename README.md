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
| `/` | One input, with the top 3 of 2026 beside it |
| `/<username>` | The recap: a film driven by the scroll, then the card, roadmap, badges and stats |
| `/<username>/card` | The card as a 1600×900 PNG. `?shape=tall` is 1080×1350 |
| `/leaderboard` | The 2026 ranking. Also `/month`, `/week` and `/day`, which has a winners calendar |
| `/policy` | Not affiliated with GitHub, what is stored and how to delete it |

`curl -L githubrecap.devs.dev/<username>` prints the recap as text.

## Going live

The site lives at https://githubrecap.devs.dev, set in `lib/address.ts`. The host needs four settings,
explained in `.env.example`: the live OAuth app's `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`, a
`GITHUB_TOKEN`, and a hosted database in `DATABASE_URL` (with `DATABASE_AUTH_TOKEN`).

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
- The most GitHub contributions in a period wins it. A tie shares the win.
- It is the count on a person's profile, so private work is included only if they show it there. Those
  numbers can't be checked by anyone else.
- A result is final 12 hours after midnight UTC, when the day is over everywhere.

Opening a person on a day view lists the public commits found for them: default branches in their own
repositories, their public organizations, and up to 8 projects they recently sent pull requests to.

## How it works

- **Recap** (`lib/year.ts`, `lib/github.ts`): the calendar comes from GitHub's public HTML, because its
  API needs a token. A GitHub redesign could break it (`getCalendar`). Everything else is optional, so
  the page still works when GitHub limits requests.
- **Film** (`components/film`, `lib/scenes.ts`): three.js, drawn live. One block per day; each scene says
  which days light up and where the camera goes, and the last one folds them into the contribution graph.
- **Scrolling** (`components/scrub.tsx`): each section gets `--p`, 0 to 1 as it scrolls into place, and the
  styles turn that into movement. With reduced motion everything simply sits where it ends up.
- **Card** (`app/[username]/card`): an image drawn on request, also used for link previews.
- **Badges** (`lib/badges.ts`): one per family, showing the best tier. The seals are drawn from a formula
  in `lib/seal.ts`, and higher tiers are finer.
- **Leaderboard** (`lib/ranking.ts`, `lib/periods.ts`): SQL over a table of contributions per person per day.
- **Sync** (`lib/sync.ts`): visiting the leaderboard fetches whatever is new and fills in the rest of the
  year a page at a time. It resumes after rate limits and needs no scheduler.
- **Sign-in** (`lib/auth.ts`, `app/auth`): GitHub OAuth with no scopes. The access token is used for the
  first sync and never stored. "Leave the leaderboard" deletes everything held about a member.
