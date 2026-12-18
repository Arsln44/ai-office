import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Plane, Vector3, Raycaster, Vector2 } from "three";
import { studio, select, place } from "./studio";
import { tile, same, type Cell } from "./routes";
import { footprint, analyze, wallItem } from "./layoutData";
import { useOffice } from "./store";
export function EditGrid() {
  const { camera, gl } = useThree();
  const { draft, selected } = studio(),
    team = useOffice((s) => s.team);
  useEffect(() => {
    if (!draft) return;
    const el = gl.domElement;
    let drag = "",
      start: Cell | undefined;
    function grid(e: MouseEvent): Cell {
      const r = el.getBoundingClientRect(),
        ray = new Raycaster(),
        hit = new Vector3();
      ray.setFromCamera(
        new Vector2(
          (2 * (e.clientX - r.left)) / r.width - 1,
          1 - (2 * (e.clientY - r.top)) / r.height,
        ),
        camera,
      );
      ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), hit);
      return [Math.round(hit.x / tile), Math.round(hit.z / tile)];
    }
    function down(e: PointerEvent) {
      e.stopImmediatePropagation();
      if (!draft) return;
      start = grid(e);
      const found = draft.items.find((i) =>
        footprint(i).some((c) =>
          wallItem(i.kind)
            ? c[0] === start![0] && start![1] <= -6
            : same(c, start!),
        ),
      );
      if (studio.getState().tool) return;
      drag = found?.id ?? "";
      select(drag);
      el.setPointerCapture(e.pointerId);
    }
    function up(e: PointerEvent) {
      const cell = grid(e);
      if (!start) return;
      if (studio.getState().tool) place(cell);
      else if (drag && !same(cell, start)) {
        const o = draft?.items.find((i) => i.id === drag);
        if (o)
          place([o.x + cell[0] - start[0], o.z + cell[1] - start[1]], drag);
      }
      drag = "";
      start = undefined;
    }
    function over(e: DragEvent) {
      e.preventDefault();
    }
    function drop(e: DragEvent) {
      e.preventDefault();
      const value = e.dataTransfer?.getData("text/plain");
      if (value) place(grid(e), value);
    }
    el.addEventListener("pointerdown", down, true);
    el.addEventListener("pointerup", up, true);
    el.addEventListener("dragover", over);
    el.addEventListener("drop", drop);
    return () => {
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("pointerup", up, true);
      el.removeEventListener("dragover", over);
      el.removeEventListener("drop", drop);
    };
  }, [camera, gl, draft]);
  if (!draft) return null;
  const issue = analyze(draft, team).error;
  const o = draft.items.find((i) => i.id === selected);
  return (
    <group>
      {Array.from({ length: draft.edge * 2 + 2 }, (_, i) => (
        <mesh key={"v" + i} position={[(i - draft.edge - 0.5) * tile, 0.09, 0]}>
          <boxGeometry args={[0.022, 0.01, 11 * tile]} />
          <meshBasicMaterial color="#fffbeb" />
        </mesh>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={"h" + i} position={[0, 0.09, (i - 5.5) * tile]}>
          <boxGeometry args={[(draft.edge * 2 + 1) * tile, 0.01, 0.022]} />
          <meshBasicMaterial color="#fffbeb" />
        </mesh>
      ))}
      {o &&
        footprint(o).map(([x, z]) => (
          <mesh
            key={x + "," + z}
            position={[x * tile, wallItem(o.kind) ? 4 : 0.18, z * tile]}
            rotation-x={wallItem(o.kind) ? 0 : -Math.PI / 2}
          >
            <planeGeometry
              args={[tile * 0.98, wallItem(o.kind) ? 3 : tile * 0.98]}
            />
            <meshBasicMaterial
              color={issue ? "#eb2538" : "#9980ff"}
              transparent
              opacity={0.67}
              depthTest={false}
            />
          </mesh>
        ))}
    </group>
  );
}
