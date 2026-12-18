import { studio, scene, item } from "./studio";
import { tile } from "./routes";
import { useRef, useState, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import type { OrbitControls as Controls } from "three-stdlib";
import { Vector3 } from "three";
import { useRun } from "./engine";
import { strings } from "./strings";
import { view, approach } from "./planViewState";
export function Focus({ control }: { control: RefObject<Controls | null> }) {
  const origin = useRef<{
    target: Vector3;
    zoom: number;
    progress: number;
  } | null>(null);
  useFrame(({ camera }, dt) => {
    const controls = control.current;
    if (!controls) return;
    const mode = view.getState().mode;
    if (mode === "open" || (!origin.current && mode === "room")) return;
    if (!origin.current)
      origin.current = {
        target: controls.target.clone(),
        zoom: camera.zoom,
        progress: 0,
      };
    const s = origin.current;
    s.progress = Math.min(
      1,
      Math.max(
        0,
        s.progress + (mode === "zoom" ? 1 : -1) * Math.min(dt, 0.1) * 1.8,
      ),
    );
    const f = s.progress ** 2 * (3 - 2 * s.progress);
    const point = s.target
      .clone()
      .lerp(new Vector3((item("Board")?.x ?? 0) * tile, 4.55, -9.49), f);
    camera.position.add(point.clone().sub(controls.target));
    controls.target.copy(point);
    camera.zoom = s.zoom * (1 + f * 3.4);
    camera.updateProjectionMatrix();
    controls.update();
    if (s.progress === 1) view.setState({ mode: "open" });
    if (!s.progress) {
      origin.current = null;
    }
  });
  return null;
}
export function WallPlan() {
  const l = studio(scene);
  const x = (l?.items.find((i) => i.kind === "Board")?.x ?? 0) * tile;
  const [hover, set] = useState(false);
  const signature = useRun((s) => s.tasks.map((t) => t.status).join(""));
  const states = signature ? signature.split("").map(Number) : [0, 1, 2, 0, 1];
  const pins = states.slice(0, 18).map((status, i) => ({
    status,
    x: -1.64 + (i % 5) * 0.8 + 0.08 * Math.sin(i * 3),
    y: 0.68 - Math.floor(i / 5) * 0.46 - 0.26 * (i % 2),
  }));
  return (
    <group
      position={[x, 4.55, -9.6]}
      onPointerEnter={() => set(true)}
      onPointerLeave={() => set(false)}
      onClick={(e) => {
        e.stopPropagation();
        set(false);
        if (!studio.getState().draft) approach();
      }}
    >
      <mesh>
        <boxGeometry args={[4.18, 2.29, 0.12]} />
        <meshStandardMaterial
          color="#bd8861"
          emissive="#ffb34e"
          emissiveIntensity={hover ? 0.45 : 0}
        />
      </mesh>
      {pins.map(({ status, x, y }, i) => (
        <group key={i}>
          <mesh
            position={[x, y - 0.11, 0.11]}
            rotation={[0, 0, 0.12 * Math.cos(i * 3)]}
          >
            <boxGeometry args={[0.48, 0.36, 0.04]} />
            <meshBasicMaterial
              color={
                [
                  "#ffefbb",
                  "#f3b273",
                  "#c8d8ff",
                  "#a9d8b8",
                  "#f98478",
                  "#bdaeb3",
                ][status]
              }
            />
          </mesh>
          <mesh position={[x, y, 0.17]}>
            <sphereGeometry args={[0.055, 8, 6]} />
            <meshBasicMaterial color="#9e2926" />
          </mesh>
          {i > 0 && (
            <Line
              color="#992623"
              lineWidth={1.2}
              points={[
                [pins[i - 1].x, pins[i - 1].y, 0.16],
                [x, y, 0.16],
              ]}
            />
          )}
        </group>
      ))}
      {hover && (
        <Html
          center
          position={[0, 1.72, 0.2]}
          style={{ pointerEvents: "none" }}
        >
          <span className="speech">{strings.plan.view}</span>
        </Html>
      )}
    </group>
  );
}
