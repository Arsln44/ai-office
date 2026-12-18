import { scene, studio } from "./studio";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { Vector3 } from "three";
import type { OrbitControls } from "three-stdlib";
import { bounds, constrain, pitch } from "./framing";
import { look } from "./look";
import { useOffice } from "./store";

export const lens = {
  zoom: (_factor: number) => {},
  focus: (_point: Vector3) => {},
};
export function CameraRig({
  control,
  locked,
}: {
  control: RefObject<OrbitControls | null>;
  locked: boolean;
}) {
  const { size, gl } = useThree();
  const theme = look((s) => s.theme.id);
  const layout = studio(scene),
    editing = studio((s) => !!s.draft);
  const team = useOffice((s) => s.team);
  const extent = (side: number) =>
    team.some((a) => a.id >= 10 + side)
      ? 26.5
      : team.some((a) => a.id >= 6 + side)
        ? 20.2
        : 13.3;
  const left = layout ? -(layout.edge + 0.65) * 1.55 : -extent(0),
    right = layout ? -left : extent(2);
  const b = bounds(size.width, size.height, left, right);
  const desired = useRef(constrain(b, 0, 0, 0)),
    actual = useRef(constrain(b, 0, 0, 0));
  useEffect(() => {
    const box = bounds(size.width, size.height, left, right);
    desired.current = actual.current = constrain(box, 0, 0, 0);
  }, [size.width, size.height, left, right, theme]);
  useEffect(() => {
    if (locked || editing) return;
    const el = gl.domElement;
    const box = bounds(size.width, size.height, left, right);
    const points = new Map<number, [number, number]>();
    function zoom(factor: number) {
      const d = desired.current;
      desired.current = constrain(box, d.x, d.y, d.zoom * factor);
    }
    Object.assign(lens, { zoom });
    const focus = (p: Vector3) => {
      desired.current = constrain(
        box,
        p.x - box.center,
        (p.y - 3.7) * Math.cos(pitch) - p.z * Math.sin(pitch),
        Math.max(desired.current.zoom, box.fit * 2.8),
      );
    };
    function down(e: PointerEvent) {
      points.set(e.pointerId, [e.clientX, e.clientY]);
    }
    function move(e: PointerEvent) {
      const old = points.get(e.pointerId);
      if (!old) return;
      points.set(e.pointerId, [e.clientX, e.clientY]);
      const second = [...points].find(([id]) => id !== e.pointerId)?.[1];
      if (second) {
        const dist = (x: number, y: number) =>
          Math.max(1, Math.hypot(second[0] - x, second[1] - y));
        zoom(dist(e.clientX, e.clientY) / dist(...old));
      } else {
        const d = desired.current;
        desired.current = constrain(
          box,
          d.x - (e.clientX - old[0]) / d.zoom,
          d.y + (e.clientY - old[1]) / d.zoom,
          d.zoom,
        );
      }
    }
    function up(e: PointerEvent) {
      points.delete(e.pointerId);
    }
    function wheel(e: WheelEvent) {
      e.preventDefault();
      zoom(Math.exp(-Math.max(-300, Math.min(300, e.deltaY)) * 0.0018));
    }
    Object.assign(lens, { focus });
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [locked, editing, gl, size.width, size.height, left, right]);
  useFrame(({ camera }, dt) => {
    const c = control.current;
    if (locked || !c || !("isOrthographicCamera" in camera)) return;
    const d = desired.current,
      a = actual.current,
      k = 1 - Math.exp(-10 * dt);
    const s = (actual.current = constrain(
      b,
      a.x + (d.x - a.x) * k,
      a.y + (d.y - a.y) * k,
      a.zoom + (d.zoom - a.zoom) * k,
    ));
    c.target.set(
      b.center + s.x,
      3.7 + s.y * Math.cos(pitch),
      -s.y * Math.sin(pitch),
    );
    camera.position.copy(c.target).add(new Vector3(0, 18.9, 16));
    camera.zoom = s.zoom;
    camera.updateProjectionMatrix();
    c.update();
  }, -0.25);
  return null;
}
