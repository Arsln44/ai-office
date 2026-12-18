import type { Agent } from "./client";
import type { Task } from "./engine";
import type { Project } from "./projects";
export function visible(
  x: number,
  y: number,
  z: number,
  last: number,
  now: number,
) {
  return (
    Math.abs(x) <= 1 &&
    Math.abs(y) <= 1 &&
    Math.abs(z) <= 1 &&
    now - last >= 0.32
  );
}
export function partial(raw: string, key: string) {
  const m = [
    ...raw.matchAll(
      new RegExp('"' + key + '"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)', "g"),
    ),
  ].at(-1);
  if (!m) return "";
  try {
    return JSON.parse('"' + m[1] + '"') as string;
  } catch {
    return m[1];
  }
}
export function screen(
  a: Agent,
  tasks: Task[],
  files: Project["history"],
  running: boolean,
  err = "",
  state = "",
  fallback = "",
) {
  const own = tasks.filter((t) => t.agent === a.id);
  const current =
    own.find((t) => t.status === 1) || own.find((t) => t.status === 2);
  const task = current ?? own.findLast((t) => t.output || t.error);
  const file = files.findLast(
    (f) => f.uid === a.uid && (!task || f.task === task.id),
  );
  const test = tasks.findLast((t) => t.tester === a.id && t.terminal);
  const role = a.role + " " + a.packageId;
  const kind = /meeting|secretary/i.test(role)
    ? "Minutes"
    : /orchestrator|\bpm\b/i.test(role)
      ? "Plan"
      : /test|qa\b/i.test(role)
        ? "Terminal"
        : /research/i.test(role)
          ? "Sources"
          : /design/i.test(role)
            ? "Wireframe"
            : /developer|frontend|backend|mobile|engineer/i.test(role)
              ? "Code"
              : "Document";
  const raw = task?.output || "",
    live = task?.status === 1;
  const code = live ? partial(raw, "content") : "";
  const path = code ? partial(raw, "path") : file?.path;
  const prose =
    partial(raw, "message") || (!raw.trim().startsWith("{") ? raw : "");
  const data =
    kind === "Terminal" && test
      ? test.terminal
      : kind === "Plan"
        ? tasks
            .map(
              (t) =>
                ["Todo", "Doing", "Test", "Done"][t.status] + "  " + t.task,
            )
            .join("\n")
        : kind === "Minutes"
          ? files.findLast((f) => /minutes|meeting/i.test(f.path))?.content
          : kind === "Code"
            ? code || file?.content
            : prose || file?.content;
  const error = err || task?.error;
  const active =
    running &&
    (current ||
      (state && state !== "Idle") ||
      kind === "Plan" ||
      (kind === "Terminal" && test?.status === 2));
  return {
    kind: error ? "Attention" : active ? kind : "Idle",
    title: path || task?.task || a.name,
    text: error || data || prose || task?.task || fallback || a.role,
    full: [
      data || prose || task?.task || fallback,
      prose,
      file && !code && data !== file.content ? file.content : "",
    ]
      .filter((s, i, arr) => s && arr.indexOf(s) === i)
      .join("\n\n"),
  };
}
