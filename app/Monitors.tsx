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
function Monitor({ a }: { a: Agent }) {
  const desk = studio(scene)?.items.find((o) => o.slot === a.id),
    theme = useVisualTheme();
  const [x, z] = desk ? [desk.x, desk.z] : (desks[a.id] ?? [0, 0]);
  const mesh = useRef<Mesh>(null);
  const memory = useRef({ time: -1, key: "", point: new Vector3() });
  const map = useMemo(() => {
    const m = new CanvasTexture(document.createElement("canvas"));
    m.colorSpace = SRGBColorSpace;
    return m;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  useFrame(({ camera, clock, size }) => {
    const m = memory.current,
      now = clock.elapsedTime;
    if (!mesh.current || now - m.time < 0.32 || document.hidden) return;
    const pt = mesh.current.getWorldPosition(m.point).project(camera);
    if (!visible(pt.x, pt.y, pt.z, m.time, now)) return;
    m.time = now;
    const d = content(a),
      width =
        (visitor.active || camera.zoom > 55 ? 512 : 192) *
        (size.width < 650 ? 0.5 : 1);
    const key = [theme.id, width, d.kind, d.title, d.text.slice(-2400)].join(
      "|",
    );
    if (key === m.key) return;
    m.key = key;
    draw(map.image, d, width, theme.decor);
    Object.assign(map, { needsUpdate: true });
  });
  return (
    <group
      position={[x * tile, 0, z * tile]}
      rotation-y={((desk?.r ?? 0) * Math.PI) / 2}
    >
      <mesh
        ref={mesh}
        position={[0, 1.77, 1.7]}
        onClick={(e) => {
          e.stopPropagation();
          if (!visitor.active) inspect(a.id);
        }}
      >
        <planeGeometry args={[1.58, 0.84]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
    </group>
  );
}
export function Monitors() {
  const team = useOffice((s) => s.team);
  return team.map((a) => <Monitor key={a.uid} a={a} />);
}
