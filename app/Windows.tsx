import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Points } from "three";
function Pane({ side, winter }: { side: number; winter: boolean }) {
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
    <group position={[side * 5.25, 3.87, -9.69]}>
      <mesh>
        <planeGeometry args={[3.22, 6.22]} />
        <meshBasicMaterial color="#202f49" />
      </mesh>
      {winter && (
        <points ref={flakes} position-z={0.04}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[pos, 3]} />
          </bufferGeometry>
          <pointsMaterial size={2.3} transparent opacity={0.76} />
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
