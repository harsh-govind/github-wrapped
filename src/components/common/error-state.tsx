"use client";

import Link from "next/link";
import { useEffect } from "react";

import { trackEvent } from "@/lib/logging/client";

import type { ErrorStateProps } from "@/types";

export function ErrorState({ error, retry }: ErrorStateProps) {
  useEffect(() => {
    trackEvent("client_error", `${error.name}: ${error.message}`);
  }, [error]);
  return (
    <main>
      <section className="scene hero">
        <h1>
          That didn’t <span>work.</span>
        </h1>
        <p className="lead">
          Something broke on our side, and we’ve been told about it. Trying
          again often helps.
        </p>
        <p className="actions">
          <button type="button" className="button" onClick={retry}>
            Try again
          </button>
          <Link className="button quiet" href="/">
            Back to the start
          </Link>
        </p>
      </section>
    </main>
  );
}
