import { inspect } from "./Output";
import { useEffect, useRef, useMemo, type PointerEvent } from "react";
import { create } from "zustand";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Group, MathUtils } from "three";
import { Compass } from "lucide-react";
import {
  visitor as v,
  interactWith,
  clear,
  destinations,
  nearest,
  step,
  type Target,
} from "./tour";
import { studio, currentLayout } from "./studio";
import { room, revise } from "./deliberate";
import { chat } from "./checkpoints";
import { player } from "./replay";
import { preview } from "./previewEngine";
import { view, approach } from "./planViewState";
import { set, useOffice, team } from "./store";
import { tile } from "./routes";
import { Appearance } from "./Appearance";
import { doll } from "./People";
import { Model } from "./Shapes";
import type { Outfit } from "./look";
import "./explore.css";
const me = {
  ...team[0],
  id: 99,
  name: "Sen",
  role: "Visitor",
  color: "#657ea0",
  packageId: "",
};
const tour = create(() => ({
  active: false,
  first: false,
  outfit: {} as Outfit,
  near: undefined as Target | undefined,
  notice: "",
}));
const patch = tour.setState;
function preferences(first: boolean, outfit: Outfit) {
  patch({ first, outfit });
  localStorage.setItem("visitor-v1", JSON.stringify({ first, outfit }));
}
export function TourSettings() {
  const { first, outfit } = tour();
  return (
    <details className="panel-card">
      <summary>Explore · Sen</summary>
      <label>
        <input
          type="checkbox"
          checked={first}
          onChange={() => preferences(!first, outfit)}
        />
        First-person camera
      </label>
      <Appearance
        agent={{ ...me, outfit }}
        edit={(p) => preferences(first, p.outfit ?? {})}
      />
    </details>
  );
}
function leave() {
  v.active = false;
  v.stick = [0, 0];
  v.watch = 0;
  patch({ active: false, near: undefined, notice: "" });
}
export function ExploreButton() {
  const busy = player((s) => s.active);
  return (
    <button
      title="Keşif modu"
      aria-label="Explore office"
      disabled={busy}
      onClick={() => {
        if (studio.getState().draft || view.getState().mode !== "room") return;
        const layout = currentLayout();
        for (let z = 2; z >= -5; z--)
          for (const x of [2, -2, 0, 1, -1, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7])
            if (clear(x, z, layout, !!preview.getState().html)) {
              Object.assign(v, { x, z, yaw: 0, pitch: 0, active: true });
              if (room.getState().current) revise({ collapsed: true });
              if (chat.getState().card) chat.setState({ mini: true });
              set({ selected: -1 });
              patch({ active: true });
              return;
            }
      }}
    >
      <Compass size={18} />
    </button>
  );
}
function interact() {
  const t = tour.getState().near;
  if (!t) return;
  interactWith(t, {
    monitor: inspect,
    leave,
    agent: (id) => {
      set({ selected: id });
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLTextAreaElement>(
            ".sidebar textarea[data-visitor-message]",
          )
          ?.focus(),
      );
    },
    meeting: () => revise({ collapsed: false }),
    board: approach,
    preview: () => preview.setState({ open: true }),
  });
}
export const exploring = () => v.active;
export const useExploring = () => tour((s) => s.active);
export function TourControls() {
  const { active, near, notice } = tour();
  useEffect(() => {
    const stored = localStorage.getItem("visitor-v1");
    if (stored) {
      const { first, outfit } = JSON.parse(stored);
      patch({ first, outfit });
    }
    const a = room.subscribe((s, old) => {
      if (!v.active || !s.current) return;
      if (!old.current) {
        revise({ collapsed: true });
        patch({ notice: "Meeting started" });
      } else if (!s.current.collapsed) leave();
    });
    const b = chat.subscribe((s, old) => {
      if (!v.active || !s.card || s.card === old.card) return;
      chat.setState({ mini: true });
      if (s.card.kind !== "typing")
        patch({ notice: s.card.agent.name + " needs your reply" });
    });
    const c = view.subscribe((s) => {
      if (v.active && s.mode !== "room") leave();
    });
    const d = preview.subscribe((s) => {
      if (v.active && s.open) leave();
    });
    const exitEditor = studio.subscribe((s) => {
      if (s.draft && v.active) leave();
    });
    const e = player.subscribe((s) => {
      if (v.active && s.active) leave();
    });
    return () => {
      a();
      b();
      c();
      d();
      e();
      exitEditor();
    };
  }, []);
  if (!active) return null;
  function stick(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / 36,
      z = (e.clientY - r.top - r.height / 2) / 36;
    const n = Math.max(1, Math.hypot(x, z));
    v.stick = [x / n, z / n];
    e.currentTarget.style.setProperty("--x", v.stick[0] * 32 + "px");
    e.currentTarget.style.setProperty("--z", v.stick[1] * 32 + "px");
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    v.stick = [0, 0];
    e.currentTarget.removeAttribute("style");
  }
  return (
    <div className="tour">
      <button className="leave" onClick={leave}>
        Esc · Exit
      </button>
      <span className="help">
        Sen · WASD / arrow keys · Shift · Drag to look · E
      </span>
      {notice && (
        <button
          className="tourAlert"
          onClick={() => {
            leave();
            if (chat.getState().card) chat.setState({ mini: false });
            else revise({ collapsed: false });
          }}
        >
          {notice}
        </button>
      )}
      {near && (
        <button className="interact" onClick={interact}>
          E · {near.label}
        </button>
      )}
      <div
        className="stick"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stick(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) stick(e);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span />
      </div>
    </div>
  );
}
export function Explorer() {
  const active = useExploring();
  return active ? <Follow /> : null;
}
function Follow() {
  const { first, outfit } = tour();
  const rig = useRef<Group>(null),
    legs = useRef<Group>(null);
  const keys = useRef(new Set<string>());
  const { gl, get, set: change } = useThree();
  const lens = useRef(new PerspectiveCamera(60, 1, 0.06, 120));
  const parts = useMemo(() => {
    const p = doll(5, me.color, outfit);
    for (const x of [-1, 1]) {
      p.orb(x * 0.277, 1.935, 0.764, 0.12, 0.22, 0.12, "#32253b");
      p.orb(x * 0.49, 0.94, 0.26, 0.34, 0.42, 0.34, "#ffceac");
    }
    return p;
  }, [outfit]);
  useEffect(() => {
    const base = get().camera;
    change({ camera: lens.current });
    const el = gl.domElement;
    let looking = false;
    function key(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.matches("input,textarea,select")
      )
        return;
      if (e.code === "Escape") leave();
      if (e.code === "KeyE" && !e.repeat) interact();
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.current.add(e.code);
    }
    function up(e: KeyboardEvent) {
      keys.current.delete(e.code);
    }
    function start(e: globalThis.PointerEvent) {
      looking = true;
      el.setPointerCapture(e.pointerId);
    }
    function rotate(e: globalThis.PointerEvent) {
      if (!looking) return;
      v.yaw -= e.movementX * 0.005;
      v.pitch = MathUtils.clamp(v.pitch - e.movementY * 0.004, -0.6, 0.6);
    }
    function end() {
      looking = false;
    }
    function blur() {
      keys.current.clear();
      end();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", rotate);
    el.addEventListener("lostpointercapture", end);
    return () => {
      change({ camera: base });
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointermove", rotate);
      el.removeEventListener("lostpointercapture", end);
    };
  }, [gl, get, change]);
  useFrame(({ size, clock }, dt) => {
    const has = (...codes: string[]) =>
      Number(codes.some((k) => keys.current.has(k)));
    const dx =
        has("KeyD", "ArrowRight") - has("KeyA", "ArrowLeft") + v.stick[0],
      dz = has("KeyS", "ArrowDown") - has("KeyW", "ArrowUp") + v.stick[1];
    const layout = currentLayout(),
      screen = !!preview.getState().html;
    const speed =
      ((has("ShiftLeft", "ShiftRight") || Math.hypot(...v.stick) > 0.94
        ? 4
        : 2) *
        Math.min(dt, 0.12)) /
      Math.max(1, Math.hypot(dx, dz));
    const s = Math.sin(v.yaw),
      c = Math.cos(v.yaw);
    const watch = performance.now() < v.watch;
    if (!watch)
      step(
        (c * dx + s * dz) * speed,
        (-s * dx + c * dz) * speed,
        layout,
        screen,
      );
    const x = v.x * tile,
      z = v.z * tile;
    const target = nearest(
      destinations(
        layout,
        useOffice.getState().team,
        !!room.getState().current,
        screen,
      ),
      v.x,
      v.z,
      v.yaw,
    );
    if (target?.label !== tour.getState().near?.label) patch({ near: target });
    const hero = rig.current!;
    hero.visible = !first && !watch;
    hero.position.set(x, 0.06, z);
    hero.rotation.y = v.yaw + Math.PI;
    const stride = dx || dz ? Math.sin(clock.elapsedTime * 11) * 0.27 : 0;
    legs.current!.children.forEach(
      (leg, i) => (leg.position.z = i ? stride : -stride),
    );
    const eye = lens.current;
    eye.aspect = size.width / size.height;
    eye.updateProjectionMatrix();
    if (watch) {
      eye.position.set(
        target?.kind === "window" ? target.x * tile : x,
        3.9,
        -7.2,
      );
      eye.lookAt(eye.position.x, 3.9, -10);
    } else {
      const distance = first ? 0 : 5.6;
      eye.position.set(
        x + s * distance,
        first ? 1.86 : 4.45,
        Math.max(-9.25, z + c * distance),
      );
      eye.lookAt(x - s * 3, (first ? 1.86 : 1.2) + v.pitch * 5, z - c * 3);
    }
  }, -0.1);
  return (
    <group ref={rig} scale={0.83}>
      <Model parts={parts} />
      <group ref={legs}>
        {[-1, 1].map((x) => (
          <mesh
            key={x}
            position={[x * 0.21, 0.25, 0]}
            scale={[0.21, 0.25, 0.31]}
          >
            <sphereGeometry args={[1, 12, 8]} />
            <meshStandardMaterial color="#453f51" />
          </mesh>
        ))}
      </group>
    </group>
  );
}
