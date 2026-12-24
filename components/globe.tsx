"use client";

import { useEffect, useRef } from "react";
import { landPoints } from "@/lib/land";
import type { LivePlace } from "@/lib/live";
import type { Place } from "@/lib/zones";

type Props = { places: LivePlace[]; you: Place | null };
type Vector = [number, number, number];

const RADIANS = Math.PI / 180;
const SPIN = 5 * RADIANS; // per second
const SHADES = 10;
const names = new Intl.DisplayNames("en", { type: "region" });

const vector = (lat: number, lon: number): Vector => {
  const [a, b] = [lat * RADIANS, lon * RADIANS];
  return [Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)];
};

/**
 * The world as dots, with a pin for each place people are visiting from. Taller means more
 * visits this week, and a pulse means someone is there now. Drag to spin it.
 */
export function Globe({ places, you }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const data = useRef<Props>({ places, you });
  const redraw = useRef(() => {});
  useEffect(() => {
    data.current = { places, you };
    redraw.current();
  }, [places, you]);

  useEffect(() => {
    const node = canvas.current!;
    const pen = node.getContext("2d");
    if (!pen) return;
    const land = landPoints().map(([lat, lon]) => vector(lat, lon));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const font = getComputedStyle(node).fontFamily;
    let [turn, tilt, speed] = [-20 * RADIANS, 18 * RADIANS, SPIN];
    let [size, scale, frame, last] = [0, 1, 0, 0];
    let [visible, placed] = [false, false];
    let held: { x: number; y: number; at: number } | null = null;

    function draw(now: number) {
      const { places, you } = data.current;
      if (you && !placed) {
        // Starts with the visitor's side of the world facing them.
        turn = -you.lon * RADIANS + (still ? 0 : 0.35);
        placed = true;
      }
      const c = size / 2;
      const r = size * 0.4;
      const [sinT, cosT, sinA, cosA] = [Math.sin(turn), Math.cos(turn), Math.sin(tilt), Math.cos(tilt)];
      const rotate = ([x, y, z]: Vector): Vector => {
        const [x1, z1] = [x * cosT + z * sinT, z * cosT - x * sinT];
        return [x1, y * cosA - z1 * sinA, y * sinA + z1 * cosA];
      };
      pen!.setTransform(scale, 0, 0, scale, 0, 0);
      pen!.clearRect(0, 0, size, size);

      const halo = pen!.createRadialGradient(c, c, r * 0.96, c, c, r * 1.24);
      halo.addColorStop(0, "rgb(255 255 255 / 0.16)");
      halo.addColorStop(0.25, "rgb(255 255 255 / 0.05)");
      halo.addColorStop(1, "rgb(255 255 255 / 0)");
      pen!.fillStyle = halo;
      pen!.fillRect(0, 0, size, size);
      const body = pen!.createRadialGradient(c - r * 0.35, c - r * 0.5, r * 0.1, c, c, r);
      body.addColorStop(0, "#1d1e22");
      body.addColorStop(0.6, "#0c0c0e");
      body.addColorStop(1, "#050506");
      pen!.fillStyle = body;
      pen!.beginPath();
      pen!.arc(c, c, r, 0, 7);
      pen!.fill();
      pen!.strokeStyle = "rgb(255 255 255 / 0.22)";
      pen!.lineWidth = 1;
      pen!.stroke();

      // Dots are grouped by how lit they are, so the pen changes colour ten times, not thousands.
      const shades: number[][] = Array.from({ length: SHADES }, () => []);
      for (const point of land) {
        const [x, y, z] = rotate(point);
        if (z <= 0.02) continue;
        const light = Math.max(0, -x * 0.42 + y * 0.52 + z * 0.74);
        shades[Math.min(SHADES - 1, Math.floor((0.12 + light * 0.88) * Math.min(1, z * 3) * SHADES))].push(c + x * r, c - y * r, z);
      }
      const dot = size / 210;
      shades.forEach((dots, i) => {
        pen!.fillStyle = `rgb(235 235 240 / ${0.1 + (i / SHADES) * 0.8})`;
        pen!.beginPath();
        for (let k = 0; k < dots.length; k += 3) {
          const radius = dot * (0.45 + dots[k + 2] * 0.4);
          pen!.moveTo(dots[k] + radius, dots[k + 1]);
          pen!.arc(dots[k], dots[k + 1], radius, 0, 7);
        }
        pen!.fill();
      });

      const peak = Math.max(1, ...places.map(({ week }) => week));
      const labels: { from: number; to: number; y: number; text: string; bright: boolean }[] = [];
      pen!.font = `500 13px ${font}`;
      for (const place of places) {
        const [x, y, z] = rotate(vector(place.lat, place.lon));
        if (z < 0.03) continue;
        const [bx, by] = [c + x * r, c - y * r];
        const height = 1.05 + 0.13 * Math.sqrt(place.week / peak);
        const [tx, ty] = [c + x * r * height, c - y * r * height];
        pen!.globalAlpha = Math.min(1, z * 4);
        pen!.strokeStyle = "#52d697";
        pen!.fillStyle = "#6df0a8";
        pen!.lineWidth = 1.5;
        pen!.beginPath();
        pen!.moveTo(bx, by);
        pen!.lineTo(tx, ty);
        pen!.stroke();
        pen!.beginPath();
        pen!.arc(tx, ty, place.now ? 4.5 : 3, 0, 7);
        pen!.fill();
        if (place.now) {
          for (const offset of still ? [0.4] : [0, 0.5]) {
            const t = still ? offset : (now / 2200 + offset) % 1;
            pen!.globalAlpha = (1 - t) * 0.7 * Math.min(1, z * 4);
            pen!.beginPath();
            pen!.arc(tx, ty, 5 + t * size * 0.045, 0, 7);
            pen!.stroke();
          }
        }
        pen!.globalAlpha = 1;
        const mine = you?.lat === place.lat && you.lon === place.lon;
        const name = mine ? "You" : names.of(place.country) ?? place.country;
        const text = place.now > 1 ? `${name}, ${place.now} now` : name;
        const width = pen!.measureText(text).width;
        const from = tx + 12 + width > size ? tx - 12 - width : tx + 12;
        const to = from + width;
        // Busiest first, so a label that would run into another one is the lesser of the two.
        if (z > 0.3 && labels.length < 6 && labels.every((label) => Math.abs(label.y - ty) > 18 || from > label.to + 14 || to < label.from - 14)) {
          labels.push({ from, to, y: ty, text, bright: place.now > 0 });
        }
      }
      pen!.textAlign = "left";
      pen!.textBaseline = "middle";
      pen!.lineJoin = "round";
      for (const { from, y, text, bright } of labels) {
        pen!.strokeStyle = "rgb(0 0 0 / 0.75)";
        pen!.lineWidth = 4;
        pen!.strokeText(text, from, y);
        pen!.fillStyle = bright ? "#fff" : "#c4c4cb";
        pen!.fillText(text, from, y);
      }
    }

    function tick(now: number) {
      const seconds = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!held) {
        speed += (SPIN - speed) * Math.min(1, seconds * 1.5);
        turn += speed * seconds;
        tilt += (18 * RADIANS - tilt) * Math.min(1, seconds * 0.8);
      }
      draw(now);
      frame = requestAnimationFrame(tick);
    }
    const run = () => {
      cancelAnimationFrame(frame);
      if (!visible) return;
      if (still) draw(0);
      else {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    redraw.current = () => { if (still && size) draw(0); };

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      run();
    });
    const resizer = new ResizeObserver(() => {
      size = node.clientWidth;
      scale = Math.min(2, devicePixelRatio);
      node.width = node.height = Math.round(size * scale);
      if (visible) draw(performance.now());
    });
    const down = (event: PointerEvent) => {
      held = { x: event.clientX, y: event.clientY, at: event.timeStamp };
      speed = 0;
      node.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!held) return;
      const by = (event.clientX - held.x) / (size * 0.4);
      const seconds = Math.max(0.008, (event.timeStamp - held.at) / 1000);
      turn += by;
      tilt = Math.max(-1.2, Math.min(1.2, tilt + (event.clientY - held.y) / (size * 0.4)));
      speed = Math.max(-6, Math.min(6, by / seconds));
      held = { x: event.clientX, y: event.clientY, at: event.timeStamp };
      if (still) draw(0);
    };
    const up = () => { held = null; };
    watcher.observe(node);
    resizer.observe(node);
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      resizer.disconnect();
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
    };
  }, []);

  return <canvas ref={canvas} className="globe" role="img" aria-label="A globe with a pin for each place people are visiting from. The busiest are listed beside it." />;
}
