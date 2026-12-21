import { DiagnosticButton } from "./DiagnosticButton";
import { MeetingControls } from "./CouncilPanel";
import { approach } from "./planViewState";
import { Preferences, Notice } from "./Dialogue";
import {
  ChartNoAxesColumn,
  Check,
  Circle,
  Pause,
  Play,
  Square,
} from "lucide-react";
import type { Ref } from "react";
import { change, retry, patch, stop, useRun } from "./engine";
import { useSandbox } from "./sandbox";
import { useOffice } from "./store";
import { strings } from "./strings";

const copy = strings.run;

export function Goal({
  goal,
  write,
  submit,
  connect,
  ready,
  connected,
  input,
}: {
  goal: string;
  write: (goal: string) => void;
  submit: () => void;
  connect: () => void;
  ready: boolean;
  connected: boolean;
  input: Ref<HTMLInputElement>;
}) {
  const { running, paused } = useRun();
  return (
    <form
      className="goal-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready && connected && !running && goal.trim()) submit();
      }}
    >
      <input
        ref={input}
        value={goal}
        onChange={(e) => write(e.target.value)}
        aria-label={copy.goalLabel}
        disabled={running || !ready || !connected}
        placeholder={
          !connected && ready ? strings.common.connectFirst : copy.goal
        }
      />
      {running ? (
        <>
          <button type="button" onClick={() => patch({ paused: !paused })}>
            {paused ? <Play /> : <Pause />}
            {paused ? copy.resume : copy.pause}
          </button>
          <button type="button" aria-label={copy.stop} onClick={stop}>
            <Square />
          </button>
        </>
      ) : connected ? (
        <button disabled={!ready || !goal.trim()}>
          <Play size={16} fill="white" /> {copy.start}
        </button>
      ) : (
        <button type="button" disabled={!ready} onClick={connect}>
          {strings.common.connectFirst}
        </button>
      )}
    </form>
  );
}

export function RunSettings() {
  const enabled = useSandbox((s) => s.enabled);
  const { parallel, retries, budget, running } = useRun();
  const teamSize = useOffice((s) => s.team.length);
  return (
    <details className="panel-card">
      <summary>{copy.settings}</summary>
      <Preferences />
      <label>
        {copy.quality}
        <select
          disabled={running}
          value={useRun.getState().quality}
          onChange={(e) => patch({ quality: +e.target.value })}
        >
          {copy.levels.map((v, i) => (
            <option value={i} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        {copy.parallel}
        <select
          value={parallel}
          aria-describedby="parallel-help"
          onChange={(e) => patch({ parallel: +e.target.value })}
        >
          {Array.from({ length: Math.max(teamSize, parallel) }, (_, i) => (
            <option key={i}>{i + 1}</option>
          ))}
        </select>
      </label>
      <p id="parallel-help">{copy.parallelHelp}</p>
      <label>
        {copy.revisions}
        <input
          type="number"
          min="0"
          max="10"
          disabled={running}
          value={retries}
          aria-describedby="revisions-help"
          onChange={(e) =>
            patch({
              retries: Math.max(0, Math.min(10, Math.floor(+e.target.value))),
            })
          }
        />
      </label>
      <p id="revisions-help">{copy.revisionsHelp}</p>
      <label>
        {copy.budget}
        <input
          type="number"
          min="0"
          step=".01"
          value={budget}
          aria-describedby="budget-help"
          onChange={(e) => patch({ budget: Math.max(0, +e.target.value) })}
        />
      </label>
      <p id="budget-help">{copy.budgetHelp}</p>
      <label>
        <input
          type="checkbox"
          disabled={running}
          checked={enabled}
          aria-describedby="code-help"
          onChange={(e) => useSandbox.setState({ enabled: e.target.checked })}
        />{" "}
        {copy.testCode}
      </label>
      <p id="code-help">{copy.testCodeHelp}</p>
    </details>
  );
}

export function Board({
  goal,
  status,
  steps,
  actions,
}: {
  goal: string;
  status: string;
  steps: [boolean, boolean, boolean];
  actions: [() => void, () => void, () => void];
}) {
  const { runId, tasks, report, logs, running, paused, usage } = useRun();
  const team = useOffice((s) => s.team);
  return (
    <>
      <Notice />
      <MeetingControls />
      <button onClick={approach}>{strings.plan.view}</button>
      {!steps.every(Boolean) && (
        <div className="panel-card">
          <h2>{copy.gettingStarted}</h2>
          <ol className="onboarding">
            {copy.steps.map((label, index) => {
              const done = steps[index];
              return (
                <li key={label}>
                  <button
                    aria-label={`${done ? copy.completed : copy.incomplete}: ${label}`}
                    onClick={actions[index]}
                  >
                    {done ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Circle size={16} aria-hidden="true" />
                    )}
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div className="panel-card">
        <h2>
          <ChartNoAxesColumn size={18} /> {copy.title}
          {useRun.getState().resumable && (
            <button onClick={() => retry()}>{copy.resume}</button>
          )}
        </h2>
        <p>
          {running
            ? paused
              ? copy.paused
              : copy.running
            : goal
              ? copy.finished
              : copy.ready}
        </p>
        {goal && (
          <p>
            <strong>{copy.goalLabel}:</strong> {goal}
          </p>
        )}
        {!goal && <p>{copy.noProgress}</p>}
        {status && <p role="status">{status}</p>}
        {!!usage.length && (
          <div className="run-usage">
            <strong>{copy.usage}</strong>
            <Meter />
          </div>
        )}
      </div>
      {tasks.length > 0 &&
        copy.columns.map((column, index) => {
          const group = tasks.filter((task) => task.status === index);
          return (
            <div className="run-column" key={column}>
              <h2>
                {column} <small>{group.length}</small>
              </h2>
              {group.map((task) => (
                <article key={task.id}>
                  {task.task}
                  <select
                    aria-label={copy.assignee}
                    disabled={[1, 2, 3].includes(task.status)}
                    value={task.agent}
                    onChange={(e) =>
                      change(task.id, { agent: +e.target.value })
                    }
                  >
                    {team.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <Meter id={task.id} />
                  {task.error}
                  {task.status === 4 && (
                    <button disabled={running} onClick={() => retry(task.id)}>
                      {copy.retryTask}
                    </button>
                  )}
                  {task.output}
                </article>
              ))}
            </div>
          );
        })}
      <DiagnosticButton id={runId} />
      {report && (
        <div className="run-report">
          <h2>{copy.report}</h2>
          <article>{report}</article>
        </div>
      )}
      {logs.length > 0 && (
        <details className="panel-card" open>
          <summary>{copy.activity}</summary>
          <article>{logs.join("\n")}</article>
        </details>
      )}
    </>
  );
}

function Meter({ id }: { id?: number }) {
  const usage = useRun((s) => s.usage).filter(
    (entry) => id === undefined || entry.id === id,
  );
  return (
    <small>
      {copy.tokens(usage.reduce((sum, entry) => sum + entry.tokens, 0))} ·{" "}
      {usage.some((entry) => entry.unknown)
        ? copy.unknownCost
        : copy.cost(
            usage.reduce((sum, entry) => sum + entry.cost, 0).toFixed(6),
          )}
    </small>
  );
}
