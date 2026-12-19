import { aim, limitPitch } from "./aim";
import { statusCard } from "./Activity";
import { displayAgent, inspect } from "./Output";
import { useEffect, useRef, type PointerEvent } from "react";
import { create } from "zustand";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, MathUtils, Vector3 } from "three";
import { Compass } from "lucide-react";
import {
  visitor as v,
  interactWith,
  clear,
  destinations,
  step,
  type Target,
} from "./tour";
import { studio, currentLayout } from "./studio";
import { room, revise } from "./deliberate";
import { chat } from "./checkpoints";
import { player } from "./replay";
import { preview } from "./previewEngine";
import { view } from "./planViewState";
import { set, useOffice } from "./store";
import { tile } from "./routes";
import "./explore.css";
const defaults = { fov: 75, sensitivity: 1, invert: false, bob: true };
const tour = create(() => ({
  active: false,
  mode: "intro" as "intro" | "playing" | "paused" | "panel",
  touch: false,
  drag: false,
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
function canWalk() {
  const { mode, active } = tour.getState();
  return active && (mode === "playing" || mode === "intro");
}
function focusScene(el: HTMLCanvasElement) {
  if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
}
function dragLook() {
  if (canWalk() && !document.pointerLockElement)
    patch({ mode: "playing", drag: true });
}
function unlock() {
  if (document.pointerLockElement) document.exitPointerLock();
}
function pause(panel = false) {
  if (!v.active) return;
  v.stick = [0, 0];
  patch({ mode: panel ? "panel" : "paused", near: undefined });
  unlock();
}
function resume() {
  const el = document.querySelector<HTMLCanvasElement>(
    "section canvas[data-engine]",
  );
  if (!el || !v.active) return;
  focusScene(el);
  patch({ mode: "playing" });
  if (tour.getState().touch) return;
  if (!el.requestPointerLock) return dragLook();
  try {
    // Older WebKit implementations only signal completion through events.
    const request = el.requestPointerLock();
    request?.catch(dragLook);
  } catch {
    dragLook();
  }
}
function leave() {
  unlock();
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
              const touch =
                matchMedia("(pointer: coarse)").matches ||
                navigator.maxTouchPoints > 0;
              inspect(-1);
              patch({
                active: true,
                touch,
                drag: false,
                mode: touch ? "playing" : "intro",
              });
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
    leave: () => (t.kind === "meeting" ? leave() : pause(true)),
    agent: (id) => {
      set({ selected: id });
      statusCard.setState({ id });
    },
    meeting: () => revise({ collapsed: false }),
    board: () => view.setState({ mode: "open" }),
    preview: () => preview.setState({ open: true }),
  });
}
export const exploring = () => v.active;
export const useExploring = () => tour((s) => s.active);
export function TourControls() {
  const { active, near, notice, mode, touch, drag } = tour();
  const panel = useOffice((s) => s.selected >= 0),
    output = displayAgent((s) => s.id >= 0),
    plan = view((s) => s.mode !== "room"),
    showing = preview((s) => s.open);
  const blocked = panel || output || plan || showing;
  useEffect(() => {
    if (!active) return;
    if (blocked && mode !== "panel") pause(true);
    else if (!blocked && mode === "panel")
      patch({ mode: touch ? "playing" : "paused" });
  }, [blocked, active, mode, touch]);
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
    const exitEditor = studio.subscribe((s) => {
      if (s.draft && v.active) leave();
    });
    const e = player.subscribe((s) => {
      if (v.active && s.active) leave();
    });
    return () => {
      a();
      b();

      e();
      exitEditor();
    };
  }, []);
  if (!active || blocked) return null;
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
      {mode !== "playing" ? (
        <div className="fpsPause">
          {mode === "intro" ? (
            <button onClick={resume}>
              Etrafa bakmak için tıkla · WASD ile yürü · Esc ile fareyi serbest
              bırak
            </button>
          ) : (
            <button onClick={resume}>Devam et</button>
          )}
          <button className="leave" onClick={leave}>
            Keşif modundan çık
          </button>
        </div>
      ) : (
        <>
          {touch && (
            <button className="leave" onClick={leave}>
              Çık
            </button>
          )}
          <span className="help">WASD · Shift · E · Esc</span>
          <span className="reticle" data-hit={!!near} />
        </>
      )}
      {drag && mode === "playing" && (
        <span className="dragHint" role="status">
          Fareyle bakmak için sürükle
        </span>
      )}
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
  const direction = useRef(new Vector3());
  const keys = useRef(new Set<string>());
  const { gl, get, set: change } = useThree();
  const lens = useRef(new PerspectiveCamera(75, 1, 0.035, 120));
  useEffect(() => {
    const base = get().camera;
    change({ camera: lens.current });
    const el = gl.domElement;
    const previousIndex = el.getAttribute("tabindex");
    focusScene(el);
    let looking = false,
      lastX = 0,
      lastY = 0;
    function key(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLElement &&
        e.target.matches("input,textarea,select")
      )
        return;
      if (e.code === "Escape" && canWalk()) {
        pause();
        return;
      }
      if (!canWalk()) return;
      if (e.code === "KeyE" && !e.repeat) interact();
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.current.add(e.code);
    }
    function up(e: KeyboardEvent) {
      keys.current.delete(e.code);
    }
    function start(e: globalThis.PointerEvent) {
      if (tour.getState().mode !== "playing") return;
      if (!tour.getState().touch && !tour.getState().drag) {
        if (e.button === 0 && document.pointerLockElement === el) {
          e.stopImmediatePropagation();
          interact();
        }
        return;
      }
      looking = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    }
    function rotate(e: MouseEvent) {
      if (
        tour.getState().mode !== "playing" ||
        (!looking && document.pointerLockElement !== el)
      )
        return;
      const { sensitivity, invert } = tour.getState().options;
      const dx = looking ? e.clientX - lastX : e.movementX,
        dy = looking ? e.clientY - lastY : e.movementY;
      lastX = e.clientX;
      lastY = e.clientY;
      v.yaw -= dx * 0.0025 * sensitivity;
      v.pitch = limitPitch(
        v.pitch - dy * 0.0025 * sensitivity * (invert ? -1 : 1),
      );
    }
    function lockChanged() {
      if (document.pointerLockElement === el) {
        if (!canWalk()) {
          unlock();
          return;
        }
        patch({ mode: "playing", drag: false });
      } else if (tour.getState().mode === "playing" && !tour.getState().drag) {
        keys.current.clear();
        pause();
      }
    }
    function lockError() {
      dragLook();
    }
    function end() {
      looking = false;
    }
    function blur() {
      keys.current.clear();
      if (document.pointerLockElement === el) pause();
      end();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("pointerlockchange", lockChanged);
    document.addEventListener("pointerlockerror", lockError);
    el.addEventListener("pointerdown", start, true);
    el.addEventListener("pointermove", rotate);
    el.addEventListener("lostpointercapture", end);
    return () => {
      if (previousIndex === null) el.removeAttribute("tabindex");
      else el.setAttribute("tabindex", previousIndex);
      change({ camera: base });
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("pointerlockchange", lockChanged);
      document.removeEventListener("pointerlockerror", lockError);
      el.removeEventListener("pointerdown", start, true);
      unlock();
      el.removeEventListener("pointermove", rotate);
      el.removeEventListener("lostpointercapture", end);
    };
  }, [gl, get, change]);
  useFrame(({ size }, dt) => {
    const playing = canWalk();
    if (!playing) keys.current.clear();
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
    if (!watch && playing)
      step(
        (c * dx + s * dz) * speed,
        (-s * dx + c * dz) * speed,
        layout,
        screen,
      );
    const x = v.x * tile,
      z = v.z * tile;
    const target = tour.getState().near;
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
    if (playing && !watch) {
      const next = aim(
        destinations(
          layout,
          useOffice.getState().team,
          !!room.getState().current,
          screen,
        ),
        eye.position,
        eye.getWorldDirection(direction.current),
      );
      if (
        next?.label !== target?.label ||
        next?.id !== target?.id ||
        (next?.kind === "window" && next.x !== target?.x)
      )
        patch({ near: next });
    }
  }, -0.1);
  return null;
}
