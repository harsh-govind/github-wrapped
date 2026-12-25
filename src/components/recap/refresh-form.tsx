"use client";

import { useActionState } from "react";

import { refreshMine } from "@/lib/recap/actions";

export function RefreshForm() {
  const [state, action, isPending] = useActionState(refreshMine, null);
  return (
    <form action={action}>
      <button className="button" disabled={isPending}>
        {isPending ? "Reading GitHub" : "Refresh my data"}
      </button>
      <span role="status" data-error={state?.isError || undefined}>
        {isPending ? "" : state?.message}
      </span>
    </form>
  );
}
