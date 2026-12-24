"use client";

import { useActionState } from "react";
import { lookUp } from "@/app/actions";

export function LookupForm() {
  const [state, action, pending] = useActionState(lookUp, null);
  return (
    <form action={action} className="lookup">
      <label htmlFor="profile">GitHub profile link</label>
      <div className="lookup-row">
        <input
          id="profile"
          name="profile"
          key={state?.value}
          defaultValue={state?.value}
          placeholder="github.com/name"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={state ? true : undefined}
          aria-describedby={state ? "profile-error" : undefined}
        />
        <button disabled={pending}>{pending ? "Loading…" : "Show my year"}</button>
      </div>
      <p id="profile-error" className="lookup-error" role="alert">
        {state?.error}
      </p>
    </form>
  );
}
