import { meetingTable } from "./studio";
import { tile } from "./routes";
import { useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, PerspectiveCamera as Lens } from "three";
import type { OrbitControls } from "three-stdlib";
import { current } from "./deliberate";

// Match the orthographic view at the start, then bring the eye down to the open chair.
export function TableCamera({
  control,
}: {
  control: RefObject<OrbitControls | null>;
}) {
  const lens = useRef(new Lens());
  const travel = useRef(0);
  const base = useRef(useThree((s) => s.camera));
  useFrame(({ camera, set, size }, dt) => {
    const c = control.current;
    if (!c) return;
    const session = current();
    const on =
      session &&
      !session.collapsed &&
      session.stage !== "Estimate" &&
      session.stage !== "Agenda";
    if (!on && !travel.current) return;
    const eye = lens.current;
    const original = base.current;
    travel.current = Math.min(
      1,
      Math.max(0, travel.current + (on ? 1 : -1) * Math.min(dt, 0.12) * 0.8),
    );
    const t = travel.current;
    if (!t) {
      set({ camera: original });
      return;
    }
    const f = t * t * (3 - 2 * t);
    const m = meetingTable(),
      a = ((m?.r ?? 0) * Math.PI) / 2;
    const aim = c.target
      .clone()
      .lerp(
        new Vector3(
          (m?.x ?? 0) * tile - 0.5 * Math.cos(a),
          1.72,
          (m?.z ?? 4) * tile + 0.5 * Math.sin(a),
        ),
        f,
      );
    const direction = original.position
      .clone()
      .sub(c.target)
      .normalize()
      .lerp(new Vector3(Math.cos(a), 0.26, -Math.sin(a)), f)
      .normalize();
    const distance = 1 / ((1 - f) / 340 + f / 5.65);
    eye.position.copy(aim).addScaledVector(direction, distance);
    eye.lookAt(aim);
    eye.aspect = size.width / size.height;
    const height =
      (size.height / original.zoom) * (1 - f) +
      Math.max(5.55, 7 / eye.aspect) * f;
    eye.fov = (2 * Math.atan(height / (2 * distance)) * 180) / Math.PI;
    eye.updateProjectionMatrix();
    if (camera !== eye) set({ camera: eye });
  }, -0.5);
  return null;
}
