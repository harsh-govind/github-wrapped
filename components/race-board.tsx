import { after, connection } from "next/server";
import { currentMember } from "@/lib/auth";
import { getBoard, thisMonth } from "@/lib/board";
import { syncAll } from "@/lib/sync";
import { Race } from "./race";

export async function RaceBoard({ month: asked }: { month?: string }) {
  await connection();
  const month = asked ?? thisMonth();
  const [board, me] = await Promise.all([getBoard(month), currentMember()]);
  // Does nothing when everyone is up to date and the year's history is complete.
  after(() => syncAll(`${month}-01`));
  return <Race key={month} board={board} me={me?.id ?? null} hasNext={month < thisMonth()} />;
}

export function RaceSkeleton() {
  return (
    <section className="track" role="status" aria-label="Loading the race">
      <div className="track-inner">
        <div className="track-head"><div><h2>Lining up</h2><p>Loading today’s race</p></div></div>
        <div className="lanes" style={{ "--rows": 3 } as React.CSSProperties}><span className="line-start" /></div>
      </div>
    </section>
  );
}
