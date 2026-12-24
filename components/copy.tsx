"use client";

import { useState } from "react";

export function Copy({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState(label);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("Copied");
    } catch {
      setState("Press Cmd C");
    }
    setTimeout(() => setState(label), 2000);
  }
  return <button type="button" className="button" onClick={copy}>{state}</button>;
}
