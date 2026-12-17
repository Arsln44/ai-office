import { useRun } from "./engine";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { RoundedBox, OrbitControls, Html } from "@react-three/drei";
import { useRef, useEffect } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import { useOffice, set, team } from "./store";
const wood = "#eead77",
  white = "#fff9ee",
  ink = "#38304b";
function piece(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  round = false,
) {
  return (
    <group position={[x, y, z]} scale={[w, h, d]}>
      {round ? (
        <mesh castShadow>
          <sphereGeometry args={[0.5, 20, 14]} />
          <meshStandardMaterial color={c} />
        </mesh>
      ) : (
        <RoundedBox radius={0.13} smoothness={2} castShadow receiveShadow>
          <meshStandardMaterial color={c} />
        </RoundedBox>
      )}
    </group>
  );
}
const ball = (...args: Parameters<typeof piece>) =>
  piece(
    ...(args.slice(0, 7) as [
      number,
      number,
      number,
      number,
      number,
      number,
      string,
    ]),
    true,
  );
const spots = [
  [-3, -2],
  [0, -2],
  [3, -2],
  [-2, 1.6],
  [1.2, 1.6],
  [4, 1.6],
  [-4, 0],
  [0, 0],
];
function Agent({ a }: { a: (typeof team)[number] }) {
  const c = a.color,
    body = useRef<any>(null),
    hands = useRef<any[]>([]),
    eyes = useRef<any[]>([]);
  const state = useOffice((s) => s.states[a.id] || "Idle");
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
  }, [state]);
  useFrame(() => {
    const t = performance.now() / 1000 - start.current / 1000,
      obj = body.current;
    const walk = state.startsWith("Walking"),
      phase = Math.sin(t * 18);
    obj.position.set(
      0,
      state === "Success"
        ? Math.abs(Math.sin(7 * t)) * 0.46
        : 0.04 * Math.sin(t * 3),
      0,
    );
    obj.rotation.z = 0.025 * Math.sin(t * 3);
    if (walk) {
      const [x, z] = spots[a.id],
        [u, v] = spots[Number(state.split(":")[1])];
      const f = Math.min(1, Math.max(0, 1 - Math.abs(t / 1.5 - 1)));
      obj.position.set(
        (u - x) * Math.min(1, f * 1.3),
        Math.abs(phase) * 0.12,
        (v - z) * Math.max(0, (f - 0.35) / 0.65) - Math.min(0.85, f * 5),
      );
      obj.rotation.z = 0.12 * phase;
    }
    for (const i of [0, 1]) {
      hands.current[i].position.y =
        state === "Typing"
          ? phase * 0.1 * (i ? 1 : -1)
          : state === "Success"
            ? 0.47
            : 0;
      eyes.current[i].scale.y = t % 4 > 3.85 ? 0.1 : 1;
    }
  });

  return (
    <group
      ref={body}
      onClick={(e) => {
        e.stopPropagation();
        set({ selected: a.id });
      }}
    >
      {!["Idle", "Typing"].includes(state) && (
        <Html center position={[0, 2.47, 0]} style={{ pointerEvents: "none" }}>
          <small style={{ background: "white", whiteSpace: "nowrap" }}>
            {state === "Thinking"
              ? "• • •"
              : state === "Success"
                ? "✨"
                : state.startsWith("Walking")
                  ? "✉"
                  : state}
          </small>
        </Html>
      )}
      {ball(0, 0.72, 0, 0.83, 0.95, 0.68, c)}
      {ball(0, 1.43, 0, 1.29, 1.2, 1.12, c)}
      {ball(0, 1.38, 0.27, 1.12, 0.97, 0.81, "#ffdbb3")}
      {[-1, 1].map((s) => (
        <group key={s}>
          {ball(0.43 * s, 1.9, 0, 0.35, 0.4, 0.32, c)}
          <group
            ref={(o) => {
              eyes.current[(s + 1) / 2] = o;
            }}
            position-y={1.44}
          >
            {ball(0.205 * s, 0, 0.652, 0.085, 0.15, 0.065, ink)}
          </group>
          {ball(0.32 * s, 1.32, 0.59, 0.15, 0.075, 0.06, "#ff9082")}
          <group
            ref={(o) => {
              hands.current[(s + 1) / 2] = o;
            }}
          >
            {ball(0.34 * s, 0.88, 0.39, 0.26, 0.26, 0.43, "#ffdbb3")}
          </group>
        </group>
      ))}
      {ball(0, 1.31, 0.675, 0.11, 0.055, 0.032, ink)}
    </group>
  );
}
function Desk({ a }: { a: (typeof team)[number] }) {
  const [x, z] = spots[a.id];
  return (
    <group position={[x, 0, z]}>
      {piece(0, 0.49, 0, 1, 0.9, 0.8, a.color)}
      <Agent a={a} />
      {piece(0, 0.77, 1, 2.26, 0.16, 1.07, wood)}
      {[-0.93, 0.93].map((s) => (
        <group key={s}>{piece(s, 0.38, 1, 0.16, 0.76, 0.83, white)}</group>
      ))}
      {piece(0, 0.88, 0.75, 0.8, 0.06, 0.26, white)}
      {piece(0, 1, 1.26, 0.18, 0.34, 0.18, ink)}
      {piece(0, 1.26, 1.26, 1.02, 0.65, 0.13, ink)}
      {piece(0, 1.26, 1.34, 0.93, 0.56, 0.05, "#696085")}
      {ball(0, 1.26, 1.37, 0.12, 0.12, 0.03, white)}
      {piece(0.81, 0.99, 1, 0.22, 0.29, 0.22, a.color)}
    </group>
  );
}
function Plant({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0, z]}>
      {piece(0, 0.34, 0, 0.75, 0.68, 0.75, white)}
      {Array.from({ length: 7 }, (_, i) => (
        <group key={i} rotation={[0, i * 2, 0]}>
          <group rotation={[0, 0, i * 0.16]}>
            {ball(0, 1, 0, 0.42, 1.6, 0.45, i % 2 ? "#47af89" : "#90d27c")}
          </group>
        </group>
      ))}
    </group>
  );
}
function Room() {
  const tasks = useRun((s) => s.tasks);
  const agents = useOffice((s) => s.team);
  return (
    <>
      {piece(0, -0.3, 0, 11, 0.56, 9, wood)}
      {piece(0, -0.06, 0, 10.95, 0.12, 8.96, "#ffe2b9")}
      {piece(-5.36, 1.55, 0, 0.3, 3.25, 9, "#a6ded8")}
      {piece(0, 1.55, -4.34, 11, 3.25, 0.3, "#ffe5cb")}
      {[-2, 1.8].map((z) => (
        <group key={z}>
          {piece(-5.17, 1.99, z, 0.15, 2, 2.95, white)}
          {piece(-5.06, 2, z, 0.1, 1.77, 2.7, "#9bddff")}
          {piece(-5, 2, z, 0.11, 1.8, 0.1, white)}
          {piece(-5, 2, z, 0.11, 0.1, 2.7, white)}
          {piece(-5, 1, z, 0.45, 0.14, 3, wood)}
        </group>
      ))}
      {piece(0, 1.98, -4.13, 5, 2.15, 0.2, wood)}
      {piece(0, 1.98, -4, 4.8, 1.95, 0.1, white)}
      {tasks.length
        ? tasks.map((t, i) => (
            <group key={i}>
              {piece(
                t.status * 1.1 - 1.65,
                2.65 -
                  (tasks.slice(0, i).filter((x) => x.status === t.status)
                    .length %
                    5) *
                    0.34,
                -3.9,
                0.82,
                0.27,
                0.1,
                ["#ffd488", "#80bcff", "#ae93ff", "#65cc99"][t.status],
              )}
            </group>
          ))
        : team.map((a, i) => (
            <group key={i}>
              {piece(i * 0.85 - 1.7, 2.38, -3.9, 0.6, 0.46, 0.1, a.color)}
            </group>
          ))}
      <Plant x={-4.5} z={-3.55} />
      <Plant x={4.5} z={-3.5} />
      <Plant x={4.55} z={3.5} />
      {piece(-4, 0.04, 2.6, 2.5, 0.06, 3, "#f6a998")}
      {ball(-4, 0.77, 2.5, 2, 0.24, 2, wood)}
      {piece(-4, 0.4, 2.5, 0.5, 0.8, 0.5, white)}
      {[1.26, 3.8].map((z) => (
        <group key={z}>{piece(-4, 0.3, z, 0.82, 0.6, 0.72, "#b29ce9")}</group>
      ))}
      {agents.map((a) => (
        <Desk key={a.id} a={a} />
      ))}
    </>
  );
}
function Fit() {
  const { get, size } = useThree();
  useEffect(() => {
    const camera = get().camera;
    camera.zoom = Math.min(size.width / 15, size.height / 11.5);
    camera.updateProjectionMatrix();
  }, [get, size]);
  return null;
}
export default function Office() {
  const controls = useRef<any>(null);
  function zoom(n: number) {
    const c = controls.current.object;
    c.zoom = n
      ? c.zoom * n
      : Math.min(
          controls.current.domElement.clientWidth / 15,
          controls.current.domElement.clientHeight / 11.5,
        );
    c.updateProjectionMatrix();
  }
  return (
    <>
      <Canvas
        orthographic
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [7, 11, 16], zoom: 55 }}
      >
        <ambientLight intensity={1.65} />
        <directionalLight
          position={[5, 10, 4]}
          intensity={2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0003}
        />
        <Room />
        <Fit />
        <OrbitControls
          target={[0, 1, 0]}
          ref={controls}
          enableRotate={false}
          mouseButtons={{ LEFT: 2, MIDDLE: 1, RIGHT: 2 }}
        />
      </Canvas>
      <nav>
        <button aria-label="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button aria-label="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button
          aria-label="Reset"
          onClick={() => {
            controls.current.reset();
            zoom(0);
          }}
        >
          <Scan />
        </button>
      </nav>
    </>
  );
}
