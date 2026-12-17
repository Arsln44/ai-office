import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useRef } from "react";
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
function Fit() {
  const { get, size } = useThree();
  useEffect(() => {
    const camera = get().camera;
    camera.zoom = Math.min(size.width / 21.8, size.height / 18.4);
    camera.updateProjectionMatrix();
  }, [get, size]);
  return null;
}
export default function Office() {
  const controls = useRef<any>(null);
  function zoom(n: number) {
    const c = controls.current.object;
    c.zoom = n
      ? c.zoom * n
      : Math.min(
          controls.current.domElement.clientWidth / 21.8,
          controls.current.domElement.clientHeight / 18.4,
        );
    c.updateProjectionMatrix();
  }
  return (
    <>
      <Canvas
        orthographic
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 21, 16], zoom: 55 }}
      >
        <hemisphereLight args={["#fff0df", "#f0ac99", 1.26]} />
        <directionalLight
          position={[-6, 16, 8]}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-normalBias={0.035}
          shadow-bias={-0.0004}
          shadow-radius={4}
          intensity={1.57}
          color="#ffebdb"
        />
        {[-9, 9].map((x) => (
          <pointLight
            key={x}
            position={[x, 2.53, 3.32]}
            intensity={37}
            color="#ffc060"
            distance={7}
          />
        ))}
        <pointLight
          position={[0, 4, -5]}
          intensity={30}
          color="#ffcb77"
          distance={10}
        />
        <Room />
        <People />
        <Fit />
        <AdaptiveResolution />
        <OrbitControls
          target={[0, 2.1, 0]}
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
