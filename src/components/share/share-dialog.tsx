"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { cheer } from "@/lib/guest/cheer";
import { trackEvent } from "@/lib/logging/client";
import { canShareFiles, copyImage, postUrl } from "@/lib/share/image";
import type { ShareDialogProps } from "@/types";
import { track } from "@/lib/analytics/client";
import { ANALYTICS_EVENTS } from "@/constants";

export function ShareDialog({
  image,
  url,
  text,
  filename,
  getImage,
  onClose,
}: ShareDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [post, setPost] = useState(text);
  const [state, setState] = useState<"ready" | "copied" | "manual">("ready");
  const [file, setFile] = useState<File | null>(null);
  const [isPhone] = useState(canShareFiles);

  const prepare = useEffectEvent(() => {
    getImage()
      .then((blob) => setFile(new File([blob], filename, { type: blob.type })))
      .catch(() => {});
  });

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    prepare();
    track(ANALYTICS_EVENTS.shareOpened);
  }, []);

  async function shareFile() {
    try {
      await navigator.share({ files: [file!], text: `${post}\n${url}` });
      track(ANALYTICS_EVENTS.cardShared, { way: "phone" });
      trackEvent("card_shared", "Phone share sheet");
      cheer();
      onClose();
    } catch {}
  }

  async function openX() {
    const copied = copyImage(getImage());
    window.open(postUrl(post, url), "_blank", "noopener");
    setState((await copied) ? "copied" : "manual");
    track(ANALYTICS_EVENTS.cardShared, {
      way: "x",
      edited: post !== text,
    });
    trackEvent("card_shared");
    cheer();
  }

  return (
    <dialog
      ref={dialog}
      className="share-dialog"
      aria-label="Post your recap on X"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
    >
      <div>
        <header>
          <h3>Your post</h3>
          <button type="button" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </header>
        <textarea
          aria-label="Text of the post"
          value={post}
          rows={4}
          maxLength={240}
          onChange={(event) => setPost(event.target.value)}
        />
        <p className="share-url">{url.replace("https://", "")}</p>
        <Image
          src={image}
          width={1600}
          height={900}
          alt="The card in your post"
          unoptimized
        />
        {isPhone ? (
          <button
            type="button"
            className="button wide"
            disabled={!file}
            onClick={shareFile}
          >
            {file ? "Share image and link" : "Getting your card"}
          </button>
        ) : (
          <button type="button" className="button wide" onClick={openX}>
            {state === "ready" ? "Copy the image and open X" : "Open X again"}
          </button>
        )}
        <p className="share-help" role="status">
          {isPhone
            ? "Pick X in the list. The image, text and link go with it."
            : state === "copied"
              ? "Image copied. Click into your post on X and press ⌘V or Ctrl+V."
              : state === "manual"
                ? "Your browser can’t copy images. Download the card and add it to your post."
                : "The text and link are filled in for you. Then paste the image."}
        </p>
      </div>
    </dialog>
  );
}
