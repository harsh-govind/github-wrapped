import { seal } from "@/lib/seal";
import { number } from "@/lib/dates";

/** An engraved badge. Unearned ones show only their outline and what they take. */
export function Seal({ family, level, value, earned }: { family: number; level: number; value: number; earned: boolean }) {
  const text = number(value);
  return (
    <svg className="seal" viewBox="0 0 100 100" data-earned={earned || undefined} aria-hidden="true">
      {earned ? (
        seal(family, level).map(({ path, copies, turn }, band) => (
          <g key={band}>
            <path id={`seal-${family}-${band}`} d={path} />
            {Array.from({ length: copies - 1 }, (_, i) => (
              <use key={i} href={`#seal-${family}-${band}`} transform={`rotate(${turn * (i + 1)} 50 50)`} />
            ))}
          </g>
        ))
      ) : (
        <><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="28" /></>
      )}
      <text x="50" y="50" fontSize={text.length > 5 ? 14 : text.length > 4 ? 17 : text.length > 2 ? 20 : 25}>{text}</text>
    </svg>
  );
}
