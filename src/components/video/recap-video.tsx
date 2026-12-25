"use client";

import { Audio } from "@remotion/media";
import type { CSSProperties } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { number } from "@/lib/utils/dates";
import { SceneExtra } from "@/components/film/scene-extra";
import { VideoStage } from "@/components/video/video-stage";
import type {
  BesideProps,
  CornerProps,
  EndProps,
  RecapVideoProps,
  TimeProps,
  WordsProps,
} from "@/types";
import { VIDEO_FONT } from "@/constants";

const out = Easing.bezier(0.16, 1, 0.3, 1);
const held = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export function RecapVideo({
  edit,
  sound,
  host,
  person,
  year,
  total,
  facts,
  time,
  ...data
}: RecapVideoProps) {
  const { fps, width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const unit = Math.min(width, height) / 1080;
  const at = (seconds: number) => Math.round(seconds * fps);
  const end = edit.cuts[edit.cuts.length - 1];
  const flashes = edit.cuts.filter(({ id }, i) => i === 1 || id === "grid");
  const flash = Math.max(
    0,
    ...flashes.map(({ start }) =>
      frame >= at(start)
        ? interpolate(frame - at(start), [0, 11], [0.55, 0], held)
        : 0,
    ),
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#000",
        color: "#f4f4f5",
        fontFamily: VIDEO_FONT,
        letterSpacing: "-0.03em",
      }}
    >
      <VideoStage {...data} scenes={edit.scenes} cuts={edit.cuts} />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0) 22%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.86))",
        }}
      />

      {edit.scenes.map((scene, i) => (
        <Sequence
          key={scene.id}
          from={at(edit.cuts[i].start)}
          durationInFrames={at(edit.cuts[i].end - edit.cuts[i].start)}
          layout="none"
        >
          <Words
            scene={scene}
            opening={i === 0}
            unit={unit}
            room={
              (scene.extra && width > height ? width * 0.58 : width) -
              168 * unit
            }
            length={at(edit.cuts[i].end - edit.cuts[i].start)}
          />
          {scene.extra && (
            <Beside
              extra={scene.extra}
              unit={unit}
              upright={width < height}
              length={at(edit.cuts[i].end - edit.cuts[i].start)}
            />
          )}
        </Sequence>
      ))}
      <Sequence
        from={at(edit.cuts[1].start)}
        durationInFrames={at(end.start - edit.cuts[1].start)}
        layout="none"
      >
        <Corner person={person} host={host} time={time} unit={unit} />
      </Sequence>
      <Sequence from={at(end.start)} layout="none">
        <EndCard
          person={person}
          year={year}
          total={total}
          facts={facts}
          host={host}
          time={time}
          unit={unit}
        />
      </Sequence>

      <AbsoluteFill style={{ backgroundColor: "#eafff3", opacity: flash }} />
      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: interpolate(
            frame,
            [at(edit.seconds) - 14, at(edit.seconds) - 1],
            [0, 1],
            held,
          ),
        }}
      />
      {sound && <Audio src={sound} />}
    </AbsoluteFill>
  );
}

function useRise(delay: number, distance: number): CSSProperties {
  const t = interpolate(useCurrentFrame() - delay, [0, 20], [0, 1], {
    ...held,
    easing: out,
  });
  return {
    opacity: Math.min(1, t * 1.6),
    transform: `translateY(${(1 - t) * distance}px) rotate(${(1 - t) * 2}deg)`,
    transformOrigin: "0 100%",
  };
}

function Words({ scene, opening, unit, room, length }: WordsProps) {
  const frame = useCurrentFrame();
  const big = useRise(opening ? -20 : 2, 90 * unit);
  const line = useRise(opening ? -20 : 7, 60 * unit);
  const leave = interpolate(frame, [length - 5, length], [1, 0], held);
  const counted =
    typeof scene.big === "number"
      ? number(
          Math.round(
            scene.big *
              interpolate(frame, [0, 28], [0, 1], {
                ...held,
                easing: Easing.out(Easing.poly(4)),
              }),
          ),
        )
      : scene.big;
  const longest = Math.max(
    ...String(typeof scene.big === "number" ? number(scene.big) : scene.big)
      .split(" ")
      .map((word) => word.length),
  );
  const lines = String(scene.big).length * 0.58 * 230 * unit > room ? 2 : 1;
  const size = Math.min(
    (lines === 2 ? 172 : 230) * unit,
    room / (longest * 0.58),
  );
  return (
    <div
      style={{
        position: "absolute",
        left: 84 * unit,
        right: 84 * unit,
        bottom: 104 * unit,
        opacity: leave,
      }}
    >
      <div
        style={{
          ...big,
          fontSize: size,
          fontWeight: 600,
          letterSpacing: "-0.065em",
          lineHeight: 1,
        }}
      >
        {counted}
      </div>
      <div
        style={{
          ...line,
          paddingLeft: 58 * unit,
          marginTop: 10 * unit,
          fontSize: 48 * unit,
          fontWeight: 500,
          letterSpacing: "-0.035em",
          lineHeight: 1.2,
        }}
      >
        {scene.line}
      </div>
    </div>
  );
}

function Beside({ extra, unit, upright, length }: BesideProps) {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        opacity: interpolate(frame, [length - 5, length], [1, 0], held),
      }}
    >
      <SceneExtra
        extra={extra}
        unit={unit}
        upright={upright}
        progress={(i) =>
          interpolate(frame - 6 - i * 3, [0, 20], [0, 1], {
            ...held,
            easing: out,
          })
        }
      />
    </div>
  );
}

function Corner({ person, host, time, unit }: CornerProps) {
  const opacity = interpolate(useCurrentFrame(), [6, 24], [0, 1], held);
  return (
    <div
      style={{
        position: "absolute",
        top: 62 * unit,
        left: 84 * unit,
        right: 84 * unit,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: 30 * unit,
        fontWeight: 500,
        opacity,
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        <Img
          src={person.avatar}
          style={{
            width: 58 * unit,
            height: 58 * unit,
            marginRight: 18 * unit,
            borderRadius: 17 * unit,
          }}
        />
        {person.login}
      </div>
      <div style={{ color: "#b9b9c0", textAlign: "right", lineHeight: 1.2 }}>
        {host}
        <Time time={time} unit={unit} />
      </div>
    </div>
  );
}

function Time({ time, unit }: TimeProps) {
  return (
    <div
      style={{
        marginTop: 6 * unit,
        color: "#a1a1aa",
        fontSize: 22 * unit,
        fontWeight: 400,
        letterSpacing: 0,
      }}
    >
      {time}
    </div>
  );
}

function EndCard({ person, year, total, facts, host, time, unit }: EndProps) {
  const dim = interpolate(useCurrentFrame(), [0, 16], [0, 0.84], held);
  const parts = [
    useRise(3, 70 * unit),
    useRise(8, 70 * unit),
    useRise(14, 60 * unit),
    useRise(24, 50 * unit),
  ].map((style) => ({ ...style, transformOrigin: "50% 100%" }));
  return (
    <>
      <AbsoluteFill style={{ backgroundColor: "#000", opacity: dim }} />
      <AbsoluteFill
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
        }}
      >
        <div
          style={{
            ...parts[0],
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <Img
            src={person.avatar}
            style={{
              width: 150 * unit,
              height: 150 * unit,
              borderRadius: 44 * unit,
            }}
          />
          <div
            style={{
              marginTop: 22 * unit,
              fontSize: 40 * unit,
              fontWeight: 600,
            }}
          >
            {person.name}
          </div>
        </div>
        <div style={parts[1]}>
          <div
            style={{
              marginTop: 26 * unit,
              fontSize: 224 * unit,
              fontWeight: 600,
              letterSpacing: "-0.065em",
              lineHeight: 1,
            }}
          >
            {number(total)}
          </div>
          <div
            style={{
              marginTop: 6 * unit,
              color: "#a1a1aa",
              fontSize: 44 * unit,
              fontWeight: 500,
            }}
          >
            contributions in {year}
          </div>
        </div>
        <div style={{ ...parts[2], display: "flex", marginTop: 54 * unit }}>
          {facts.map(([label, value]) => (
            <div key={label} style={{ width: 270 * unit }}>
              <div style={{ fontSize: 44 * unit, fontWeight: 600 }}>
                {value}
              </div>
              <div
                style={{
                  marginTop: 4 * unit,
                  color: "#a1a1aa",
                  fontSize: 27 * unit,
                }}
              >
                {label}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            ...parts[3],
            marginTop: 62 * unit,
            padding: `${20 * unit}px ${38 * unit}px`,
            borderRadius: 22 * unit,
            backgroundColor: "#6df0a8",
            color: "#04140b",
            fontSize: 36 * unit,
            fontWeight: 600,
          }}
        >
          Get yours at {host}
        </div>
        <div style={{ ...parts[3], marginTop: 16 * unit }}>
          <Time time={time} unit={unit} />
        </div>
      </AbsoluteFill>
    </>
  );
}
