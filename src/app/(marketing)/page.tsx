import type { Metadata } from "next";
import { Suspense } from "react";

import { Scrub } from "@/components/common/scrub";
import { CompareForm } from "@/components/compare/compare-form";
import { RecentLookups } from "@/components/guest/recent-lookups";
import { World } from "@/components/live/world";
import { Featured } from "@/components/marketing/featured";
import { Keepsakes } from "@/components/marketing/keepsakes";
import { Podium } from "@/components/marketing/podium";
import { Questions } from "@/components/marketing/questions";
import { Tiles } from "@/components/marketing/tiles";
import { Together } from "@/components/marketing/together";
import { Wall } from "@/components/marketing/wall";
import { Lookup } from "@/components/recap/lookup";
import { JsonLd } from "@/components/seo/json-ld";
import { StarCount } from "@/components/share/star-count";
import { StarLink } from "@/components/share/star-link";
import { SIGN_IN_NOTICES, YEAR } from "@/constants";
import { homeSchema } from "@/lib/seo/schema";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main>
      <JsonLd data={homeSchema()} />
      <div className="opening">
        <section className="scene hero split">
          <div>
            <h1>
              Your {YEAR} <span>on GitHub.</span>
            </h1>
            <p className="lead">
              Type a username. Get a short film, a video and a card to share.
            </p>
            <Lookup />
            <RecentLookups />
            <Suspense>
              <Notice searchParams={searchParams} />
            </Suspense>
          </div>
          <Suspense fallback={<div className="winners-space" />}>
            <Podium />
          </Suspense>
        </section>
        <Suspense fallback={<div className="wall" />}>
          <Wall />
        </Suspense>
      </div>

      <Scrub className="gather" pinned>
        <div className="scene pin">
          <h2>
            Every day you showed up, <span>in one short film.</span>
          </h2>
          <Tiles />
        </div>
      </Scrub>

      <Scrub className="scene part">
        <h2>
          Then keep it, <span>and show it off.</span>
        </h2>
        <Keepsakes />
      </Scrub>

      <World />

      <Scrub className="scene part">
        <h2>
          Start with someone <span>you know.</span>
        </h2>
        <Suspense fallback={<div className="featured-space" />}>
          <Featured />
        </Suspense>
      </Scrub>

      <Scrub className="scene part">
        <h2>
          Everyone’s {YEAR}, <span>added together.</span>
        </h2>
        <Suspense fallback={<div className="together-space" />}>
          <Together />
        </Suspense>
      </Scrub>

      <Scrub className="scene part">
        <h2>
          Your year <span>against anyone’s.</span>
        </h2>
        <CompareForm />
      </Scrub>

      <Scrub className="scene part">
        <h2>Good questions.</h2>
        <Questions />
      </Scrub>

      <Scrub className="scene part star-scene">
        <h2>
          Like it? <span>Give it a star.</span>
        </h2>
        <p className="lead">A star on GitHub is how other people find it.</p>
        <StarLink className="button">
          Star on GitHub
          <Suspense>
            <StarCount />
          </Suspense>
        </StarLink>
      </Scrub>
    </main>
  );
}

async function Notice({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { signin, error } = await searchParams;
  const key = error === "access_denied" ? error : signin;
  const text = typeof key === "string" ? SIGN_IN_NOTICES[key] : undefined;
  return text ? (
    <p className="notice" role="alert">
      {text}
    </p>
  ) : null;
}
