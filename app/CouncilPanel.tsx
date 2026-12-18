import { Minus } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { room, revise, speak } from "./deliberate";
import { triggers } from "./council";
export function CouncilPanel() {
  const s = room((v) => v.current);
  const [draft, write] = useState(""),
    [choice, select] = useState(""),
    [reason, explain] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [s?.entries]);
  if (!s) return null;
  const estimating = s.stage === "Estimate",
    deciding = s.stage === "Decision";
  if (s.collapsed)
    return (
      <button className="rejoin" onClick={() => revise({ collapsed: false })}>
        Meeting · {s.stage}
      </button>
    );
  const last = s.entries.at(-1);
  return (
    <div
      className="council"
      data-seated={s.seated}
      role="region"
      aria-label="Decision meeting"
    >
      <div className="bar">
        <strong>
          {triggers[s.kind]} · {s.stage}
        </strong>
        <small>
          {s.calls}/{s.limit} calls ·{" "}
          {estimating ? "Estimate · " + s.estimate : "$" + s.cost.toFixed(4)}
        </small>
        <button
          aria-label="Minimize meeting"
          onClick={() => revise({ collapsed: true })}
        >
          <Minus size={16} />
        </button>
      </div>
      <div className="debate">
        <div>
          <h3>{s.question}</h3>
          {estimating ? (
            <p>{s.context.slice(0, 350)}</p>
          ) : (
            <>
              {Object.entries(s.streams).map(([id, text]) => {
                const a = s.agents.find((a) => a.id === Number(id));
                return (
                  <div key={id}>
                    <strong>
                      {a?.name} · {a?.role}
                    </strong>
                    <p>{text}</p>
                  </div>
                );
              })}
              {!Object.keys(s.streams).length && <p>{last?.text}</p>}
              {deciding && (
                <>
                  <p>
                    {s.summary?.recommendation &&
                      "Recommendation · " + s.summary.recommendation}
                  </p>
                  {s.options.map((title, i) => {
                    const opt = s.summary?.options[i];
                    return (
                      <button
                        className="option"
                        key={i}
                        aria-pressed={choice === title}
                        onClick={() => {
                          select(title);
                          explain(s.summary?.summary || "");
                        }}
                      >
                        {title}
                        {opt && (
                          <small>
                            + {opt.pros} / - {opt.cons} · {opt.time} ·{" "}
                            {opt.cost} · {opt.risk}
                          </small>
                        )}
                      </button>
                    );
                  })}
                  <input
                    placeholder="Your decision"
                    value={choice}
                    onChange={(e) => select(e.target.value)}
                  />
                  <input
                    placeholder="Rationale"
                    value={reason}
                    onChange={(e) => explain(e.target.value)}
                  />
                  <button
                    disabled={!choice.trim() || !reason.trim()}
                    onClick={() => s.answer?.({ choice, reason })}
                  >
                    Confirm decision
                  </button>
                </>
              )}
            </>
          )}
        </div>
        <div className="minutes">
          <strong className="minute-title">Ada · Live minutes</strong>
          {s.entries.map((e, i) => (
            <p key={i}>
              <strong>{e.name}</strong> {e.text}
            </p>
          ))}
          <div ref={end} />
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!draft.trim()) return;
          speak(draft);
          select("");
          explain("");
          write("");
          if (deciding) s.answer?.({ choice: "__update__", reason: "" });
        }}
      >
        {estimating ? (
          <button
            type="button"
            onClick={() => s.answer?.({ choice: "start", reason: "" })}
          >
            Start meeting
          </button>
        ) : (
          s.stage !== "Minutes" && (
            <>
              <input
                placeholder="Take the floor"
                value={draft}
                onChange={(e) => write(e.target.value)}
              />
              <button type="submit">Send</button>
            </>
          )
        )}
        {s.stage !== "Minutes" && (
          <button type="button" onClick={() => s.end?.()}>
            End meeting
          </button>
        )}
      </form>
    </div>
  );
}
import { requests, useRun } from "./engine";
import { policy } from "./council";
import { useProjects, latest, load, runs, type Project } from "./projects";
export function MeetingControls() {
  const call = requests((s) => s.call),
    prefs = policy(),
    [text, write] = useState("");
  const project = useProjects((s) => s.current);
  const run = useRun((s) => s.runId);
  const [archives, setArchives] = useState<Project[]>([]);
  const history =
    project && run === project.id
      ? [...latest(project).values()].filter((f) =>
          /^meetings\/\d+\.md$/.test(f.path),
        )
      : [];
  return (
    <>
      {call && (prefs.scope || prefs.manual) && (
        <details className="panel-card">
          <summary>Call meeting / change requirements</summary>
          <textarea
            aria-label="Agenda"
            placeholder="Decision needed or new requirement"
            value={text}
            onChange={(e) => write(e.target.value)}
          />
          {prefs.manual && (
            <button
              disabled={!text.trim()}
              onClick={() => {
                call("manual", text);
                write("");
              }}
            >
              Call meeting
            </button>
          )}
          {prefs.scope && (
            <button
              disabled={!text.trim()}
              onClick={() => {
                call("scope", text);
                write("");
              }}
            >
              Assess scope change
            </button>
          )}
        </details>
      )}
      <details
        className="panel-card"
        onToggle={async (e) => {
          if (!e.currentTarget.open) return;
          const past = (
            await Promise.all(
              (await runs()).filter((id) => id !== run).map(load),
            )
          ).filter(
            (p): p is Project =>
              !!p && p.history.some((f) => /^meetings\/\d+\.md$/.test(f.path)),
          );
          setArchives(past.sort((a, b) => b.time - a.time));
        }}
      >
        <summary>Past meeting minutes</summary>
        {archives.length === 0 && <p>No previous meetings.</p>}
        {archives.map((p) => (
          <details key={p.id}>
            <summary>
              {new Date(p.time).toLocaleDateString()} · {p.goal}
            </summary>
            {[...latest(p).values()]
              .filter((f) => /^meetings\/\d+\.md$/.test(f.path))
              .map((f) => (
                <details key={f.path}>
                  <summary>{f.path}</summary>
                  <div
                    style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                  >
                    {f.content}
                  </div>
                </details>
              ))}
          </details>
        ))}
      </details>
      {history.map((f) => (
        <details className="panel-card" key={f.path}>
          <summary>Minutes · {f.path}</summary>
          <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {f.content}
          </div>
        </details>
      ))}
    </>
  );
}
