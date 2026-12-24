# GitHub Recap

A daily commit race. Sign in with GitHub and you're in: the most commits wins the day, the most
days won wins the month. There is also a year in review for any public profile.

```sh
pnpm install
cp .env.example .env.local   # add your GitHub OAuth keys
pnpm dev                     # http://localhost:3000
pnpm test                    # scoring, sync and milestone logic
```

| Page | What it shows |
| --- | --- |
| `/` | This month's race, winners calendar and standings |
| `/race/2026-12` | The same for any month |
| `/race/2026-12/24` | One day: podium and every member's commits |
| `/<username>/2026` | Year in review for anyone, with a share image at `/card` |

## Rules

- Only people who sign in are saved and compete. Looking up a year stores nothing in the database.
- Public commits on default branches count, in your own repositories, your public organizations,
  and up to 8 projects you recently sent pull requests to. Searching wider would also count every
  mirror of a project.
- A commit counts on its author's local date. A tie shares the day.
- A win is awarded once the day is over everywhere on Earth, 12 hours after midnight UTC.

## How it works

- **Database** (`lib/db.ts`): libSQL, with tables for members, commits and sessions. A local file by
  default, hosted when `DATABASE_URL` is set. Tables are created on first use.
- **Sync** (`lib/sync.ts`): visiting a page fetches whatever is new, and older history is filled in
  page by page. It resumes after rate limits and needs no scheduler. Winners are always worked out
  from the stored commits.
- **Sign-in** (`lib/auth.ts`, `app/auth`): GitHub OAuth with no scopes. The access token is used for
  the first sync and never stored. "Leave the race" deletes everything held about a member.
- **Scoring** (`lib/race.ts`) and **milestones** (`lib/milestones.ts`) are plain functions with tests.

The contribution calendar on year pages is read from GitHub's public HTML, because its API needs a
token. A GitHub redesign could break it (`getCalendar` in `lib/github.ts`).
