import { monitor, displayWidth } from "./displayGeometry";
import { Html } from "@react-three/drei";
import { create } from "zustand";
import { useExploring } from "./Explore";
import { Color, PointLight } from "three";
import { CanvasTexture, Mesh, SRGBColorSpace, Vector3 } from "three";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useEffect } from "react";
import { scene, studio, useVisualTheme } from "./studio";
import { desks, tile } from "./routes";
import { useOffice } from "./store";
import type { Agent } from "./client";
import { visible, screen } from "./screens";
import { visitor } from "./tour";
import { inspect, content } from "./Output";
function draw(
  canvas: HTMLCanvasElement,
  d: ReturnType<typeof screen>,
  width: number,
  accent: string,
) {
  canvas.width = width;
  canvas.height = (width * 9) / 16;
  const c = canvas.getContext("2d")!;
  c.scale(width / 512, width / 512);
  const paper = [
    "Document",
    "Wireframe",
    "Minutes",
    "Sources",
    "Plan",
  ].includes(d.kind);
  c.fillStyle = paper ? "#f3f4ee" : "#172b41";
  c.fillRect(0, 0, 512, 288);
  if (d.kind === "Idle") {
    c.fillStyle = accent;
    c.fillRect(0, 0, 512, 288);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? "#ffffff46" : "#15275259";
      c.beginPath();
      c.arc(i * 158, 278, 158 - i * 21, 0, 7);
      c.fill();
    }
    c.fillStyle = "#233449";
    c.font = "bold 25px sans-serif";
    c.fillText(d.title, 22, 46, 460);
    return;
  }
  c.fillStyle = d.kind === "Attention" ? "#995c52" : "#345775";
  c.fillRect(0, 0, 512, 48);
  c.fillStyle = "white";
  c.font = "bold 22px sans-serif";
  c.fillText(d.kind + "   " + d.title, 16, 32, 472);
  const small = width < 256;
  c.font = (small ? 32 : 18) + "px monospace";
  const lines = d.text
    .slice(-2400)
    .split("\n")
    .flatMap((line) => line.match(small ? /.{1,24}/g : /.{1,43}/g) ?? [""])
    .slice(small ? -5 : -9);
  lines.forEach((line, i) => {
    const y = 76 + i * (small ? 43 : 24);
    if (d.kind === "Wireframe") {
      c.fillStyle = "#cee0e9";
      c.fillRect(13, y - 18, Math.min(478, 100 + line.length * 10), 21);
    }
    c.fillStyle = paper
      ? /https?:/.test(line)
        ? "#147298"
        : "#24354b"
      : d.kind === "Terminal"
        ? /Failed|error/i.test(line)
          ? "#ff9e98"
          : "#8fe2ae"
        : /\b(import|return|const|def|class|function|let)\b/.test(line)
          ? "#d7b1ff"
          : /["']/.test(line)
            ? "#ffcf8f"
            : "#b0e8ee";
    c.fillText(line, 15, y, 480);
  });
}
export const hoverDesk = create(() => ({ id: -1 }));
let exitTimer: ReturnType<typeof setTimeout> | undefined;
export function hoverScreen(id: number) {
  clearTimeout(exitTimer);
  if (id < 0) exitTimer = setTimeout(() => hoverDesk.setState({ id: -1 }), 520);
  else hoverDesk.setState({ id });
}
function Monitor({ a }: { a: Agent }) {
  const desk = studio(scene)?.items.find((o) => o.slot === a.id),
    theme = useVisualTheme();
  const [x, z] = desk ? [desk.x, desk.z] : (desks[a.id] ?? [0, 0]);
  const selected = useOffice((s) => s.selected === a.id),
    hover = hoverDesk((s) => s.id === a.id);
  const exploring = useExploring();
  const bubble = !exploring && (selected || hover);
  const tint = useMemo(() => new Color(theme.decor), [theme.decor]),
    mesh = useRef<Mesh>(null),
    preview = useRef<HTMLCanvasElement>(null);
  const memory = useRef({
    time: -1,
    key: "",
    point: new Vector3(),
    normal: new Vector3(),
    toEye: new Vector3(),
  });
  const map = useMemo(() => {
    const m = new CanvasTexture(document.createElement("canvas"));
    m.colorSpace = SRGBColorSpace;
    m.anisotropy = 4;
    return m;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(({ camera, clock, size }) => {
    const m = memory.current,
      now = clock.elapsedTime;
    if (!mesh.current || now - m.time < 0.32 || document.hidden) return;
    m.time = now;
    const pt = mesh.current.getWorldPosition(m.point);
    const distance = pt.distanceTo(camera.position);
    const facing =
      mesh.current
        .getWorldDirection(m.normal)
        .dot(m.toEye.subVectors(camera.position, pt)) > 0;
    pt.project(camera);
    if (!visible(pt.x, pt.y, pt.z, 0, 1)) return;
    if (!facing && !bubble) return;
    const d = content(a),
      width = displayWidth(distance, size.width < 650, bubble);
    const key = [theme.id, width, d.kind, d.title, d.text.slice(-2400)].join(
      "|",
    );
    if (key !== m.key) {
      m.key = key;
      tint.set(
        d.kind === "Idle"
          ? theme.decor
          : d.kind === "Terminal"
            ? "#9ddcc6"
            : d.kind === "Code"
              ? "#a7cbff"
              : "#deedff",
      );
      if (map.image.width !== width) map.dispose();
      draw(map.image, d, width, theme.decor);
      Object.assign(map, { needsUpdate: true });
    }
    const c = preview.current;
    if (c && c.dataset.frame !== String(map.version)) {
      c.getContext("2d")?.drawImage(map.image, 0, 0, c.width, c.height);
      c.dataset.frame = String(map.version);
    }
  });
  return (
    <group
      position={[x * tile, 0, z * tile]}
      rotation-y={((desk?.r ?? 0) * Math.PI) / 2}
    >
      <object3D position={[0, 1.68, 1.19]} userData={{ tint }} />
      <mesh
        ref={mesh}
        position={[0, monitor.height, monitor.front]}
        rotation-y={monitor.turn}
        onClick={(e) => {
          e.stopPropagation();
          if (!visitor.active) inspect(a.id);
        }}
      >
        <planeGeometry args={[1.56, 0.818]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      {bubble && (
        <Html center position={[0, 3.15, 1.75]} zIndexRange={[6, 5]}>
          <button
            className="screenPeek"
            aria-label={"View screen · " + a.name}
            onPointerEnter={() => hoverScreen(a.id)}
            onPointerLeave={() => hoverScreen(-1)}
            onClick={() => inspect(a.id)}
          >
            <canvas ref={preview} width={512} height={288} />
            <span>
              {a.name} · {a.role}
            </span>
          </button>
        </Html>
      )}
    </group>
  );
}
export function Monitors() {
  const team = useOffice((s) => s.team);
  const desksGroup = useRef<import("three").Group>(null);
  const lights = useRef<(PointLight | null)[]>([]);
  const state = useMemo(() => ({ last: -1, point: new Vector3() }), []);
  // Reuse three lights near the viewer, even with fourteen workstations.
  useFrame(({ camera, clock }) => {
    if (!desksGroup.current || clock.elapsedTime - state.last < 0.32) return;
    Object.assign(state, { last: clock.elapsedTime });
    const sources = desksGroup.current.children.flatMap((d) =>
      d.children.filter((c) => c.userData.tint),
    );
    sources.sort(
      (a, b) =>
        a.getWorldPosition(state.point).distanceToSquared(camera.position) -
        b.getWorldPosition(state.point).distanceToSquared(camera.position),
    );
    lights.current.forEach((l, i) => {
      if (!l) return;
      const src = sources[i];
      l.intensity = src ? 0.23 : 0;
      if (src) {
        src.getWorldPosition(l.position);
        l.color.copy(src.userData.tint);
      }
    });
  });
  return (
    <>
      <group ref={desksGroup}>
        {team.map((a) => (
          <Monitor key={a.uid} a={a} />
        ))}
      </group>
      {[0, 1, 2].map((i) => (
        <pointLight
          key={i}
          ref={(l) => {
            lights.current[i] = l;
          }}
          intensity={0}
          distance={1.95}
        />
      ))}
    </>
  );
}
