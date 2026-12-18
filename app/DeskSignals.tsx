import { studio, scene } from "./studio";
import { Html } from "@react-three/drei";
import { FileCheck2, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { desks, tile } from "./routes";
import { useProjects } from "./projects";
import { useSandbox } from "./sandbox";
import { useOffice } from "./store";

function Signal({ uid, id }: { uid: string; id: number }) {
  const l = studio(scene),
    d = l?.items.find((o) => o.slot === id);
  const [x, z] = d ? [d.x, d.z] : (desks[id] ?? [0, 0]);
  const revision = useProjects((s) =>
    s.current?.history.findLast((f) => f.uid === uid),
  );
  const running = useSandbox((s) => !!s.active[uid]);
  const [shown, show] = useState(false);
  useEffect(() => {
    if (!revision) return;
    const remaining = revision.time + 3200 - Date.now();
    if (remaining <= 0) return;
    const start = setTimeout(() => show(true), 0);
    const stop = setTimeout(() => show(false), remaining);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
    };
  }, [revision]);
  if (!running && !(shown && revision)) return null;
  return (
    <Html
      position={[
        x * tile + (running ? 0 : 1.32),
        running ? 1.86 : 2.3,
        z * tile + 1.63,
      ]}
      center
      style={{ pointerEvents: "none" }}
      zIndexRange={[3, 2]}
    >
      <span
        className="desk-event"
        role="status"
        aria-label={running ? "Running tests" : "Saved " + revision?.path}
      >
        {running ? (
          <LoaderCircle size={16} className="animate-spin" />
        ) : (
          <FileCheck2 size={17} />
        )}
      </span>
    </Html>
  );
}
export function DeskSignals() {
  const agents = useOffice((s) => s.team);
  return (
    <>
      {agents.map((a) => (
        <Signal key={a.uid} uid={a.uid} id={a.id} />
      ))}
    </>
  );
}
