import { statusCard } from "./Activity";
import { inspect } from "./Output";
import { useEffect, useRef, type PointerEvent } from "react";
import { create } from "zustand";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, MathUtils } from "three";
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
import { set, useOffice } from "./store";
import { tile } from "./routes";
import "./explore.css";
const defaults = { fov: 75, sensitivity: 1, invert: false, bob: true };
const tour = create(() => ({
  active: false,
  options: defaults,
  near: undefined as Target | undefined,
  notice: "",
}));
const patch = tour.setState;
function save(changes: Partial<typeof defaults>) {
  const options = { ...tour.getState().options, ...changes };
  patch({ options });
  localStorage.setItem("office-fps", JSON.stringify(options));
}
export function TourSettings() {
  const { fov, sensitivity, invert, bob } = tour((s) => s.options);
  return (
    <details className="panel-card">
      <summary>Keşif · FPS</summary>
      <label>
        Görüş açısı · {fov}°
        <input
          type="range"
          min={55}
          max={100}
          value={fov}
          onChange={(e) => save({ fov: +e.target.value })}
        />
      </label>
      <label>
        Fare hassasiyeti · {sensitivity.toFixed(1)}
        <input
          type="range"
          min={0.2}
          max={3}
          step={0.1}
          value={sensitivity}
          onChange={(e) => save({ sensitivity: +e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={invert}
          onChange={() => save({ invert: !invert })}
        />
        Y eksenini ters çevir
      </label>
      <label>
        <input
          type="checkbox"
          checked={bob}
          onChange={() => save({ bob: !bob })}
        />
        Yürürken hafif kamera hareketi
      </label>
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
      statusCard.setState({ id });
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
    try {
      const value = JSON.parse(localStorage.getItem("office-fps") || "{}");
      patch({
        options: {
          fov: MathUtils.clamp(Number(value.fov) || 75, 55, 100),
          sensitivity: MathUtils.clamp(Number(value.sensitivity) || 1, 0.2, 3),
          invert: value.invert === true,
          bob: value.bob !== false,
        },
      });
    } catch {
      /* Keep defaults for malformed preferences. */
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
  const gait = useRef({ phase: 0, amount: 0 });
  const keys = useRef(new Set<string>());
  const { gl, get, set: change } = useThree();
  const lens = useRef(new PerspectiveCamera(75, 1, 0.035, 120));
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
      const { sensitivity, invert } = tour.getState().options;
      v.yaw -= e.movementX * 0.0025 * sensitivity;
      v.pitch = MathUtils.clamp(
        v.pitch - e.movementY * 0.0025 * sensitivity * (invert ? -1 : 1),
        (-85 * Math.PI) / 180,
        (85 * Math.PI) / 180,
      );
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
  useFrame(({ size }, dt) => {
    const has = (...codes: string[]) =>
      Number(codes.some((k) => keys.current.has(k)));
    const dx =
        has("KeyD", "ArrowRight") - has("KeyA", "ArrowLeft") + v.stick[0],
      dz = has("KeyS", "ArrowDown") - has("KeyW", "ArrowUp") + v.stick[1];
    const layout = currentLayout(),
      screen = !!preview.getState().html;
    const speed =
      ((has("ShiftLeft", "ShiftRight") || Math.hypot(...v.stick) > 0.94
        ? 2.4
        : 1.55) *
        Math.min(dt, 0.12)) /
      Math.max(1, Math.hypot(dx, dz));
    const s = Math.sin(v.yaw),
      c = Math.cos(v.yaw);
    const watch = performance.now() < v.watch;
    const beforeX = v.x,
      beforeZ = v.z;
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
    const { bob, fov } = tour.getState().options;
    const moved = Math.hypot(v.x - beforeX, v.z - beforeZ);
    const g = gait.current;
    g.phase += moved * 6;
    g.amount = MathUtils.damp(
      g.amount,
      bob && moved > 0.0001 ? 0.018 : 0,
      14,
      dt,
    );
    const eye = lens.current;
    eye.fov = fov;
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
      eye.position.set(x, 1.94 + Math.sin(g.phase) * g.amount, z);
      eye.rotation.set(v.pitch, v.yaw, 0, "YXZ");
    }
  }, -0.1);
  return null;
}
