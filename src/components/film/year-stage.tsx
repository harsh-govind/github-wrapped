"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Bloom,
  DepthOfField,
  EffectComposer,
  N8AO,
  Noise,
  SMAA,
  ToneMapping,
  Vignette,
} from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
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
import type { Goal, YearStageProps } from "@/types";
import { FOV, GRAPH_ASSEMBLE_SECONDS, GREYS } from "@/constants";

export default function YearStage(props: YearStageProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={props.running ? "always" : "never"}
      gl={{
        antialias: false,
        powerPreference: "high-performance",
        stencil: false,
      }}
      camera={{ fov: FOV, near: 0.1, far: 420, position: [-22, 1.4, 6] }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            props.onLost();
          },
          { once: true },
        )
      }
    >
      <StageSet />
      <Lines {...props} />
    </Canvas>
  );
}

function Lines({
  levels,
  offset,
  counts,
  scenes,
  index,
  still,
}: YearStageProps) {
  const mesh = useRef<InstancedMesh>(null);
  const focus = useRef<DepthOfFieldEffect>(null);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const count = levels.length;
  const aspect = size.width / size.height;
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

  const now = useRef<Goal[]>([]);
  const started = useRef({ index: -1, time: 0 });
  const eye = useRef(new Vector3(-22, 1.4, 6));
  const look = useRef(new Vector3(-13, 1.2, 0));
  const scratch = useMemo(
    () => ({ object: new Object3D(), eye: new Vector3(), look: new Vector3() }),
    [],
  );

  useFrame((state, rawDelta) => {
    const blades = mesh.current;
    if (!blades) return;
    const delta = Math.min(rawDelta, 0.05);
    const time = state.clock.elapsedTime;
    if (started.current.index !== index) started.current = { index, time };
    const age = time - started.current.time;
    const scene = scenes[index];
    const goal = goals[index];
    if (now.current.length !== count) {
      now.current = goal.map((g) => ({
        ...g,
        height: 0.001,
        color: new Color(GREYS[0]),
        glow: 0,
      }));
    }

    const glow = geometry.getAttribute("glow") as InstancedBufferAttribute;
    const { object } = scratch;
    for (let i = 0; i < count; i++) {
      const line = now.current[i];
      const to = goal[i];
      const wait = still
        ? 0
        : scene.shape === "grid"
          ? (i / count) * GRAPH_ASSEMBLE_SECONDS
          : index === 0
            ? 0.2 + (i / count) * 1.7
            : (i / count) * 0.5;
      const ease = still
        ? 1
        : age < wait
          ? 0
          : 1 - Math.exp(-delta * (index === 0 ? 4 : 6));
      if (ease) {
        line.x += (to.x - line.x) * ease;
        line.y += (to.y - line.y) * ease;
        line.height += (to.height - line.height) * ease;
        line.width += (to.width - line.width) * ease;
        line.depth += (to.depth - line.depth) * ease;
        line.glow += (to.glow - line.glow) * ease;
        line.color.lerp(to.color, ease);
      }
      object.position.set(line.x, line.y, 0);
      object.scale.set(line.width, line.height, line.depth);
      object.updateMatrix();
      blades.setMatrixAt(i, object.matrix);
      blades.setColorAt(i, line.color);
      glow.setX(i, line.glow);
    }
    blades.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
    glow.needsUpdate = true;

    pose(
      scene,
      goal,
      graph,
      aspect,
      still ? 0 : age,
      scratch.eye,
      scratch.look,
    );
    const pull = still ? 1 : 1 - Math.exp(-delta * 2.1);
    eye.current.lerp(scratch.eye, pull);
    look.current.lerp(scratch.look, pull);
    aim(
      camera,
      state.scene,
      scene,
      eye.current,
      look.current,
      size.width,
      size.height,
    );
    if (focus.current) {
      focus.current.cocMaterial.worldFocusDistance = eye.current.distanceTo(
        look.current,
      );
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
        <N8AO aoRadius={0.6} intensity={2.2} distanceFalloff={0.8} halfRes />
        <DepthOfField ref={focus} bokehScale={4.2} resolutionScale={0.6} />
        <Bloom
          mipmapBlur
          luminanceThreshold={0.9}
          luminanceSmoothing={0.3}
          intensity={0.7}
        />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <SMAA />
        <Vignette offset={0.3} darkness={0.5} />
        <Noise premultiply opacity={0.12} />
      </EffectComposer>
    </>
  );
}
