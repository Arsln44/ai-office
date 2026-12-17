import { useSandbox } from "./sandbox";
import { useState } from "react";
import { useOffice } from "./store";
import { start, stop, columns, change, patch, useRun } from "./engine";
import { Play, Square, Pause } from "lucide-react";
export function Goal() {
  const [goal, write] = useState("");
  const { running, paused } = useRun();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(goal);
      }}
    >
      <input
        value={goal}
        onChange={(e) => write(e.target.value)}
        disabled={running}
        placeholder="Give your team a goal…"
      />
      {running ? (
        <>
          <button type="button" onClick={() => patch({ paused: !paused })}>
            {paused ? <Play /> : <Pause />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button type="button" onClick={stop}>
            <Square />
          </button>
        </>
      ) : (
        <button disabled={!goal.trim()}>
          <Play size={16} fill="white" /> Start
        </button>
      )}
    </form>
  );
}
export function Activity() {
  const logs = useRun((s) => s.logs);
  if (!logs.length) return null;
  return (
    <details open>
      <summary>Activity</summary>
      <article>{logs.join("\n")}</article>
    </details>
  );
}
export function Board() {
  const enabled = useSandbox((s) => s.enabled);
  const { tasks, report, parallel, logs, retries, budget, running } = useRun();
  const team = useOffice((s) => s.team);
  return (
    <>
      <details>
        <summary>Workflow settings</summary>
        <label>
          <input
            type="checkbox"
            disabled={running}
            checked={enabled}
            onChange={(e) => useSandbox.setState({ enabled: e.target.checked })}
          />{" "}
          Run JS / Python tests (experimental)
        </label>
        <p>Offline workers · 5s per file</p>Parallel agents
        <select
          value={parallel}
          onChange={(e) => patch({ parallel: +e.target.value })}
        >
          {team.map((_, i) => (
            <option key={i}>{i + 1}</option>
          ))}
        </select>
        Retries
        <input
          type="number"
          min="0"
          max="10"
          disabled={running}
          value={retries}
          onChange={(e) =>
            patch({
              retries: Math.max(0, Math.min(10, Math.floor(+e.target.value))),
            })
          }
        />
        USD budget (0 = off)
        <input
          type="number"
          min="0"
          step=".01"
          value={budget}
          onChange={(e) => patch({ budget: Math.max(0, +e.target.value) })}
        />
      </details>
      {logs.length > 0 && <Meter />}
      <Activity />
      {!running && !report && (
        <article className="hint">
          Your team is ready
          <p>Select a teammate to set up a model, or try the animation demo.</p>
        </article>
      )}
      {report && <article>{report}</article>}
      {tasks.length > 0 &&
        columns.map((c, i) => (
          <div key={c}>
            <h2>{c}</h2>
            {tasks
              .filter((t) => t.status === i)
              .map((t) => (
                <article key={t.id}>
                  {t.task}
                  <select
                    disabled={!!t.status}
                    value={t.agent}
                    onChange={(e) => change(t.id, { agent: +e.target.value })}
                  >
                    {team.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <Meter id={t.id} />
                  {t.output}
                </article>
              ))}
          </div>
        ))}
    </>
  );
}
function Meter({ id }: { id?: number }) {
  const u = useRun((s) => s.usage).filter(
    (v) => id === undefined || v.id === id,
  );
  return (
    <small>
      {u.reduce((n, v) => n + v.tokens, 0)} tokens ·{" "}
      {u.some((v) => v.unknown)
        ? "Cost unknown"
        : "≈ $" + u.reduce((n, v) => n + v.cost, 0).toFixed(6)}
    </small>
  );
}
