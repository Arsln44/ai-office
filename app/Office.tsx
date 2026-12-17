import { TableCamera } from "./TableCamera";
import { room } from "./deliberate";
import { look } from "./look";
import { Display } from "./Preview";
import { useOffice } from "./store";
import { Focus } from "./WallPlan";
import { view } from "./planViewState";
import { DeskSignals } from "./DeskSignals";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import { Room } from "./Room";
import { People } from "./People";
function AdaptiveResolution() {
  const sample = useRef({ frames: 0, time: 0 });
  useFrame(({ viewport, setDpr }, dt) => {
    const s = sample.current;
    if (document.hidden) return;
    s.frames++;
    s.time += Math.min(0.2, dt);
    if (s.time < 3) return;
    const fps = s.frames / s.time;
    const dpr = viewport.dpr;
    if (fps < 43 && dpr > 0.72) setDpr(Math.max(0.72, dpr * 0.8));
    else if (fps > 58 && dpr < viewport.initialDpr)
      setDpr(Math.min(viewport.initialDpr, dpr + 0.1));
    s.frames = s.time = 0;
  });
  return null;
}
function span() {
  return Math.max(...useOffice.getState().team.map((a) => a.id)) > 9
    ? 54
    : useOffice.getState().team.some((a) => a.id >= 6)
      ? 41
      : 27.6;
}
function Fit() {
  const team = useOffice((s) => s.team);
  const { get, size } = useThree();
  useEffect(() => {
    const camera = get().camera;
    camera.zoom = Math.min(size.width / span(), size.height / 23.6);
    camera.updateProjectionMatrix();
  }, [get, size, team]);
  return null;
}
const phone = () => window.matchMedia("(max-width: 760px)");
function subscribe(resize: () => void) {
  const query = phone();
  query.addEventListener("change", resize);
  return () => query.removeEventListener("change", resize);
}
export default function Office() {
  const mobile = useSyncExternalStore(
    subscribe,
    () => phone().matches,
    () => false,
  );

  const theme = look((s) => s.theme);
  const open = view((s) => s.mode === "open");
  const busy = view((s) => s.mode !== "room");
  const inSession = room(
    (s) =>
      !!s.current && !s.current.collapsed && s.current.stage !== "Estimate",
  );
  const controls = useRef<any>(null);
  function zoom(n: number) {
    const c = controls.current.object;
    c.zoom = n
      ? c.zoom * n
      : Math.min(
          controls.current.domElement.clientWidth / span(),
          controls.current.domElement.clientHeight / 23.6,
        );
    c.updateProjectionMatrix();
  }
  return (
    <>
      <Canvas
        frameloop={open ? "never" : "always"}
        orthographic
        shadows={!mobile}
        dpr={mobile ? [0.72, 1] : [1, 1.5]}
        camera={{ position: [0, 21.75, 16], zoom: 55 }}
      >
        <hemisphereLight
          args={[
            theme.id === "winter" ? "#ffe4cb" : theme.light,
            theme.id === "space" ? "#6265a4" : "#e8bcc2",
            theme.id === "beach" ? 1.85 : 1.45,
          ]}
        />
        <directionalLight
          position={[-6, 16, 8]}
          castShadow={!mobile}
          shadow-mapSize={mobile ? [256, 256] : [1024, 1024]}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-normalBias={0.035}
          shadow-bias={-0.0004}
          shadow-radius={4}
          intensity={1.36}
          color={theme.light}
        />
        <Room />
        <Display />
        <People />
        <DeskSignals />
        <Fit />
        <Focus control={controls} />
        <AdaptiveResolution />
        <TableCamera control={controls} />
        <OrbitControls
          enabled={!busy && !inSession}
          target={[0, 2.85, 0]}
          ref={controls}
          enableRotate={false}
          mouseButtons={{ LEFT: 2, MIDDLE: 1, RIGHT: 2 }}
        />
      </Canvas>
      <nav>
        <button aria-label="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button aria-label="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button
          aria-label="Reset"
          onClick={() => {
            controls.current.reset();
            zoom(0);
          }}
        >
          <Scan />
        </button>
      </nav>
    </>
  );
}
