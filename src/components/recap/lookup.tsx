"use client";

import { useActionState } from "react";
import { lookUp } from "@/lib/recap/actions";
import type { LookupProps } from "@/types";
import { EXAMPLE_NAMES, YEAR } from "@/constants";

export function Lookup({ autoFocus }: LookupProps) {
  const [state, action, pending] = useActionState(lookUp, null);
  return (
    <form action={action} className="lookup">
      <label className="field" htmlFor="profile">
        <span>github.com/</span>
        <span className="field-input">
          <input
            id="profile"
            name="profile"
            key={state?.value}
            defaultValue={state?.value}
            placeholder=" "
            autoFocus={autoFocus}
            aria-label="GitHub username"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-invalid={state ? true : undefined}
            aria-describedby="profile-help"
          />
          <span className="field-names" aria-hidden="true">
            {EXAMPLE_NAMES.map((name, i) => (
              <i key={name} style={{ animationDelay: `${i * 2.4}s` }}>
                {name}
              </i>
            ))}
          </span>
        </span>
      </label>
      <p
        id="profile-help"
        role={state ? "alert" : undefined}
        data-error={state ? true : undefined}
      >
        {state?.error ??
          "Any public profile works. It joins the leaderboard too."}
      </p>
      <button className="button wide" disabled={pending}>
        {pending ? `Reading ${YEAR}` : `Play my ${YEAR}`}
      </button>
    </form>
  );
}
