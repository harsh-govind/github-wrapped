"use client";

import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
} from "@react-three/drei";
import {
  Color,
  Fog,
  InstancedBufferAttribute,
  MathUtils,
  MeshPhysicalMaterial,
  type PerspectiveCamera,
  type Scene as World,
  type Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Goal, Graph, Scene, YearData } from "@/types";
import {
  BLADE,
  CELL,
  FOV,
  GREYS,
  LEVELS,
  LIFT,
  PITCH,
  STAGE_BACKGROUND,
  UPRIGHT_SQUEEZE,
  UPRIGHT_STRETCH,
} from "@/constants";

export function StageSet() {
  return (
    <>
      <color attach="background" args={[STAGE_BACKGROUND]} />
      <fog attach="fog" args={[STAGE_BACKGROUND, 18, 62]} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#030304"]} />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[0, 9, -5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[44, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#dfe9ff"
          position={[-20, 3, 4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[12, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          position={[20, 4, -4]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.7}
          position={[0, 4, 16]}
          rotation={[0, Math.PI, 0]}
          scale={[40, 2, 1]}
        />
      </Environment>
      <spotLight
        castShadow
        position={[-14, 15, 9]}
        angle={0.75}
        penumbra={1}
        intensity={900}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
      />
      <spotLight
        position={[16, 9, -12]}
        angle={0.8}
        penumbra={1}
        intensity={620}
        color="#cfe0ff"
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <MeshReflectorMaterial
          resolution={512}
          blur={[420, 120]}
          mixBlur={1}
          mixStrength={14}
          mirror={0.4}
          roughness={0.8}
          metalness={0.5}
          color="#0c0c0f"
          depthScale={0.5}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
        />
      </mesh>
    </>
  );
}

export function lineGeometry(count: number) {
  const blade = new RoundedBoxGeometry(BLADE, 1, 1.5, 2, 0.014);
  blade.translate(0, 0.5, 0);
  blade.setAttribute(
    "glow",
    new InstancedBufferAttribute(new Float32Array(count), 1),
  );
  return blade;
}

export function lineMaterial() {
  const plastic = new MeshPhysicalMaterial({
    roughness: 0.36,
    metalness: 0.15,
    clearcoat: 0.6,
    clearcoatRoughness: 0.25,
  });
  plastic.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float glow;\nvarying float vGlow;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGlow = glow;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;",
      );
  };
  return plastic;
}

const place = (i: number, count: number) => (i - (count - 1) / 2) * PITCH;

export function layOutGraph(
  count: number,
  offset: number,
  aspect: number,
): Graph {
  const upright = aspect < 0.9;
  const weeks = Math.ceil((count + offset) / 7);
  const columns = upright ? Math.ceil(weeks / 2) : weeks;
  return {
    columns,
    width: columns * CELL,
    height: (upright ? 15 : 7) * CELL,
    upright,
  };
}

export function findGoals(
  { levels, offset, counts, scenes }: YearData,
  graph: Graph,
): Goal[][] {
  const at = (i: number) => place(i, levels.length);
  const peak = Math.max(1, ...counts);
  const stretch = graph.upright ? UPRIGHT_STRETCH : 1;
  const squeeze = graph.upright ? UPRIGHT_SQUEEZE : 1;
  return scenes.map((scene): Goal[] =>
    levels.map((level, i) => {
      const lit = scene.lit.some(([from, to]) => i >= from && i <= to);
      const glows = lit && scene.lit.length > 0;
      const color = new Color(
        glows
          ? LEVELS[Math.max(level, scene.shape === "groups" ? 3 : 1)]
          : GREYS[level],
      );
      if (scene.shape === "grid") {
        const slot = i + offset;
        const week = Math.floor(slot / 7);
        const lower = week >= graph.columns;
        return {
          x: ((week % graph.columns) - (graph.columns - 1) / 2) * CELL,
          y: LIFT + (6 - (slot % 7) + (graph.upright && !lower ? 8 : 0)) * CELL,
          height: CELL * 0.82,
          width: (CELL * 0.82) / BLADE,
          depth: 0.1,
          color: new Color(LEVELS[level]),
          glow: [0.5, 0.9, 1.1, 1.4, 1.8][level],
        };
      }
      if (scene.shape === "groups" && scene.groups) {
        const size = scene.groups.length;
        const block = Math.min(
          size - 1,
          Math.floor((i / levels.length) * size),
        );
        return {
          x: (at(i) + (block - (size - 1) / 2) * (3.8 / size)) * squeeze,
          y: 0,
          height:
            0.05 +
            4.6 *
              stretch *
              (scene.groups[block] / Math.max(1, ...scene.groups)),
          width: 1.25 * squeeze,
          depth: 1,
          color: glows ? color : new Color(GREYS[2]),
          glow: glows ? 0.7 : 0,
        };
      }
      return {
        x: at(i),
        y: 0,
        height: counts[i]
          ? 0.16 + 4.8 * stretch * (counts[i] / peak) ** 0.62
          : 0.05,
        width: 1,
        depth: 1,
        color,
        glow: glows ? 0.12 + level * 0.2 : 0,
      };
    }),
  );
}

export function pose(
  scene: Scene,
  goals: Goal[],
  graph: Graph,
  aspect: number,
  age: number,
  to: Vector3,
  target: Vector3,
) {
  const count = goals.length;
  const at = (i: number) => place(i, count);
  const back = MathUtils.clamp(1.7 / aspect, 1, 1.9);
  const lift = graph.upright ? UPRIGHT_STRETCH : 1;
  const drift = Math.min(age, 8);
  const tangent = Math.tan(MathUtils.degToRad(FOV / 2));
  const fit = (count * PITCH * 0.58) / tangent / aspect;
  const [from, until] = scene.lit[0] ?? [0, count - 1];
  const middle = at((from + until) / 2);
  const height = goals[Math.round((from + until) / 2)].height;
  switch (scene.camera) {
    case "rise":
      to.set(-15 + drift * 1.1, 1.9 + drift * 0.08, 8);
      target.set(-7.5 + drift * 1.1, 2.3, 0);
      break;
    case "wide":
      to.set((-10 + drift * 0.9) * back, 4.8, 17 * back);
      target.set(-1 + drift * 0.2, 1.3 * lift, 0);
      break;
    case "high":
      to.set((9 - drift * 0.8) * back, 10.5 * back, 13.5 * back);
      target.set(1, 0.4 * lift, 0);
      break;
    case "track": {
      const reach = Math.max(1.2, at(until) - at(from));
      const along = MathUtils.lerp(
        at(from),
        at(until),
        MathUtils.clamp(drift / 4.5, 0, 1),
      );
      to.set(along - 4.2, 3.4, (8.2 + reach * 0.3) * Math.min(back, 1.5));
      target.set(along + 0.4, 2.5, 0);
      break;
    }
    case "macro":
      to.set(
        middle + 3.6 - drift * 0.3,
        height + 0.7,
        7.4 * Math.min(back, 1.5),
      );
      target.set(middle, height * 0.78, 0);
      break;
    case "near":
      to.set(middle - 4.4 + drift * 0.6, 3.8, 11.5 * Math.min(back, 1.6));
      target.set(middle, 2.7, 0);
      break;
    case "front":
      to.set(
        (-4 + drift * 0.7) * back,
        graph.upright ? 5 : 6,
        fit * (graph.upright ? UPRIGHT_SQUEEZE * 1.12 : 1.02),
      );
      target.set(0, 2.2 * lift - (graph.upright ? 1.2 : 0), 0);
      break;
    case "flat":
      to.set(
        0,
        LIFT + graph.height / 2 - 0.4,
        Math.max(graph.width * 0.56, graph.height * 1.15 * aspect) /
          tangent /
          aspect,
      );
      target.set(0, LIFT + graph.height / 2 - 0.4, 0);
  }
}

export function aim(
  camera: PerspectiveCamera,
  world: World,
  scene: Scene,
  eye: Vector3,
  look: Vector3,
  width: number,
  height: number,
) {
  camera.position.copy(eye);
  camera.lookAt(look);
  camera.setViewOffset(
    width,
    height,
    0,
    height * (scene.camera === "flat" ? 0.12 : 0.15),
    width,
    height,
  );
  if (world.fog instanceof Fog) {
    const reach = Math.max(18, eye.distanceTo(look) * 1.25);
    world.fog.near = reach;
    world.fog.far = reach + 44;
  }
}

export const focusRange = (scene: Scene) =>
  ({
    macro: 2.2,
    track: 5,
    near: 6,
    rise: 7,
    wide: 16,
    high: 16,
    front: 60,
    flat: 400,
  })[scene.camera];
