import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, Material } from "three";
import { limits, enclose } from "./shell";
import { Parts, Model } from "./Shapes";
import { useOffice } from "./store";
import { scene, studio, useVisualTheme } from "./studio";
import { visitor } from "./tour";
export function Enclosure() {
  const group = useRef<Group>(null),
    fade = useRef(0);
  const theme = useVisualTheme(),
    layout = studio(scene),
    team = useOffice((s) => s.team);
  const parts = useMemo(() => {
    const { left, right } = limits(
      layout?.edge,
      Math.max(...team.map((a) => a.id + 1)),
    );
    return enclose(new Parts(), theme, left, right, layout?.wall || theme.wall);
  }, [theme, layout, team]);
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const goal = visitor.active ? 1 : 0;
    if (fade.current === goal && g.visible === !!goal) return;
    const amount = Math.min(dt, 0.09) * 5;
    fade.current = goal
      ? Math.min(1, fade.current + amount)
      : Math.max(0, fade.current - amount);
    g.visible = fade.current > 0;
    g.traverse((child) => {
      if (child instanceof Mesh) {
        const mat: Material = child.material;
        const blend = fade.current < 1;
        if (mat.transparent !== blend) {
          mat.transparent = blend;
          mat.needsUpdate = true;
        }
        mat.opacity = fade.current;
        child.castShadow = false;
      }
    });
  });
  return (
    <group ref={group} visible={false}>
      <Model parts={parts} />
    </group>
  );
}
