"use client";

import { useActionState } from "react";
import { compare } from "@/app/actions";

/** Two names in, one page comparing them out. */
export function CompareForm({ a = "", b = "" }: { a?: string; b?: string }) {
  const [state, action, pending] = useActionState(compare, null);
  const field = (name: "a" | "b", label: string, placeholder: string, value: string) => (
    <label className="field">
      <span>@</span>
      <span className="field-input">
        <input
          name={name} key={value} defaultValue={value} placeholder={placeholder} aria-label={label} autoComplete="off" autoCapitalize="none"
          autoCorrect="off" spellCheck={false} aria-invalid={state ? true : undefined} aria-describedby={state ? "compare-error" : undefined}
        />
      </span>
    </label>
  );
  return (
    <form action={action} className="compare-form">
      {field("a", "First GitHub username", "you", state?.a ?? a)}
      <span>vs</span>
      {field("b", "Second GitHub username", "a-friend", state?.b ?? b)}
      <button className="button" disabled={pending}>{pending ? "Comparing" : "Compare"}</button>
      {state && <p id="compare-error" role="alert">{state.error}</p>}
    </form>
  );
}
