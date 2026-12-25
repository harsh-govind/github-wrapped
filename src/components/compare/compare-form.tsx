"use client";

import { useActionState } from "react";
import { compare } from "@/lib/compare/actions";
import { useGuest } from "@/hooks/use-guest";
import type { CompareFormProps } from "@/types";
import { track } from "@/lib/analytics/client";
import { ANALYTICS_EVENTS } from "@/constants";
import { parseUsername } from "@/lib/github/username";

export function CompareForm({ a = "", b = "" }: CompareFormProps) {
  const { me } = useGuest();
  const [state, action, pending] = useActionState(compare, null);
  const known = a || (me && me.toLowerCase() !== b.toLowerCase() ? me : "");
  const field = (
    name: "a" | "b",
    label: string,
    placeholder: string,
    value: string,
  ) => (
    <label className="field">
      <span>@</span>
      <span className="field-input">
        <input
          name={name}
          key={value}
          defaultValue={value}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={state ? true : undefined}
          aria-describedby={state ? "compare-error" : undefined}
        />
      </span>
    </label>
  );
  return (
    <form
      action={action}
      className="compare-form"
      onSubmit={(event) => {
        const form = new FormData(event.currentTarget);
        track(ANALYTICS_EVENTS.compareSubmitted, {
          first: parseUsername(String(form.get("a") ?? "")),
          second: parseUsername(String(form.get("b") ?? "")),
        });
      }}
    >
      {field("a", "First GitHub username", "you", state?.a ?? known)}
      <span>vs</span>
      {field("b", "Second GitHub username", "a-friend", state?.b ?? b)}
      <button className="button" disabled={pending}>
        {pending ? "Comparing" : "Compare"}
      </button>
      {state && (
        <p id="compare-error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
