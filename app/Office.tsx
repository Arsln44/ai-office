import { Group } from "three";
import { Monitors } from "./Monitors";
import { useVisualTheme } from "./studio";
import { Explorer, ExploreButton, TourControls, useExploring } from "./Explore";
import { EditButton } from "./Editor";
import { EditGrid } from "./Grid";
import { studio } from "./studio";
import { CameraRig, lens } from "./CameraRig";
import { TableCamera } from "./TableCamera";
import { room } from "./deliberate";
import { Display } from "./Preview";

import { Focus } from "./WallPlan";
import { view } from "./planViewState";
import { DeskSignals } from "./DeskSignals";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useRef, useSyncExternalStore } from "react";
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

  const exploring = useExploring();
  const walls = useRef<Group>(null!);
  const editing = studio((s) => !!s.draft);
  const theme = useVisualTheme();
  const open = view((s) => s.mode === "open");
  const busy = view((s) => s.mode !== "room");
  const inSession = room(
    (s) =>
      !!s.current && !s.current.collapsed && s.current.stage !== "Estimate",
  );
  const controls = useRef<any>(null);
  const zoom = (f: number) => {
    if (!busy && !inSession) lens.zoom(f);
  };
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
        <group
          onDoubleClick={(e) => {
            if (!exploring && !editing && !busy && !inSession)
              lens.focus(e.point);
          }}
        >
          <group ref={walls}>
            <Room />
          </group>
          {editing && <EditGrid />}
          <Display />
          <People walls={walls} exploring={exploring} />
          {!editing && <Monitors />}
          <DeskSignals />
        </group>
        <Explorer />
        <CameraRig control={controls} locked={busy || inSession || exploring} />
        <Focus control={controls} />
        <AdaptiveResolution />
        <TableCamera control={controls} />
        <OrbitControls
          enabled={false}
          target={[0, 2.85, 0]}
          ref={controls}
          enableRotate={false}
          mouseButtons={{ LEFT: 2, MIDDLE: 1, RIGHT: 2 }}
        />
      </Canvas>
      <TourControls />
      <nav>
        <EditButton icon />
        <ExploreButton />
        <button aria-label="Zoom out" onClick={() => zoom(0.8)}>
          <Minus />
        </button>
        <button aria-label="Zoom in" onClick={() => zoom(1.25)}>
          <Plus />
        </button>
        <button
          title="Ortala"
          aria-label="Reset"
          onClick={() => {
            zoom(0);
          }}
        >
          <Scan />
        </button>
      </nav>
    </>
  );
}
