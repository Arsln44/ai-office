import { room } from "./deliberate";
import { useProjects } from "./projects";
import { useOffice } from "./store";
import { useRun } from "./engine";
import { player } from "./replay";
import type { Agent } from "./client";
import { screen } from "./screens";
import { create } from "zustand";
export const displayAgent = create(() => ({ id: -1 }));
export function inspect(id: number) {
  displayAgent.setState({ id });
}
export function content(a: Agent) {
  const r = useRun.getState(),
    o = useOffice.getState();
  const meeting = room.getState().current;
  if (
    meeting &&
    (/meeting assistant/i.test(a.role) ||
      (meeting.stage === "Minutes" && /^(pm|orchestrator)$/i.test(a.role)))
  ) {
    const text = meeting.entries.map((e) => e.name + " · " + e.text).join("\n");
    return { kind: "Minutes", title: meeting.question, text, full: text };
  }
  return screen(
    a,
    r.tasks,
    useProjects.getState().current?.history ?? [],
    r.running || player.getState().active || o.demo,
    o.chatErrors[a.uid]?.message,
    o.states[a.id],
  );
}
export function Output() {
  const id = displayAgent((s) => s.id),
    a = useOffice((s) => s.team.find((a) => a.id === id));
  useRun((s) => s.tasks);
  room((s) => s.current);
  useProjects((s) => s.current);
  if (!a) return null;
  const d = content(a);
  return (
    <div className="panel-card">
      <button onClick={() => inspect(-1)}>Close screen</button>
      <h2>
        {a.name} · {d.title}
      </h2>
      <pre
        style={{
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          fontSize: 13,
        }}
      >
        {d.full || d.text || "No output yet"}
      </pre>
    </div>
  );
}
