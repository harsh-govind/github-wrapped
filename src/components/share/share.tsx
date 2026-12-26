"use client";

import Image from "next/image";
import { type MouseEvent, useEffect, useRef, useState } from "react";

import { ShareDialog } from "@/components/share/share-dialog";
import {
  ANALYTICS_EVENTS,
  APP_ORIGIN,
  CARD_SHAPES,
  CARD_THEMES,
  SHARE_EVENT,
  SHARE_HASH,
} from "@/constants";
import { useGuest } from "@/hooks/use-guest";
import { cheer } from "@/lib/guest/cheer";
import { trackEvent } from "@/lib/logging/client";
import { copyImage } from "@/lib/share/image";
import type { CardShape, ShareProps } from "@/types";
import { track } from "@/lib/analytics/client";

export function Share({
  card,
  page,
  text,
  filename,
  owner,
  isPlain,
}: ShareProps) {
  const { me } = useGuest();
  const isMine = owner && me?.toLowerCase() === owner.toLowerCase();
  const [shape, setShape] = useState<CardShape>("wide");
  const [color, setColor] = useState("green");
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);
  const [busy, setBusy] = useState<"copy" | "download" | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const image = useRef<{ src: string; blob: Promise<Blob> } | null>(null);
  const options = new URLSearchParams();
  if (shape === "tall") options.set("shape", shape);
  if (color !== "green") options.set("color", color);
  const src = options.size ? `${card}?${options}` : card;

  function getImage() {
    if (image.current?.src !== src) {
      const blob = fetch(src).then((response) => {
        if (!response.ok) throw new Error(`Card failed: ${response.status}`);
        return response.blob();
      });
      blob.catch(() => {
        image.current = null;
      });
      image.current = { src, blob };
    }
    return image.current.blob;
  }

  useEffect(() => {
    if (isPlain) return;
    const open = () => {
      root.current?.scrollIntoView({ block: "center" });
      setPosting(true);
    };
    if (location.hash === SHARE_HASH) {
      history.replaceState(history.state, "", location.pathname);
      open();
    }
    addEventListener(SHARE_EVENT, open);
    return () => removeEventListener(SHARE_EVENT, open);
  }, [isPlain]);

  async function copy() {
    if (busy) return;
    setBusy("copy");
    setNote("Copying the image…");
    const copied = await copyImage(getImage());
    setBusy(null);
    track(ANALYTICS_EVENTS.cardCopied, { shape, color, copied });
    setNote(
      copied
        ? "Image copied."
        : "This browser can’t copy images. Download it instead.",
    );
  }

  // The card is drawn on the server and takes a couple of seconds. Fetch it
  // once, show progress, and ignore repeat taps so people don't get 6 files.
  async function download(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy("download");
    setNote("Getting your card ready…");
    try {
      const url = URL.createObjectURL(await getImage());
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setNote("Card downloaded.");
      track(ANALYTICS_EVENTS.cardDownloaded, { shape, color });
      trackEvent("card_downloaded", `${shape}, ${color}`);
      cheer();
    } catch {
      setNote("The card didn’t download. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="share" ref={root}>
      <div className="share-card">
        <Image
          key={src}
          src={src}
          {...CARD_SHAPES[shape]}
          alt="The card to share"
          unoptimized
          data-shape={shape}
        />
      </div>
      {!isPlain && (
        <div className="card-options">
          <fieldset className="swatches">
            <legend className="sr-only">Card colour</legend>
            {Object.entries(CARD_THEMES).map(([id, { name, accent }]) => (
              <label key={id} title={name}>
                <input
                  type="radio"
                  name="color"
                  aria-label={name}
                  checked={color === id}
                  onChange={() => {
                    setColor(id);
                    track(ANALYTICS_EVENTS.cardColorChanged, { color: id });
                  }}
                />
                <span style={{ background: accent }} />
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend className="sr-only">Card shape</legend>
            {(["wide", "tall"] as const).map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="shape"
                  checked={shape === option}
                  onChange={() => {
                    setShape(option);
                    track(ANALYTICS_EVENTS.cardShapeChanged, { shape: option });
                  }}
                />
                <span>{option === "wide" ? "Wide" : "Tall"}</span>
              </label>
            ))}
          </fieldset>
        </div>
      )}
      <div className="share-actions">
        <button
          type="button"
          className="button"
          onPointerEnter={() => void getImage().catch(() => {})}
          onClick={() => setPosting(true)}
        >
          Post on X
        </button>
        <button
          type="button"
          className="button quiet"
          onClick={copy}
          aria-busy={busy === "copy"}
        >
          {busy === "copy" ? "Copying…" : "Copy image"}
        </button>
        <a
          className="button quiet"
          href={src}
          download={filename}
          onClick={download}
          aria-busy={busy === "download"}
        >
          {busy === "download" ? "Preparing…" : "Download"}
        </a>
      </div>
      <p className="share-note" role="status">
        {note}
      </p>
      {posting && (
        <ShareDialog
          image={src}
          url={`${APP_ORIGIN}${page}`}
          text={isMine ? text.replace(`${owner}’s`, "My") : text}
          filename={filename}
          getImage={getImage}
          onClose={() => setPosting(false)}
        />
      )}
    </div>
  );
}
