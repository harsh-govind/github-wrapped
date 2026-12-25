import {
  APP_NAME,
  FAQS,
  REPOSITORY_URL,
  SEO_DESCRIPTION,
  SHARE_IMAGE_PATH,
  YEAR,
} from "@/constants";
import { absoluteUrl } from "@/lib/app-url";
import type { Profile, Stats } from "@/types";

export const homeSchema = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": absoluteUrl("/#website"),
      name: APP_NAME,
      url: absoluteUrl("/"),
      description: SEO_DESCRIPTION,
      inLanguage: "en",
    },
    {
      "@type": "WebApplication",
      name: APP_NAME,
      url: absoluteUrl("/"),
      description: SEO_DESCRIPTION,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      image: absoluteUrl(SHARE_IMAGE_PATH),
      sameAs: [REPOSITORY_URL],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    },
  ],
});

const crumbs = (pages: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: pages.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: absoluteUrl(path),
  })),
});

export const recapSchema = (profile: Profile, stats: Stats) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      url: absoluteUrl(`/${profile.login}`),
      name: `${profile.login}’s ${YEAR} on GitHub`,
      mainEntity: {
        "@type": "Person",
        name: profile.name,
        alternateName: profile.login,
        image: profile.avatar,
        sameAs: [`https://github.com/${profile.login}`],
        agentInteractionStatistic: {
          "@type": "InteractionCounter",
          interactionType: "https://schema.org/WriteAction",
          userInteractionCount: stats.total,
        },
      },
    },
    crumbs([
      [APP_NAME, "/"],
      [profile.login, `/${profile.login}`],
    ]),
  ],
});

export const boardSchema = (
  year: number,
  rows: { login: string; place: number }[],
) => ({
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: `Most GitHub contributions in ${year}`,
  itemListElement: rows.map(({ login, place }) => ({
    "@type": "ListItem",
    position: place,
    name: login,
    url: absoluteUrl(`/${login}`),
  })),
});
