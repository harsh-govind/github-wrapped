import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RaceBoard, RaceSkeleton } from "@/components/race-board";
import { SiteHeader } from "@/components/site-header";
import { isMonth, longMonth } from "@/lib/dates";
import { thisMonth } from "@/lib/board";
import { connection } from "next/server";

type Props = PageProps<"/race/[month]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { month } = await params;
  if (!isMonth(month)) return {};
  return { title: `${longMonth(`${month}-01`)} ${month.slice(0, 4)} race` };
}

export default function MonthPage({ params }: Props) {
  return (
    <main>
      <div className="plain-top"><SiteHeader /></div>
      <Suspense fallback={<RaceSkeleton />}><MonthRace params={params} /></Suspense>
    </main>
  );
}

async function MonthRace({ params }: Pick<Props, "params">) {
  await connection();
  const { month } = await params;
  if (!isMonth(month) || month < "2008-01" || month > thisMonth()) notFound();
  return <RaceBoard month={month} />;
}
