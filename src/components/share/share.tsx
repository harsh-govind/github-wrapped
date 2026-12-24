"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ShareProps } from "@/types";
import { CARD_SHAPES } from "@/constants";

export function Share({ card, page, text, filename, wideOnly }: ShareProps) {
  const [shape, setShape] = useState<keyof typeof CARD_SHAPES>("wide");
  const [note, setNote] = useState("");
  const src = shape === "wide" ? card : `${card}?shape=tall`;
  const image = useRef<Promise<Blob> | null>(null);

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
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": image.current! }),
      ]);
      return true;
    } catch {
      return false;
    }
  }

  async function post() {
    const url = new URL(page, location.href).href;
    if (matchMedia("(pointer: coarse)").matches) {
      try {
        const file = new File([await image.current!], filename, {
          type: "image/png",
        });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: `${text}\n${url}` });
          return;
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    const copied = await copyImage();
    setNote(
      copied
        ? "Image copied. Paste it into your post."
        : "Download the image and add it to your post.",
    );
    window.open(
      `https://x.com/intent/post?${new URLSearchParams({ text: `${text}\n`, url })}`,
      "_blank",
      "noopener",
    );
  }

  return (
    <div className="share">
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
      <div className="share-actions">
        <button type="button" className="button" onClick={post}>
          Post on X
        </button>
        <button
          type="button"
          className="button quiet"
          onClick={async () =>
            setNote(
              (await copyImage())
                ? "Image copied."
                : "This browser can’t copy images. Download it instead.",
            )
          }
        >
          Copy image
        </button>
        <a className="button quiet" href={src} download={filename}>
          Download
        </a>
        {!wideOnly && (
          <fieldset>
            <legend className="sr-only">Card shape</legend>
            {(["wide", "tall"] as const).map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="shape"
                  checked={shape === option}
                  onChange={() => setShape(option)}
                />
                <span>{option === "wide" ? "Wide" : "Tall"}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>
      <p className="share-note" role="status">
        {note}
      </p>
    </div>
  );
}
