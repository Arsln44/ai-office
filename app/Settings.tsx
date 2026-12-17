import { Play, Square } from "lucide-react";
import { RunSettings } from "./Board";
import { Connections, type RequestUnlock } from "./Connections";
import { useRun } from "./engine";
import { History } from "./Extras";
import { demo, set, useOffice } from "./store";
import { strings } from "./strings";

export function Settings({
  requestUnlock,
  ready,
}: {
  requestUnlock: RequestUnlock;
  ready: boolean;
}) {
  const { winter, demo: playing } = useOffice();
  const running = useRun((s) => s.running);
  return (
    <>
      <Connections requestUnlock={requestUnlock} ready={ready} />
      <RunSettings />
      <details className="panel-card">
        <summary>{strings.office.title}</summary>
        <label>
          <input
            type="checkbox"
            checked={winter}
            onChange={(e) => {
              set({ winter: e.target.checked });
              localStorage.setItem("winter", String(e.target.checked));
            }}
          />{" "}
          {strings.office.winter}
        </label>
        <button disabled={running} onClick={demo}>
          {playing ? <Square size={16} /> : <Play size={16} />}
          {playing ? strings.office.stopDemo : strings.office.demo}
        </button>
      </details>
      <History />
    </>
  );
}
