import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Points } from "three";
function panorama(winter: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 640;
  const g = canvas.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 600);
  sky.addColorStop(0, "#46598f");
  sky.addColorStop(0.5, "#df9fbb");
  sky.addColorStop(0.76, "#ffd294");
  sky.addColorStop(1, "#ffebe2");
  g.fillStyle = sky;
  g.fillRect(0, 0, 2048, 640);
  function dot(x: number, y: number, r: number, c: string) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 1; i < 160; i++)
    dot((i * 293) % 2048, (i * 173) % 275, 1 + (i % 2), "#fff7d8");
  g.shadowColor = "#ffe9a2";
  g.shadowBlur = 54;
  dot(1345, 88, 54, "#fff5ce");
  g.shadowBlur = 0;
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 35; i++) {
      const x = i * 72 - 20 * layer,
        y = 220 + layer * 115 + Math.sin(i * 17) * 90;
      g.fillStyle = layer ? "#706c98" : "#9084ac";
      g.fillRect(x, y, 68, 500);
      for (let j = 0; j < 20; j++)
        if ((j + i) % 3) {
          g.fillStyle = "#ffd584";
          g.fillRect(
            x + 8 + (j % 4) * 15,
            y + 16 + Math.floor(j / 4) * 24,
            7,
            11,
          );
        }
    }
  }
  g.fillStyle = winter ? "#dee6ff" : "#8ab5a0";
  g.fillRect(0, 510, 2048, 130);
  for (let i = 0; i < 22; i++) {
    const x = i * 101 + 10,
      h = 170 + 110 * Math.cos(i * 4);
    for (let j = 0; j < 4; j++) {
      const y = 550 - h - j * h * 0.19;
      for (const snow of winter ? [0, 1] : [0]) {
        const w = h * (0.37 - j * 0.055),
          base = y + 0.56 * h - snow * 0.084 * h;
        g.fillStyle = snow ? "#eef6ff" : "#305c68";
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + w * (1 - snow * 0.19), base);
        g.lineTo(x, base - 0.045 * h);
        g.lineTo(x - w * (1 - snow * 0.19), base);
        g.fill();
      }
    }
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}
function Snow() {
  const ref = useRef<Points>(null);
  const pos = useMemo(
    () =>
      new Float32Array(
        Array.from({ length: 480 }, (_, i) =>
          i % 3 === 0
            ? ((i * 7.63) % 19) - 9.5
            : i % 3 === 1
              ? (i * 0.619) % 6
              : 0,
        ),
      ),
    [],
  );
  useFrame(({ clock }, dt) => {
    const attr = ref.current!.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++)
      attr.setY(i, (attr.getY(i) + 6 - dt * (0.27 + 0.08 * (i % 6))) % 6);
    attr.needsUpdate = true;
    ref.current!.position.x = 0.2 * Math.sin(clock.elapsedTime);
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial size={2.7} sizeAttenuation={false} color="#ffffff" />
    </points>
  );
}
export function Windows({ winter }: { winter: boolean }) {
  const map = useMemo(() => panorama(winter), [winter]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[0, 3, -7.48]}>
      <mesh>
        <planeGeometry args={[20, 6]} />
        <meshBasicMaterial map={map} />
      </mesh>
      {winter && (
        <group position={[0, -3, 0.09]}>
          <Snow />
        </group>
      )}
    </group>
  );
}
