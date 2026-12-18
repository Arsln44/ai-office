import { studio, scene } from "./studio";
import { tile } from "./routes";
import { look } from "./look";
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
  const theme = look((s) => s.theme);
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
