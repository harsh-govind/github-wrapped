import type { Metadata } from "next";
import { Scrub } from "@/components/common/scrub";
import { YEAR, YEARS } from "@/constants";

export const metadata: Metadata = {
  title: "Policy",
  alternates: { canonical: "/policy" },
  description:
    "GitHub Wrapped is an independent project, not affiliated with GitHub. What it reads, what it keeps and how to delete it.",
};

export default function PolicyPage() {
  return (
    <main>
      <article className="scene policy">
        <h1>
          This is not <span>GitHub.</span>
        </h1>
        <p className="lead">
          An independent project. Here is what it reads, what it keeps and how
          to delete it.
        </p>

        <Scrub>
          <h2>Who made this</h2>
          <div>
            <p>
              GitHub Wrapped is an independent project. It is not something from
              GitHub. It isn’t made, sponsored, endorsed or approved by GitHub,
              Inc. or Microsoft, and it has no affiliation with either.
            </p>
            <p>
              GitHub, the GitHub logo and the Invertocat are trademarks of
              GitHub, Inc. They appear here only to show where the numbers come
              from and to link to GitHub profiles. The badges are ours: they
              aren’t GitHub Achievements and don’t appear on your GitHub
              profile.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>When you look someone up</h2>
          <div>
            <p>
              We ask GitHub for that profile’s public {YEAR} activity: the
              contribution calendar, public commits, pull requests, issues and
              repositories. We save the result, so the page opens fast next
              time, and refresh it when someone looks again after an hour.
            </p>
            <p>
              That person also joins the public leaderboard, whoever looked them
              up. For them we keep what is on their public profile: GitHub id,
              username, display name, picture address, the day they joined
              GitHub, how many contributions GitHub shows for each day since{" "}
              {YEARS.at(-1)}, and for {YEAR} their public repositories, pull
              requests and commit counts. We don’t keep who looked.
            </p>
            <p>
              GitHub’s contribution count can include private work if the person
              chose to show it on their profile. We only ever see the number,
              never what was in it.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>When you sign in</h2>
          <div>
            <p>
              Signing in puts you on the public leaderboard and marks your place
              in it. We ask GitHub for no permissions beyond who you are, and we
              keep:
            </p>
            <ul>
              <li>
                your GitHub id, username, display name and picture address
              </li>
              <li>how many contributions GitHub shows for you on each day</li>
              <li>
                your public commits: date and time, repository, first line of
                the message and a link
              </li>
              <li>
                which repositories and organizations to look in for those
                commits
              </li>
              <li>a record that you’re signed in, for up to 60 days</li>
            </ul>
            <p>
              We can’t see private repositories. The access key GitHub gives us
              is used once, to load your commits, and is never stored.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>Getting off the leaderboard</h2>
          <div>
            <p>
              If someone else looked you up, sign in first, so we know it’s you.
              Then choose “Leave the leaderboard” on your recap or in the menu
              with your username. That deletes everything above straight away,
              including your wins. Nobody else can do this for you, or refresh
              your recap. We keep only your GitHub id, so that looking you up
              again doesn’t add you back. Records already in our logs, PostHog
              and Clarity stay there. You can also remove this app’s access in
              your GitHub settings, under Applications.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>The live count and the globe</h2>
          <div>
            <p>
              While a page is open, it tells us every 20 seconds that someone is
              there, whether they are watching a recap, and the device’s time
              zone. We aren’t told whose recap it is. The time zone gives us the
              country, which is all we show: “Asia/Kolkata” is a dot in India,
              wherever in India you are. The globe never uses your IP address or
              exact location. It is tied to a random number that lasts until you
              close the tab, not to your account, and is deleted after a week.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>What stays in your browser</h2>
          <div>
            <p>
              Without signing in, your browser remembers which profile is yours,
              the last few you opened and whether we’ve asked for a star. That
              is saved on your device. Your own username is sent only to look up
              your place on the leaderboard. Clearing this site’s data removes
              it.
            </p>
            <p>
              Signing in adds up to three cookies: one keeps you signed in, one
              is a short-lived copy of it that makes pages faster, and one
              protects the sign-in itself. PostHog and Microsoft Clarity,
              described below, set their own cookies whether or not you sign in,
              unless you say no. There are no ads.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>Our logs</h2>
          <div>
            <p>
              Some events are sent to a private Discord channel, so we notice
              when something breaks: a sign-in, a refresh or someone leaving, a
              new name on the leaderboard, a comparison, a card or video being
              made or shared, a click on the star button, and errors. They hold
              the GitHub username involved, the page, and for clicks your
              browser and system, such as “Safari on iPhone”. If you’re not
              signed in, they don’t say who you are. They never hold your IP
              address or location.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>Other companies</h2>
          <div>
            <p>
              We use PostHog to see which parts of the site people use and where
              it breaks. It records the pages you open, including whose recap,
              what you click, how far you scroll, errors, and a replay of the
              visit with anything you type hidden, along with your browser,
              device and approximate location, worked out from your IP address.
              If you sign in, it also knows your GitHub id, username and name.
              The data is kept in the United States and handled under the{" "}
              <a href="https://posthog.com/privacy">PostHog privacy policy</a>.
              If your browser asks not to be tracked, PostHog stays off.
            </p>
            <p>
              If your device’s time zone is in Europe, or we can’t tell where it
              is, neither PostHog nor Clarity starts until you say yes. Anywhere
              else, they are on until you say no. You can change your mind at
              any time with “Cookies” at the bottom of every page. Your answer
              is saved on your device. If you say no, our server still tells
              PostHog about sign-ins, comparisons, new names on the leaderboard
              and errors, without cookies.
            </p>
            <p>
              We use Microsoft Clarity to see how the site is used and what to
              fix. It records visits: the pages you open, where you click,
              scroll and move the pointer, and what the page showed, along with
              details such as your browser, device and approximate location. It
              uses cookies to recognize your browser, and the data goes to
              Microsoft, which handles it under the{" "}
              <a href="https://privacy.microsoft.com/privacystatement">
                Microsoft Privacy Statement
              </a>
              .
            </p>
            <p>
              The first time anyone opens a profile, Cloudflare Turnstile checks
              that a person is asking and not a bot. It looks at your browser
              and IP address to decide, and Cloudflare handles that under its{" "}
              <a href="https://www.cloudflare.com/turnstile-privacy-policy/">
                Turnstile privacy terms
              </a>
              . A cookie then remembers the result for two hours.
            </p>
            <p>
              Videos are made in your own browser and never uploaded to us. The
              tool that makes them, Remotion, is told each time one is made: it
              receives this site’s address, whether it worked, and your IP
              address.
            </p>
            <p>
              Profile pictures load straight from GitHub, so GitHub can see that
              your browser asked for them.
            </p>
          </div>
        </Scrub>

        <Scrub id="counting">
          <h2>How the leaderboard counts</h2>
          <div>
            <p>
              The most GitHub contributions wins, and a tie shares the win. It
              is the same number GitHub shows on your profile: commits, pull
              requests, issues and reviews. Private work counts only if you
              chose to show it on your profile, and only as a number. Nobody can
              check private counts, so treat this as a bit of fun. A result is
              final 12 hours after midnight UTC.
            </p>
          </div>
        </Scrub>

        <Scrub>
          <h2>If a number looks wrong</h2>
          <div>
            <p>
              Recaps are for fun. GitHub limits how much we can ask for, so some
              details can be missing or late. GitHub’s own pages are always the
              reference.
            </p>
          </div>
        </Scrub>
        <p className="updated">Last updated December 25, 2026</p>
      </article>
    </main>
  );
}
