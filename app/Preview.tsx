import { TriangleAlert } from "lucide-react";
import { studio, scene } from "./studio";
import { tile } from "./routes";
import { table, offset } from "./layoutData";
import { room } from "./deliberate";
import { useRef, useEffect, useState } from "react";
import { Html } from "@react-three/drei";
import { preview, refresh } from "./previewEngine";
import { useProjects } from "./projects";
import "./preview.css";
export function Display() {
  const l = studio(scene),
    screen = l?.items.find((i) => i.kind === "Screen"),
    m = l?.items.find(table),
    pos = m ? offset(m, -4.65, 0) : null;
  const visible = preview((s) => !!s.html && !s.open);
  const session = room((s) => s.current);
  if (session && !["Estimate", "Agenda"].includes(session.stage))
    return (
      <group
        position={
          pos ? [pos[0] * tile, 4.24, pos[1] * tile] : [-7.2, 4.24, 6.2]
        }
        rotation-y={(Math.PI / 2) * (1 + (m?.r ?? 0))}
      >
        <mesh>
          <boxGeometry args={[5, 2.25, 0.14]} />
          <meshStandardMaterial color="#28383e" />
        </mesh>
        <Html
          transform
          distanceFactor={3.7}
          position={[0, 0, 0.1]}
          zIndexRange={[3, 1]}
        >
          <div className="agendaScreen">
            {session.question}
            <small>{session.options.join("    /    ")}</small>
          </div>
        </Html>
      </group>
    );
  return visible ? (
    <group position={screen ? [screen.x * tile, 4, -9.42] : [9, 2, 5.5]}>
      <mesh>
        <boxGeometry args={[4.55, 2.97, 0.17]} />
        <meshStandardMaterial color="#473d4c" />
      </mesh>
      <mesh position={[0, -1.36, 0]}>
        <boxGeometry args={[0.2, 1.45, 0.2]} />
        <meshStandardMaterial color="#493942" />
      </mesh>
      <Html center position={[0, 0, 0.15]} zIndexRange={[3, 1]}>
        <div className="little">
          <Frame />
          <button
            aria-label="Open live preview"
            onClick={() => preview.setState({ open: true })}
          />
        </div>
      </Html>
    </group>
  ) : null;
}
function Frame() {
  const { html, revision } = preview();
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    function collect(e: MessageEvent) {
      if (
        !ref.current ||
        e.source !== ref.current.contentWindow ||
        e.origin !== "null" ||
        e.data?.revision !== revision ||
        typeof e.data?.previewError !== "string"
      )
        return;
      const s = preview.getState();
      if (s.revision === revision && s.errors.length < 8)
        preview.setState({
          errors: [...s.errors, e.data.previewError.slice(0, 800)],
        });
    }
    window.addEventListener("message", collect);
    return () => window.removeEventListener("message", collect);
  }, [revision]);
  return (
    <iframe
      key={revision}
      title="Project preview"
      ref={ref}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      srcDoc={html}
    />
  );
}
export function Preview() {
  const current = useProjects((s) => s.current);
  const { html, open, errors, mobile } = preview();
  const [mode, choose] = useState<boolean | null>(null);
  useEffect(() => {
    refresh(useProjects.getState().current);
  }, [current?.history]);
  if (!html && !errors.length) return null;
  return (
    <>
      {!open ? (
        <button
          className="live-open"
          onClick={() => preview.setState({ open: true })}
        >
          Live preview{" "}
          {!!errors.length && <TriangleAlert aria-label="Warning" size={16} />}
        </button>
      ) : (
        <div className="theatre" role="dialog" aria-label="Live preview">
          <div className="bar">
            <strong>Live preview</strong>
            <button onClick={() => choose(false)}>Desktop</button>
            <button onClick={() => choose(true)}>Phone</button>
            <button onClick={() => preview.setState({ open: false })}>
              Close preview
            </button>
          </div>
          {html && (
            <div className={(mode ?? mobile) ? "phone" : "desktop"}>
              <Frame />
            </div>
          )}
          <div>
            {mobile
              ? "Mobile web prototype · native features simulated"
              : "Sandbox"}{" "}
            · {errors.length} console errors
          </div>
          {errors.length > 0 && <pre>{errors.join("\n")}</pre>}
        </div>
      )}
    </>
  );
}
