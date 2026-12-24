# GitHub Recap

Paste a GitHub profile link and see that person's year: totals on a road sign, weekly
contributions as hills, and every milestone as a stone planted on the day it happened.

```sh
npm install
npm run dev     # http://localhost:3000
npm test        # milestone and link-parsing logic
```

No setup is needed. `/<username>/<year>` is a shareable address, and `/<username>/<year>/card`
is its 1200×630 image.

## Rate limits

GitHub allows 10 searches a minute without a token, and a new profile uses 7, so expect about
one uncached profile a minute. When the limit is hit the page still shows everything from the
contribution calendar and says what is missing. For a public deployment, copy `.env.example` to
`.env.local` and set `GITHUB_TOKEN` to a token with **no scopes**.

## Where the numbers come from

| Data | Source |
| --- | --- |
| Contributions, streaks, busiest days | The public calendar on github.com. This is HTML, so a GitHub redesign could break it (`getCalendar` in `lib/github.ts`) |
| Pull requests and issues | REST search. Milestones and per-project counts use the first 100 pull requests of the year |
| Commits by hour and repository | REST search over the person's own repositories and the 5 they sent most pull requests to. Large totals are estimated from a sample, and labelled as such |

Commit search is deliberately scoped to those repositories. Searching by author alone also counts
every mirror and re-upload of a project.

Milestone rules live in `lib/milestones.ts`.
