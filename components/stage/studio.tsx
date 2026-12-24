"use client";

import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { Bloom, DepthOfField, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useMemo, type RefObject } from "react";
import { CanvasTexture, Color, SRGBColorSpace } from "three";

/** People who ask for less motion get a camera that holds still between moves. */
export const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export const BACKDROP = "#0d0f12";

/** Softboxes, as in a product shoot: one broad key, a cool side strip and a warm rim. */
export function Studio() {
  return (
    <>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#050607"]} />
        <Lightformer form="rect" intensity={2.6} color="#fff4e6" position={[-3, 8, -4]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 5, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#a9c8ff" position={[-9, 3, 3]} rotation={[0, Math.PI / 2, 0]} scale={[10, 1.4, 1]} />
        <Lightformer form="rect" intensity={3} color="#ffc9a3" position={[8, 4, -8]} rotation={[0, -Math.PI / 5, 0]} scale={[5, 3, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#e8f0ff" position={[2, 5, 12]} rotation={[0, Math.PI, 0]} scale={[14, 3, 1]} />
      </Environment>
      <spotLight
        castShadow position={[-7, 12, -5]} angle={0.62} penumbra={1} intensity={420} color="#fff0dd"
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-radius={6}
      />
      <spotLight position={[10, 5, -9]} angle={0.7} penumbra={1} intensity={220} color="#ff9a5c" />
      <spotLight position={[-10, 5, 9]} angle={0.6} penumbra={1} intensity={170} color="#8db4ff" />
      <spotLight position={[4, 9, 12]} angle={0.5} penumbra={1} intensity={190} color="#ffffff" />
    </>
  );
}

/** A lit wall far behind the desk, tinted by whoever leads, so towers read as silhouettes. */
export function Backdrop({ color, width = 64 }: { color: string; width?: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const context = canvas.getContext("2d")!;
    context.fillStyle = BACKDROP;
    context.fillRect(0, 0, 512, 256);
    const glow = context.createRadialGradient(256, 150, 0, 256, 150, 230);
    const tint = new Color(color);
    const rgba = (gain: number, alpha: number) => {
      const c = tint.clone().lerp(new Color("#59606a"), 0.45).multiplyScalar(gain);
      return `rgba(${[c.r, c.g, c.b].map((v) => Math.round(Math.sqrt(v) * 255)).join()},${alpha})`;
    };
    glow.addColorStop(0, rgba(0.24, 1));
    glow.addColorStop(0.45, rgba(0.09, 0.75));
    glow.addColorStop(1, rgba(0.03, 0));
    context.fillStyle = glow;
    context.fillRect(0, 0, 512, 256);
    // Dark along the bottom, so the wall and the desk meet without a visible edge.
    const floor = context.createLinearGradient(0, 256, 0, 150);
    floor.addColorStop(0, BACKDROP);
    floor.addColorStop(0.42, BACKDROP);
    floor.addColorStop(1, "rgba(13,15,18,0)");
    context.fillStyle = floor;
    context.fillRect(0, 0, 512, 256);
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, [color]);
  return (
    <mesh position={[0, 6.6, -19]}>
      <planeGeometry args={[width, 24]} />
      <meshBasicMaterial map={texture} fog={false} />
    </mesh>
  );
}

/** A dark desk that catches blurred reflections. */
export function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.62, 0]} receiveShadow>
      <planeGeometry args={[120, 120]} />
      <MeshReflectorMaterial
        resolution={512} blur={[500, 160]} mixBlur={1.1} mixStrength={9} mirror={0.35}
        roughness={0.85} metalness={0.4} color="#15181c" depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3}
      />
    </mesh>
  );
}

/** The lens and the grade. AgX is the colour transform Blender uses by default. */
export function Finish({ focus }: { focus: RefObject<DepthOfFieldEffect | null> }) {
  return (
    <EffectComposer multisampling={0}>
      <N8AO aoRadius={0.7} intensity={2.4} distanceFalloff={0.8} halfRes />
      <DepthOfField ref={focus} bokehScale={4.5} resolutionScale={0.6} />
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={0.75} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <SMAA />
      <Vignette offset={0.25} darkness={0.55} />
      <Noise premultiply opacity={0.16} />
    </EffectComposer>
  );
}
