import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Points } from "three";

function skyline(side: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 960;
  const g = canvas.getContext("2d")!;
  let seed = 38 + side;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sky = g.createLinearGradient(0, 0, 0, 920);
  sky.addColorStop(0, "#192a52");
  sky.addColorStop(0.36, "#5468a6");
  sky.addColorStop(0.59, "#a197c5");
  sky.addColorStop(1, "#495d8b");
  g.fillStyle = sky;
  g.fillRect(0, 0, 480, 960);
  for (let layer = 0; layer < 3; layer++) {
    for (let x = -32; x < 480;) {
      const w = 32 + layer * 26 + rand() * 25;
      const y = 448 + layer * 97 + rand() * 130 - (rand() < 0.32 ? 270 : 0);
      g.fillStyle = ["#717daa", "#485d8b", "#26395f"][layer];
      g.fillRect(x, y, w, 960 - y);
      g.fillRect(x + w * 0.22, y - 14, w * 0.56, 15);
      if (rand() > 0.5) {
        g.fillRect(x + w * 0.5, y - 67, 3, 68);
        g.fillStyle = "#ffadb8";
        g.fillRect(x + w * 0.5, y - 69, 4, 5);
      }
      g.fillStyle = "#13224c66";
      g.fillRect(x, y, w * 0.26, 960 - y);
      for (let j = y + 9; j < 960; j += 12)
        for (let k = x + 5; k < x + w - 5; k += 10) {
          g.fillStyle =
            rand() > 0.67
              ? rand() > 0.6
                ? "#ffe5b9"
                : "#c2dafa"
              : "#9cb9db33";
          g.fillRect(k, j, 5, 5);
        }
      x += w + rand() * 10;
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
function Pane({ side, winter }: { side: number; winter: boolean }) {
  const texture = useMemo(() => skyline(side), [side]);
  useEffect(() => () => texture.dispose(), [texture]);
  const flakes = useRef<Points>(null);
  const pos = useMemo(
    () =>
      Float32Array.from({ length: 54 }, (_, i) =>
        i % 3 === 0
          ? ((i * 0.713) % 3) - 1.5
          : i % 3 === 1
            ? ((i * 0.823) % 6.2) - 3.1
            : 0,
      ),
    [],
  );
  useFrame((state, dt) => {
    if (!flakes.current) return;
    const a = flakes.current.geometry.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setY(
        i,
        ((a.getY(i) + 9.3 - Math.min(dt, 0.2) * (0.16 + 0.04 * (i % 4))) %
          6.2) -
          3.1,
      );
    a.needsUpdate = true;
    flakes.current.position.x =
      0.055 * Math.sin(state.clock.elapsedTime * 0.45);
  });
  return (
    <group position={[side * 4.55, 3.87, -7.19]}>
      <mesh>
        <planeGeometry args={[3.22, 6.22]} />
        <meshBasicMaterial map={texture} />
      </mesh>
      {winter && (
        <points ref={flakes} position-z={0.04}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[pos, 3]} />
          </bufferGeometry>
          <pointsMaterial size={1.8} transparent opacity={0.76} />
        </points>
      )}
    </group>
  );
}
export function Windows({ winter }: { winter: boolean }) {
  return (
    <>
      {[-1, 1].map((side) => (
        <Pane key={side} side={side} winter={winter} />
      ))}
    </>
  );
}
