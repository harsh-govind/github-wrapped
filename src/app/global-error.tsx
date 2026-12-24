"use client";

import "@/app/globals.css";
import { ErrorState } from "@/components/common/error-state";
import type { ErrorStateProps } from "@/types";

export default function GlobalError(props: ErrorStateProps) {
  return (
    <html lang="en">
      <body>
        <ErrorState {...props} />
      </body>
    </html>
  );
}
