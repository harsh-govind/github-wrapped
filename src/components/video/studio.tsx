"use client";

import { Player, type PlayerRef } from "@remotion/player";
import { canRenderMediaOnWeb, renderMediaOnWeb } from "@remotion/web-renderer";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { edit as makeEdit } from "@/lib/video/edit";
import { RecapVideo } from "@/components/video/recap-video";
import { cheer } from "@/lib/guest/cheer";
import { trackEvent } from "@/lib/logging/client";
import { makeSoundtrack } from "@/lib/video/soundtrack";
import { VideoLoader } from "@/components/video/video-loader";
import type { Playback, RenderJob, Shape, StudioProps } from "@/types";
import {
  ANALYTICS_EVENTS,
  FPS,
  PLAY_ANYWAY_AFTER,
  PREPARE_MARGIN,
  VIDEO_FRAME_TIMEOUT,
  VIDEO_SHAPES,
} from "@/constants";
import { track } from "@/lib/analytics/client";

export default function Studio({
  scenes,
  filename,
  post,
  poster,
  ...video
}: StudioProps) {
  const edit = useMemo(() => makeEdit(scenes), [scenes]);
  const [shape, setShape] = useState<Shape>("wide");
  const [playback, setPlayback] = useState<Playback>("idle");
  const [mounted, setMounted] = useState(false);
  const player = useRef<PlayerRef>(null);
  const root = useRef<HTMLDivElement>(null);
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

  const prepare = useEffectEvent(() => void getSound().catch(() => {}));

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        prepare();
      },
      { rootMargin: PREPARE_MARGIN },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);

  async function watch() {
    track(ANALYTICS_EVENTS.videoPlayed, { shape });
    setPlayback("loading");
    await getSound().catch(() => {});
    setMounted(true);
  }

  const start = useCallback(() => {
    player.current?.play();
    setPlayback("playing");
  }, []);

  useEffect(() => {
    if (!mounted || playback !== "loading") return;
    const timer = setTimeout(start, PLAY_ANYWAY_AFTER);
    return () => clearTimeout(timer);
  }, [mounted, playback, start]);

  function changeShape(next: Shape) {
    track(ANALYTICS_EVENTS.videoShapeChanged, { shape: next });
    setShape(next);
    if (mounted) setPlayback("loading");
  }

  const watchedProps = { ...inputProps, onReady: start };

  async function make() {
    const startedAt = performance.now();
    const seconds = () => Math.round((performance.now() - startedAt) / 1000);
    track(ANALYTICS_EVENTS.videoStarted, { shape });
    setPlayback("idle");
    setMounted(false);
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
        track(ANALYTICS_EVENTS.videoFailed, { shape, reason: "unsupported" });
        setJob({
          state: "failed",
          message:
            "This browser can’t make videos. Try the latest Chrome, Edge or Safari on a computer.",
        });
        return;
      }
      const url = await getSound();
      const props = { ...inputProps, sound: url };
      const render = () =>
        renderMediaOnWeb({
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
          delayRenderTimeoutInMilliseconds: VIDEO_FRAME_TIMEOUT,
          isProduction: process.env.NODE_ENV === "production",
          signal: controller.signal,
          onProgress: ({ progress }) => setJob({ state: "working", progress }),
        });
      // Phones sometimes stall on one frame (seen on iOS Safari) and then
      // render fine on a fresh start, so restart once before giving up.
      let result: Awaited<ReturnType<typeof render>>;
      try {
        result = await render();
      } catch (error) {
        if (controller.signal.aborted) throw error;
        track(ANALYTICS_EVENTS.videoRetried, {
          shape,
          reason:
            error instanceof Error ? error.message.slice(0, 200) : "unknown",
          seconds: seconds(),
        });
        setJob({ state: "working", progress: 0 });
        result = await render();
      }
      const { getBlob } = result;
      const file = new File([await getBlob()], `${filename}.mp4`, {
        type: "video/mp4",
      });
      setJob({ state: "done", url: URL.createObjectURL(file), file });
      track(ANALYTICS_EVENTS.videoMade, { shape, seconds: seconds() });
      trackEvent("video_made", shape);
      cheer();
    } catch (error) {
      if (controller.signal.aborted) {
        track(ANALYTICS_EVENTS.videoCancelled, { shape, seconds: seconds() });
        return setJob({ state: "idle" });
      }
      track(ANALYTICS_EVENTS.videoFailed, {
        shape,
        reason:
          error instanceof Error ? error.message.slice(0, 200) : "unknown",
        seconds: seconds(),
      });
      console.error(error);
      setJob({
        state: "failed",
        message:
          "The video didn’t finish. Close other heavy tabs and try again.",
      });
    }
  }

  async function share(file: File) {
    track(ANALYTICS_EVENTS.videoShared, { shape });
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
    <div className="studio" ref={root}>
      <div
        className="screen"
        style={{ aspectRatio: `${size.width} / ${size.height}` }}
        data-shape={shape}
      >
        {job.state === "done" ? (
          <video src={job.url} controls autoPlay playsInline />
        ) : mounted ? (
          <Player
            ref={player}
            key={shape}
            component={RecapVideo}
            inputProps={watchedProps}
            durationInFrames={durationInFrames}
            fps={FPS}
            compositionWidth={size.width}
            compositionHeight={size.height}
            controls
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
            ) : playback === "loading" ? null : (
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
        {playback === "loading" && !working && job.state !== "done" && (
          <VideoLoader label="Getting your video ready" />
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
                    onChange={() => changeShape(option)}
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
