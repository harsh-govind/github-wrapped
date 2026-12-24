"use client";

import { Player } from "@remotion/player";
import { canRenderMediaOnWeb, renderMediaOnWeb } from "@remotion/web-renderer";
import { useEffect, useMemo, useRef, useState } from "react";
import { edit as makeEdit } from "@/lib/video/edit";
import { RecapVideo } from "@/components/video/recap-video";
import { cheer } from "@/lib/guest/cheer";
import { trackEvent } from "@/lib/logging/client";
import { makeSoundtrack } from "@/lib/video/soundtrack";
import type { RenderJob, Shape, StudioProps } from "@/types";
import { FPS, VIDEO_SHAPES } from "@/constants";

export default function Studio({
  scenes,
  filename,
  post,
  poster,
  ...video
}: StudioProps) {
  const edit = useMemo(() => makeEdit(scenes), [scenes]);
  const [shape, setShape] = useState<Shape>("wide");
  const [watching, setWatching] = useState(false);
  const [sound, setSound] = useState<string | null>(null);
  const [job, setJob] = useState<RenderJob>({ state: "idle" });
  const music = useRef<Promise<string> | null>(null);
  const abort = useRef<AbortController | null>(null);
  const size = VIDEO_SHAPES[shape];
  const inputProps = { ...video, edit, sound };
  const durationInFrames = Math.round(edit.seconds * FPS);

  useEffect(
    () => () => {
      abort.current?.abort();
      void music.current?.then(URL.revokeObjectURL);
    },
    [],
  );
  const finished = job.state === "done" ? job.url : null;
  useEffect(
    () => () => {
      if (finished) URL.revokeObjectURL(finished);
    },
    [finished],
  );

  function getSound() {
    music.current ??= makeSoundtrack(edit).then((wav) => {
      const url = URL.createObjectURL(wav);
      setSound(url);
      return url;
    });
    return music.current;
  }

  async function watch() {
    await getSound();
    setWatching(true);
  }

  async function make() {
    setWatching(false);
    setJob({ state: "working", progress: 0 });
    const controller = new AbortController();
    abort.current = controller;
    try {
      const check = await canRenderMediaOnWeb({
        ...size,
        container: "mp4",
        videoBitrate: "high",
      });
      if (!check.canRender) {
        setJob({
          state: "failed",
          message:
            "This browser can’t make videos. Try the latest Chrome, Edge or Safari on a computer.",
        });
        return;
      }
      const url = await getSound();
      const props = { ...inputProps, sound: url };
      const { getBlob } = await renderMediaOnWeb({
        composition: {
          id: "recap",
          component: RecapVideo,
          durationInFrames,
          fps: FPS,
          ...size,
          calculateMetadata: null,
          defaultProps: props,
        },
        inputProps: props,
        container: "mp4",
        videoCodec: "h264",
        audioCodec: check.resolvedAudioCodec,
        videoBitrate: "high",
        audioBitrate: "high",
        delayRenderTimeoutInMilliseconds: 60_000,
        isProduction: process.env.NODE_ENV === "production",
        signal: controller.signal,
        onProgress: ({ progress }) => setJob({ state: "working", progress }),
      });
      const file = new File([await getBlob()], `${filename}.mp4`, {
        type: "video/mp4",
      });
      setJob({ state: "done", url: URL.createObjectURL(file), file });
      trackEvent("video_made", shape);
      cheer();
    } catch (error) {
      if (controller.signal.aborted) return setJob({ state: "idle" });
      console.error(error);
      setJob({
        state: "failed",
        message:
          "The video didn’t finish. Close other heavy tabs and try again.",
      });
    }
  }

  async function share(file: File) {
    trackEvent("video_shared", shape);
    if (
      matchMedia("(pointer: coarse)").matches &&
      navigator.canShare?.({ files: [file] })
    ) {
      await navigator.share({ files: [file], text: post }).catch(() => {});
      return;
    }
    const link = Object.assign(document.createElement("a"), {
      href: finished!,
      download: file.name,
    });
    link.click();
    window.open(
      `https://x.com/intent/post?${new URLSearchParams({ text: post })}`,
      "_blank",
      "noopener",
    );
  }

  const working = job.state === "working";
  return (
    <div className="studio">
      <div
        className="screen"
        style={{ aspectRatio: `${size.width} / ${size.height}` }}
        data-shape={shape}
      >
        {job.state === "done" ? (
          <video src={job.url} controls autoPlay playsInline />
        ) : watching ? (
          <Player
            key={shape}
            component={RecapVideo}
            inputProps={inputProps}
            durationInFrames={durationInFrames}
            fps={FPS}
            compositionWidth={size.width}
            compositionHeight={size.height}
            controls
            autoPlay
            clickToPlay
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <>
            <img
              src={shape === "wide" ? poster : `${poster}?shape=tall`}
              alt=""
            />
            {working ? (
              <p className="screen-note">
                Making your video, {Math.round(job.progress * 100)}%
              </p>
            ) : (
              <button
                type="button"
                className="play"
                onClick={watch}
                aria-label="Play the video with sound"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="34"
                  height="34"
                  aria-hidden="true"
                >
                  <path
                    d="M7 4.500v15a1 1 0 0 0 1.500.870l12.500-7.500a1 1 0 0 0 0-1.740L8.500 3.630A1 1 0 0 0 7 4.500Z"
                    fill="currentColor"
                  />
                </svg>
              </button>
            )}
          </>
        )}
      </div>
      {working && (
        <progress value={job.progress} max={1} aria-label="Making the video" />
      )}

      <div className="share-actions">
        {working ? (
          <button
            type="button"
            className="button quiet"
            onClick={() => abort.current?.abort()}
          >
            Cancel
          </button>
        ) : job.state === "done" ? (
          <>
            <button
              type="button"
              className="button"
              onClick={() => share(job.file)}
            >
              Post on X
            </button>
            <a className="button quiet" href={job.url} download={job.file.name}>
              Download
            </a>
            <button
              type="button"
              className="button quiet"
              onClick={() => setJob({ state: "idle" })}
            >
              Make another
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button" onClick={make}>
              Make the video
            </button>
            <fieldset>
              <legend className="sr-only">Video shape</legend>
              {(["wide", "tall"] as const).map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="video-shape"
                    checked={shape === option}
                    onChange={() => setShape(option)}
                  />
                  <span>{option === "wide" ? "Wide" : "Tall"}</span>
                </label>
              ))}
            </fieldset>
          </>
        )}
      </div>
      <p className="share-note" role="status">
        {job.state === "failed"
          ? job.message
          : working
            ? "Keep this tab open and in front."
            : job.state === "done"
              ? "Ready. On a computer, Post on X downloads the video so you can attach it."
              : `${Math.round(edit.seconds)} seconds, with sound. Made on your own device in about two minutes.`}
      </p>
    </div>
  );
}
