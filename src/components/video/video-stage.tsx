"use client";

import { useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  DepthOfField,
  EffectComposer,
  SMAA,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ThreeCanvas } from "@remotion/three";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  Object3D,
  PerspectiveCamera,
  Vector3,
} from "three";
import {
  aim,
  findGoals,
  focusRange,
  layOutGraph,
  lineGeometry,
  lineMaterial,
  pose,
  StageSet,
} from "@/components/film/choreography";
import type { VideoStageProps } from "@/types";
import { FOV, GREYS } from "@/constants";

const { smootherstep, lerp, clamp } = MathUtils;
const settle = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 4;

export function VideoStage(props: VideoStageProps) {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      dpr={1}
      shadows="percentage"
      gl={{
        antialias: false,
        stencil: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      }}
      camera={{ fov: FOV, near: 0.1, far: 420 }}
    >
      <StageSet />
      <Lines {...props} />
    </ThreeCanvas>
  );
}

function Lines({ cuts, onReady, ...data }: VideoStageProps) {
  const { levels, offset, counts, scenes } = data;
  const { fps, width, height } = useVideoConfig();
  const time = useCurrentFrame() / fps;
  const mesh = useRef<InstancedMesh>(null);
  const drawn = useRef(false);
  const focus = useRef<DepthOfFieldEffect>(null);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const count = levels.length;
  const aspect = width / height;
  const graph = useMemo(
    () => layOutGraph(count, offset, aspect),
    [count, offset, aspect],
  );
  const geometry = useMemo(() => lineGeometry(count), [count]);
  const material = useMemo(() => lineMaterial(), []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const goals = useMemo(
    () => findGoals({ levels, offset, counts, scenes }, graph),
    [levels, offset, counts, scenes, graph],
  );
  const scratch = useMemo(
    () => ({
      object: new Object3D(),
      color: new Color(),
      dark: new Color(GREYS[0]),
      eye: new Vector3(),
      look: new Vector3(),
      eyeBefore: new Vector3(),
      lookBefore: new Vector3(),
    }),
    [],
  );

  useFrame((state) => {
    const blades = mesh.current;
    if (!blades) return;
    if (onReady && !drawn.current) {
      drawn.current = true;
      requestAnimationFrame(() => requestAnimationFrame(onReady));
    }
    const index = Math.min(
      scenes.length - 1,
      cuts.findLastIndex((cut) => cut.start <= time),
    );
    const scene = scenes[index];
    const age = time - cuts[index].start;
    const goal = goals[index];
    const before = index ? goals[index - 1] : null;
    const beat =
      time >= cuts[1].start &&
      time < cuts[cuts.length - 1].start &&
      !(scene.id === "burst" && age < 2)
        ? Math.exp(-(time % 0.5) * 8)
        : 0;

    const glow = geometry.getAttribute("glow") as InstancedBufferAttribute;
    const { object, color, dark } = scratch;
    for (let i = 0; i < count; i++) {
      const to = goal[i];
      const from = before?.[i];
      const along = i / count;
      const wait =
        index === 0
          ? along * 1.5 - 0.7
          : scene.shape === "grid"
            ? along * 0.9
            : along * 0.3;
      const t = settle((age - wait) / (index === 0 ? 1.3 : 0.85));
      object.position.set(
        lerp(from?.x ?? to.x, to.x, t),
        lerp(from?.y ?? to.y, to.y, t),
        0,
      );
      object.scale.set(
        lerp(from?.width ?? to.width, to.width, t),
        lerp(from?.height ?? 0.001, to.height, t),
        lerp(from?.depth ?? to.depth, to.depth, t),
      );
      object.updateMatrix();
      blades.setMatrixAt(i, object.matrix);
      blades.setColorAt(i, color.copy(from?.color ?? dark).lerp(to.color, t));
      glow.setX(i, lerp(from?.glow ?? 0, to.glow, t) * (1 + beat * 0.55));
    }
    blades.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
    glow.needsUpdate = true;

    const { eye, look, eyeBefore, lookBefore } = scratch;
    pose(scene, goal, graph, aspect, age, eye, look);
    if (before) {
      const swing = smootherstep(age, 0, 0.95);
      pose(
        scenes[index - 1],
        before,
        graph,
        aspect,
        time - cuts[index - 1].start,
        eyeBefore,
        lookBefore,
      );
      eye.lerpVectors(eyeBefore, eye, swing);
      look.lerpVectors(lookBefore, look, swing);
    }
    eye.z *= 1 - beat * 0.006;
    aim(camera, state.scene, scene, eye, look, width, height);
    if (focus.current) {
      focus.current.cocMaterial.worldFocusDistance = eye.distanceTo(look);
      focus.current.cocMaterial.worldFocusRange = focusRange(scene);
      focus.current.bokehScale = scene.camera === "flat" ? 0 : 4.2;
    }
  });

  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[geometry, material, count]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <EffectComposer multisampling={0}>
        <DepthOfField ref={focus} bokehScale={4.2} resolutionScale={0.6} />
        <Bloom
          mipmapBlur
          luminanceThreshold={0.9}
          luminanceSmoothing={0.3}
          intensity={0.8}
        />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <SMAA />
        <Vignette offset={0.3} darkness={0.55} />
      </EffectComposer>
    </>
  );
}
