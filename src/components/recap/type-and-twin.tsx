import Link from "next/link";

import { Avatar } from "@/components/common/avatar";
import { findPersona } from "@/lib/recap/persona";
import { findTwin } from "@/lib/recap/twin";
import type { TypeAndTwinProps } from "@/types";

export async function TypeAndTwin({ data }: TypeAndTwinProps) {
  const { login, id } = data.profile;
  const persona = findPersona(data);
  const twin = await findTwin(data);
  return (
    <div className="type-and-twin">
      <div>
        <h2>
          {persona.name}. <span>{persona.line}</span>
        </h2>
        <p className="lead">{persona.reason}.</p>
      </div>
      {twin && (
        <aside className="twin">
          <h3>GitHub twin</h3>
          <p className="twin-faces" aria-hidden="true">
            {id !== null && <Avatar id={id} size={72} />}
            <Avatar id={twin.id} size={72} />
          </p>
          <p>
            <b>{twin.match}% alike:</b>{" "}
            <Link href={`/${twin.login}`} prefetch={false}>
              {twin.login}
            </Link>
          </p>
          <p>{twin.shared}</p>
          <Link
            className="button quiet"
            href={`/compare/${login}/${twin.login}`}
            prefetch={false}
          >
            Compare the two
          </Link>
        </aside>
      )}
    </div>
  );
}
