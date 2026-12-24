import Link from "next/link";
import { cacheLife } from "next/cache";
import { LookupForm } from "@/components/lookup-form";
import { Stone } from "@/components/stone";

const EXAMPLES = ["torvalds", "gaearon", "sindresorhus"];

export default async function Home() {
  "use cache";
  cacheLife("hours");
  const year = new Date().getUTCFullYear();

  return (
    <main className="home">
      <div className="gantry">
        <div className="sign">
          <h1>See your year on GitHub</h1>
          <p className="sign-lead">
            The firsts, streaks and biggest days of {year}, in the order they happened.
          </p>
          <LookupForm />
          <p className="examples">
            Or look at{" "}
            {EXAMPLES.map((name) => (
              <Link key={name} href={`/${name}/${year}`} prefetch={false}>{name}</Link>
            ))}
          </p>
        </div>
      </div>
      <div className="scene" aria-hidden="true">
        <svg viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice">
          <path className="scene-far" d="M0,150 C140,70 260,60 400,130 C520,185 640,40 800,60 C960,80 1040,170 1160,130 C1280,90 1360,70 1440,100 V320 H0 Z" />
          <path className="scene-near" d="M0,210 C180,150 340,170 520,205 C700,240 860,190 1010,175 C1180,158 1320,190 1440,175 V320 H0 Z" />
          <path className="scene-road" d="M733,214 H747 L930,320 H550 Z" />
          <path className="scene-line" d="M739.5,220 h1 l0.5,9 h-2 Z M738.5,237 h3 l1,14 h-5 Z M737,262 h6 l1.5,20 h-9 Z M735,295 h10 l2,25 h-14 Z" />
        </svg>
        <div className="scene-stones">
          <Stone kind="contributions" cap="Jan" face="1" />
          <Stone kind="repositories" cap="Dec" face="31" />
        </div>
      </div>
    </main>
  );
}
