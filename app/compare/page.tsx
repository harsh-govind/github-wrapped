import type { Metadata } from "next";
import { Suspense } from "react";
import { CompareForm } from "@/components/compare-form";
import { YEAR } from "@/lib/edition";
import { parseUsername } from "@/lib/username";

export const metadata: Metadata = {
  title: "Compare",
  description: `Put two GitHub profiles side by side and see who had the bigger ${YEAR}.`,
};

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <main>
      <section className="scene hero">
        <h1>Your {YEAR} <span>against anyone’s.</span></h1>
        <p className="lead">Two usernames in. See who shipped more, and when they pulled ahead.</p>
        {/* No stand-in form: whatever was typed into it would be lost when the real one arrives. */}
        <Suspense fallback={<div className="compare-form" />}><Prefilled searchParams={searchParams} /></Suspense>
      </section>
    </main>
  );
}

async function Prefilled({ searchParams }: Pick<PageProps<"/compare">, "searchParams">) {
  const { with: other } = await searchParams;
  return <CompareForm a={(typeof other === "string" && parseUsername(other)) || ""} />;
}
