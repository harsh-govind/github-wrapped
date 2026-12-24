"use client";

import { useState } from "react";

export function CopyLink() {
  const [label, setLabel] = useState("Copy link");
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href.split("#")[0]);
      setLabel("Link copied");
    } catch {
      setLabel("Couldn’t copy. Use the address bar");
    }
    setTimeout(() => setLabel("Copy link"), 2500);
  }
  return <button type="button" className="button-quiet" onClick={copy}>{label}</button>;
}
