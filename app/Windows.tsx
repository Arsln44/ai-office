import { useEffect } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";
import { useVisualTheme } from "./studio";
import { studio, scene } from "./studio";
import { tile } from "./routes";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Points } from "three";
function Pane({
  side,
  winter,
  x,
}: {
  side: number;
  winter: boolean;
  x?: number;
}) {
  const theme = useVisualTheme();
  const flakes = useRef<Points>(null);
  const pos = useMemo(
    () =>
      Float32Array.from({ length: 111 }, (_, i) =>
        i % 3 === 0
          ? ((i * 0.713 + side * 0.9 + 1) % 3) - 1.5
          : i % 3 === 1
            ? ((i * 0.823) % 6.2) - 3.1
            : 0,
      ),
    [side],
  );
  useFrame((state, dt) => {
    if (theme.id === "space" || !flakes.current) return;
    const a = flakes.current.geometry.attributes.position;
    for (let i = 0; i < a.count; i++)
      a.setY(
        i,
        ((a.getY(i) +
          9.3 -
          Math.min(dt, 0.2) *
            (theme.id === "library" ? 2.8 : 0.16 + 0.04 * (i % 4))) %
          6.2) -
          3.1,
      );
    a.needsUpdate = true;
    flakes.current.position.x =
      0.055 * Math.sin(state.clock.elapsedTime * 0.45);
  });
  return (
    <group position={[x ?? side * 5.25, 3.87, -9.69]}>
      <mesh>
        <planeGeometry args={[3.22, 6.22]} />
        <meshBasicMaterial color={theme.sky} />
      </mesh>
      {theme.id === theme.object && <Outlook {...theme} side={side} />}
      {theme.id === "beach" && (
        <>
          <mesh position={[0, -1.25, 0.026]}>
            <planeGeometry args={[3.22, 3.7]} />
            <meshBasicMaterial color="#37b5bf" />
          </mesh>
          <mesh position={[0.6 * side, 1.56, 0.03]}>
            <circleGeometry args={[0.52, 24]} />
            <meshBasicMaterial color="#fffab9" />
          </mesh>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 7), 0.3 - i * 0.37, 0.04]}>
              <planeGeometry args={[0.83, 0.05]} />
              <meshBasicMaterial color="#bdfff9" />
            </mesh>
          ))}
        </>
      )}
      {theme.id === "space" && side === 1 && (
        <mesh position={[0, -0.68, 0.02]}>
          <circleGeometry args={[1.24, 28]} />
          <meshBasicMaterial color="#7286e2" />
        </mesh>
      )}
      {(winter || theme.id === "space" || theme.id === "library") && (
        <points ref={flakes} position-z={0.04}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[pos, 3]} />
          </bufferGeometry>
          <pointsMaterial
            sizeAttenuation={false}
            size={2.3}
            transparent
            opacity={0.76}
          />
        </points>
      )}
    </group>
  );
}
export function Windows({ winter }: { winter: boolean }) {
  const l = studio(scene);
  if (l)
    return (
      <>
        {l.items
          .filter((i) => i.kind === "Window")
          .map((i) => (
            <Pane
              key={i.id}
              side={Math.sign(i.x)}
              x={i.x * tile}
              winter={winter}
            />
          ))}
      </>
    );
  return (
    <>
      {[-1, 1].map((side) => (
        <Pane key={side} side={side} winter={winter} />
      ))}
    </>
  );
}
function Outlook({ id, sky, side }: { id: string; sky: string; side: number }) {
  const map = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 310;
    const m = new CanvasTexture(c);
    m.colorSpace = SRGBColorSpace;
    return m;
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  const last = useRef(-1);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (t - last.current < 0.12) return;
    last.current = t;
    const c = map.image.getContext("2d") as CanvasRenderingContext2D;
    c.fillStyle = sky;
    c.fillRect(0, 0, 160, 310);
    function dot(x: number, y: number, w: number, h: number, color: string) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, 0, 0, 7);
      c.fill();
    }
    if (id === "ocean") {
      c.fillStyle = "#678894";
      c.fillRect(0, 0, 160, 310);
      for (const y of [79, 231]) {
        dot(80, y, 75, 75, "#cedfe4");
        dot(80, y, 66, 66, sky);
        for (let i = 0; i < 9; i++) {
          const x = ((i * 27 + t * 15) % 96) + 32;
          dot(x, y + 34 - ((i * 17 + t * 10) % 68), 2, 2, "#89dded");
          const a = y + Math.sin(i * 9 + side) * 34;
          if (i < 4) {
            dot(x, a, 10, 5, "#ffb478");
            dot(x - 10, a, 3, 6, "#ff9968");
            dot(x + 5, a, 1, 1, "#183045");
          }
        }
      }
    } else if (id === "loft" || id === "cafe") {
      const night = id === "loft";
      for (let i = 0; i < 6; i++) {
        const h = 62 + ((i * 79 + side * 23) % 145);
        c.fillStyle = night ? "#15223d" : "#b97760";
        c.fillRect(i * 29, h, 27, 310);
        c.fillStyle = night ? "#ffcd85" : "#ffdcaa";
        for (let j = h + 6; j < 295; j += 15)
          c.fillRect(i * 29 + 5, j, Math.sin(j + t * 0.5) > 0 ? 12 : 5, 6);
      }
      if (!night) {
        c.fillStyle = "#9e9990";
        c.fillRect(0, 253, 160, 57);
        for (let i = 0; i < 3; i++) {
          const x = ((t * 22 + i * 74) % 210) - 25;
          dot(x, 214, 7, 8, "#404156");
          dot(x, 240, 11, 20, "#404156");
        }
      }
    } else {
      if (id === "cabin")
        for (let i = 0; i < 6; i++) {
          c.fillStyle = i % 2 ? "#274948" : "#406259";
          c.beginPath();
          c.moveTo(i * 32 - 47, 310);
          c.lineTo(i * 32, 42 + i * 29);
          c.lineTo(i * 32 + 47, 310);
          c.fill();
        }
      if (id === "garden")
        for (let i = 0; i < 26; i++)
          dot(
            (i * 61) % 160,
            310 - i * 4,
            30,
            25,
            i % 2 ? "#7fb96a" : "#488769",
          );
      for (let i = 0; i < 52; i++) {
        const rain = id === "cabin";
        dot(
          (i * 73 + Math.sin(i + t) * 9 + 10) % 160,
          (i * 47 + t * (rain ? 145 : 18)) % 310,
          rain ? 0.7 : id === "zen" ? 4 : 1.5,
          rain ? 7 : 2,
          rain ? "#bbcede" : id === "zen" ? "#e988af" : "#fffad4",
        );
      }
    }
    Object.assign(map,{needsUpdate:true});
  });
  return (
    <mesh position-z={id === "ocean" ? 0.21 : 0.02}>
      <planeGeometry args={[3.23, 6.23]} />
      <meshBasicMaterial map={map} />
    </mesh>
  );
}
