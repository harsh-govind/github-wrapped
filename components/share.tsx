"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Props = { card: string; page: string; text: string; filename: string; /** Leaves out the tall version. */ wideOnly?: boolean };

const SHAPES = { wide: { width: 1600, height: 900 }, tall: { width: 1080, height: 1350 } };

/** The card, and the shortest way to get it into a post. */
export function Share({ card, page, text, filename, wideOnly }: Props) {
  const [shape, setShape] = useState<keyof typeof SHAPES>("wide");
  const [note, setNote] = useState("");
  const src = shape === "wide" ? card : `${card}?shape=tall`;
  const image = useRef<Promise<Blob> | null>(null);

  // Fetched ahead of time: browsers only allow copying and sharing right after a click.
  useEffect(() => {
    const loading = fetch(src).then((response) => {
      if (!response.ok) throw new Error(`Card failed with ${response.status}`);
      return response.blob();
    });
    loading.catch(() => {});
    image.current = loading;
  }, [src]);

  async function copyImage(): Promise<boolean> {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": image.current! })]);
      return true;
    } catch {
      return false;
    }
  }

  async function post() {
    const url = new URL(page, location.href).href;
    // Phones can hand the image straight to the X app.
    if (matchMedia("(pointer: coarse)").matches) {
      try {
        const file = new File([await image.current!], filename, { type: "image/png" });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: `${text}\n${url}` });
          return;
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    const copied = await copyImage();
    setNote(copied ? "Image copied. Paste it into your post." : "Download the image and add it to your post.");
    window.open(`https://x.com/intent/post?${new URLSearchParams({ text: `${text}\n`, url })}`, "_blank", "noopener");
  }

  return (
    <div className="share">
      <div className="share-card">
        <Image key={src} src={src} {...SHAPES[shape]} alt="The card to share" unoptimized data-shape={shape} />
      </div>
      <div className="share-actions">
        <button type="button" className="button" onClick={post}>Post on X</button>
        <button type="button" className="button quiet" onClick={async () => setNote((await copyImage()) ? "Image copied." : "This browser can’t copy images. Download it instead.")}>Copy image</button>
        <a className="button quiet" href={src} download={filename}>Download</a>
        {!wideOnly && <fieldset>
          <legend className="sr-only">Card shape</legend>
          {(["wide", "tall"] as const).map((option) => (
            <label key={option}>
              <input type="radio" name="shape" checked={shape === option} onChange={() => setShape(option)} />
              <span>{option === "wide" ? "Wide" : "Tall"}</span>
            </label>
          ))}
        </fieldset>}
      </div>
      <p className="share-note" role="status">{note}</p>
    </div>
  );
}
