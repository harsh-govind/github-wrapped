"use client";

/* The frame loop changes three.js objects in place, sixty times a second. That is how three.js
   works, and it happens outside React's render, so the immutability rule doesn't apply here. */
/* eslint-disable react-hooks/immutability */

import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import {
  Color, Fog, InstancedBufferAttribute, InstancedMesh, MathUtils, MeshPhysicalMaterial, Object3D, PerspectiveCamera, Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { LEVELS } from "@/lib/palette";
import type { Scene } from "@/lib/scenes";

type Props = {
  levels: number[];
  /** Weekday of January 1st, 0 for Monday. */
  offset: number;
  counts: number[]; hours: number[] | null; scenes: Scene[]; index: number; running: boolean; still: boolean };

const BACKGROUND = "#08080a";
const PITCH = 0.1;
const GREYS = ["#101113", "#33363b", "#4b4f56", "#686d75", "#8b9099"];
const BLADE = 0.062;
/** The closing contribution graph: distance between squares, and seconds it takes to assemble. */
const CELL = 0.72;
const ASSEMBLE = 1.7;
/** Lifted clear of the floor, so its shadow doesn't dim the bottom rows. */
const LIFT = 2.4;

export default function YearStage(props: Props) {
  return (
    <Canvas
      shadows="percentage" dpr={[1, 1.75]} frameloop={props.running ? "always" : "never"}
      gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 30, near: 0.1, far: 420, position: [-22, 1.4, 6] }}
    >
      <color attach="background" args={[BACKGROUND]} />
      <fog attach="fog" args={[BACKGROUND, 18, 62]} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#030304"]} />
        <Lightformer form="rect" intensity={2.4} position={[0, 9, -5]} rotation={[Math.PI / 2, 0, 0]} scale={[44, 5, 1]} />
        <Lightformer form="rect" intensity={1.5} color="#dfe9ff" position={[-20, 3, 4]} rotation={[0, Math.PI / 2, 0]} scale={[12, 3, 1]} />
        <Lightformer form="rect" intensity={1.8} position={[20, 4, -4]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={0.7} position={[0, 4, 16]} rotation={[0, Math.PI, 0]} scale={[40, 2, 1]} />
      </Environment>
      <spotLight castShadow position={[-14, 15, 9]} angle={0.75} penumbra={1} intensity={900} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />
      <spotLight position={[16, 9, -12]} angle={0.8} penumbra={1} intensity={620} color="#cfe0ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <MeshReflectorMaterial
          resolution={512} blur={[420, 120]} mixBlur={1} mixStrength={14} mirror={0.4}
          roughness={0.8} metalness={0.5} color="#0c0c0f" depthScale={0.5} minDepthThreshold={0.4} maxDepthThreshold={1.4}
        />
      </mesh>
      <Lines {...props} />
    </Canvas>
  );
}

type Goal = { x: number; y: number; height: number; width: number; depth: number; color: Color; glow: number };

function Lines({ levels, offset, counts, hours, scenes, index, still }: Props) {
  const mesh = useRef<InstancedMesh>(null);
  const focus = useRef<DepthOfFieldEffect>(null);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const count = levels.length;
  const at = (i: number) => (i - (count - 1) / 2) * PITCH;
  // Upright screens get the graph in two halves, January to June above July to December.
  const upright = size.width / size.height < 0.9;
  const graph = useMemo(() => {
    const weeks = Math.ceil((count + offset) / 7);
    const columns = upright ? Math.ceil(weeks / 2) : weeks;
    return { columns, width: columns * CELL, height: (upright ? 15 : 7) * CELL };
  }, [count, offset, upright]);

  const geometry = useMemo(() => {
    const blade = new RoundedBoxGeometry(BLADE, 1, 1.5, 2, 0.014);
    blade.translate(0, 0.5, 0);
    blade.setAttribute("glow", new InstancedBufferAttribute(new Float32Array(count), 1));
    return blade;
  }, [count]);
  const material = useMemo(() => {
    const plastic = new MeshPhysicalMaterial({ roughness: 0.36, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25 });
    // Each line can give off its own light, which is how the subject of a shot stands out.
    plastic.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float glow;\nvarying float vGlow;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vGlow;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;");
    };
    return plastic;
  }, []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);

  // Where every line should be in every scene.
  const goals = useMemo(() => {
    const peak = Math.max(1, ...counts);
    const busiestHour = Math.max(1, ...(hours ?? [1]));
    return scenes.map((scene): Goal[] =>
      levels.map((level, i) => {
        const lit = scene.lit.some(([from, to]) => i >= from && i <= to);
        const glows = lit && scene.lit.length > 0;
        const color = new Color(glows ? LEVELS[Math.max(level, scene.shape === "hours" ? 3 : 1)] : GREYS[level]);
        if (scene.shape === "grid") {
          const slot = i + offset;
          const week = Math.floor(slot / 7);
          const lower = week >= graph.columns;
          return {
            x: ((week % graph.columns) - (graph.columns - 1) / 2) * CELL,
            y: LIFT + (6 - (slot % 7) + (upright && !lower ? 8 : 0)) * CELL,
            height: CELL * 0.82, width: (CELL * 0.82) / BLADE, depth: 0.1,
            color: new Color(LEVELS[level]), glow: [0.5, 0.9, 1.1, 1.4, 1.8][level],
          };
        }
        if (scene.shape === "hours") {
          const hour = Math.min(23, Math.floor((i / levels.length) * 24));
          return {
            x: at(i) + (hour - 11.5) * 0.16, y: 0, height: 0.05 + 4.6 * ((hours?.[hour] ?? 0) / busiestHour), width: 1.25, depth: 1,
            color: glows ? color : new Color(GREYS[2]), glow: glows ? 0.7 : 0,
          };
        }
        return {
          // Eased a little, so one enormous day doesn't flatten the rest of the year.
          x: at(i), y: 0, height: counts[i] ? 0.16 + 4.8 * (counts[i] / peak) ** 0.62 : 0.05, width: 1, depth: 1,
          color, glow: glows ? 0.12 + level * 0.2 : 0,
        };
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `at` only depends on the length of `levels`
  }, [scenes, levels, counts, hours, offset, graph, upright]);

  const now = useRef<Goal[]>([]);
  const started = useRef({ index: -1, time: 0 });
  const eye = useRef(new Vector3(-22, 1.4, 6));
  const look = useRef(new Vector3(-13, 1.2, 0));
  const scratch = useMemo(() => ({ object: new Object3D(), eye: new Vector3(), look: new Vector3() }), []);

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
      now.current = goal.map((g) => ({ ...g, height: 0.001, color: new Color(GREYS[0]), glow: 0 }));
    }

    const glow = geometry.getAttribute("glow") as InstancedBufferAttribute;
    const { object } = scratch;
    for (let i = 0; i < count; i++) {
      const line = now.current[i];
      const to = goal[i];
      // Changes ripple along the year.
      const wait = still ? 0 : scene.shape === "grid" ? (i / count) * ASSEMBLE : index === 0 ? 0.2 + (i / count) * 1.7 : (i / count) * 0.5;
      const ease = still ? 1 : age < wait ? 0 : 1 - Math.exp(-delta * (index === 0 ? 4 : 6));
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

    pose(scene, age, scratch.eye, scratch.look);
    const pull = still ? 1 : 1 - Math.exp(-delta * 2.1);
    eye.current.lerp(scratch.eye, pull);
    look.current.lerp(scratch.look, pull);
    camera.position.copy(eye.current);
    camera.lookAt(look.current);
    // The words sit low, so the subject is framed above the middle.
    camera.setViewOffset(size.width, size.height, 0, size.height * (scene.camera === "flat" ? 0.12 : 0.15), size.width, size.height);
    // The fog hides where the floor ends, but must never reach the subject.
    if (state.scene.fog instanceof Fog) {
      const reach = Math.max(18, eye.current.distanceTo(look.current) * 1.25);
      state.scene.fog.near = reach;
      state.scene.fog.far = reach + 44;
    }
    if (focus.current) {
      focus.current.cocMaterial.worldFocusDistance = eye.current.distanceTo(look.current);
      focus.current.cocMaterial.worldFocusRange = { macro: 2.2, track: 5, near: 6, rise: 7, wide: 16, high: 16, front: 60, flat: 400 }[scene.camera];
      focus.current.bokehScale = scene.camera === "flat" ? 0 : 4.2;
    }
  });

  /** One slow move per shot. `age` is how long the shot has been running. */
  function pose(scene: Scene, age: number, to: Vector3, target: Vector3) {
    const aspect = size.width / size.height;
    const back = MathUtils.clamp(1.7 / aspect, 1, 2.4);
    const drift = still ? 0 : Math.min(age, 8);
    // Far enough back for the whole year to be in frame.
    const fit = (count * PITCH * 0.58) / Math.tan(MathUtils.degToRad(camera.fov / 2)) / aspect;
    const [from, until] = scene.lit[0] ?? [0, count - 1];
    const middle = at((from + until) / 2);
    const height = goals[index][Math.round((from + until) / 2)].height;
    switch (scene.camera) {
      case "rise":
        to.set(-15 + drift * 1.1, 1.9 + drift * 0.08, 8);
        target.set(-7.5 + drift * 1.1, 2.3, 0);
        break;
      case "wide":
        to.set((-10 + drift * 0.9) * back, 4.8, 17 * back);
        target.set(-1 + drift * 0.2, 1.3, 0);
        break;
      case "high":
        to.set((9 - drift * 0.8) * back, 10.5 * back, 13.5 * back);
        target.set(1, 0.4, 0);
        break;
      case "track": {
        const reach = Math.max(1.2, at(until) - at(from));
        const along = MathUtils.lerp(at(from), at(until), MathUtils.clamp(drift / 4.5, 0, 1));
        to.set(along - 4.2, 3.4, (8.2 + reach * 0.3) * Math.min(back, 1.5));
        target.set(along + 0.4, 2.5, 0);
        break;
      }
      case "macro":
        to.set(middle + 3.6 - drift * 0.3, height + 0.7, 7.4 * Math.min(back, 1.5));
        target.set(middle, height * 0.78, 0);
        break;
      case "near":
        to.set(middle - 4.4 + drift * 0.6, 3.8, 11.5 * Math.min(back, 1.6));
        target.set(middle, 2.7, 0);
        break;
      case "front":
        to.set((-4 + drift * 0.7) * back, 6, fit * 1.02);
        target.set(0, 2.2, 0);
        break;
      case "flat":
        to.set(0, LIFT + graph.height / 2 - 0.4, Math.max(graph.width * 0.56, graph.height * 1.15 * aspect) / Math.tan(MathUtils.degToRad(camera.fov / 2)) / aspect);
        target.set(0, LIFT + graph.height / 2 - 0.4, 0);
    }
  }

  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, count]} castShadow receiveShadow frustumCulled={false} />
      <EffectComposer multisampling={0}>
        <N8AO aoRadius={0.6} intensity={2.2} distanceFalloff={0.8} halfRes />
        <DepthOfField ref={focus} bokehScale={4.2} resolutionScale={0.6} />
        <Bloom mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.3} intensity={0.7} />
        <ToneMapping mode={ToneMappingMode.AGX} />
        <SMAA />
        <Vignette offset={0.3} darkness={0.5} />
        <Noise premultiply opacity={0.12} />
      </EffectComposer>
    </>
  );
}
