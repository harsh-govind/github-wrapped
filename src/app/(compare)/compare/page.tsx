import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareForm } from "@/components/compare/compare-form";
import { parseUsername } from "@/lib/github/username";
import { YEAR } from "@/constants";

export const metadata: Metadata = {
  title: "Compare two GitHub profiles",
  alternates: { canonical: "/compare" },
  description: `Put two GitHub profiles side by side and see who had the bigger ${YEAR}.`,
};

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <main>
      <section className="scene hero">
        <h1>
          Your {YEAR} <span>against anyone’s.</span>
        </h1>
        <p className="lead">
          Two usernames in. See who shipped more, and when they pulled ahead.
        </p>
        <Suspense fallback={<div className="compare-form" />}>
          <Prefilled searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

async function Prefilled({
  searchParams,
}: Pick<PageProps<"/compare">, "searchParams">) {
  const { with: other } = await searchParams;
  return (
    <CompareForm
      a={(typeof other === "string" && parseUsername(other)) || ""}
    />
  );
}
