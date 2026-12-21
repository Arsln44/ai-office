import { get, set } from "idb-keyval";
import metadata from "../package.json";
import { providerKey } from "./credentials";
import { modelProviders } from "./models";
import { price } from "./prices";
import { latest, load, useProjects, type Project } from "./projects";
import type { Agent } from "./client";
import type { Task, useRun } from "./engine";
import type { settings } from "./checkpoints";

type Run = ReturnType<typeof useRun.getState>;
type Settings = {
  quality: number;
  parallel: number;
  checkpoints: ReturnType<typeof settings.getState>;
};
export type Trace = {
  purpose?: string;
  task?: number;
  repair?: number;
  revision?: number;
};
type Call = {
  time: number;
  agent: string;
  role: string;
  provider: string;
  model: string;
  purpose: string;
  taskId: number | null;
  system: string;
  user: string;
  response: string;
  inputTokens: number | null;
  outputTokens: number | null;
  costUSD: number | null;
  durationMs: number;
  attempt: number;
  errorCode: string | null;
};
type Journal = {
  version: string;
  settings: Settings;
  calls: Call[];
  tasks: Task[];
  ended?: number;
  report?: string;
  brief?: Run["brief"];
  reviews: unknown[];
  goal?: string;
  files?: ReturnType<typeof fileList>;
};
const storageKey = (id: string) => "diagnostics:" + id;
// Only allow explicit request fields. Never serialize agent objects, headers or the vault.
function clean<T>(value: T): T {
  const secrets = modelProviders
    .map(providerKey)
    .filter((v): v is string => !!v)
    .sort((a, b) => b.length - a.length);
  function mask(text: string) {
    for (const secret of secrets) text = text.replaceAll(secret, "[masked]");
    return text
      .replace(
        /(?:authorization|x-api-key|x-goog-api-key|api[_ -]?key|password|parola|passphrase)["'\\\s]*[:=][^\r\n]*/gi,
        "[masked]",
      )
      .replace(/\bBearer\s+[^\s"'\\,}]+/gi, "[masked]")
      .replace(
        /(?:\bsk-|AIza|gh[pousr]_|github_pat_|xox[baprs]-)[\w.~-]+/gi,
        "[masked]",
      );
  }
  return JSON.parse(
    JSON.stringify(value, (_, item) =>
      typeof item === "string" ? mask(item) : item,
    ),
  );
}

let last: ReturnType<typeof openJournal> | undefined;
let active: ReturnType<typeof openJournal> | undefined;
function openJournal(id: string, settings: Settings, resume: boolean) {
  const data: Journal = {
    version: metadata.version,
    settings,
    calls: [],
    tasks: [],
    reviews: [],
  };
  const previous =
    resume && last?.id === id
      ? last.read()
      : resume
        ? get<Journal>(storageKey(id)).catch(() => undefined)
        : Promise.resolve(undefined);
  async function read() {
    const old = await previous;
    return old
      ? {
          ...data,
          calls: [...old.calls, ...data.calls],
          reviews: [...old.reviews, ...data.reviews],
        }
      : data;
  }
  function save() {
    return read()
      .then((value) => set(storageKey(id), value))
      .catch(() => {
        /* Keep current export available in memory if IndexedDB is full. */
      });
  }
  return { id, data, save, read };
}
export function startJournal(id: string, prefs: Settings, resume: boolean) {
  active = openJournal(id, prefs, resume);
}
export function reviewDecision(
  taskId: number,
  reviewer: string,
  decision: unknown,
  testsFailed: boolean,
) {
  active?.data.reviews.push(clean({ taskId, reviewer, decision, testsFailed }));
}
function fileList(project: Project, calls: Call[]) {
  const files = Array.from(latest(project), ([path, { content }]) => ({
    path: clean(path),
    sizeBytes: new Blob([content]).size,
    content: clean(content),
  }));
  const compact =
    files.reduce((n, f) => n + f.sizeBytes, 0) +
      new Blob([JSON.stringify(calls)]).size >
    2_000_000;
  return files.map(({ content, ...f }) =>
    compact
      ? { ...f, preview: content.split("\n", 5).join("\n").slice(0, 1000) }
      : { ...f, content },
  );
}
export function snapshot(run: Run) {
  if (!active || active.id !== run.runId) return;
  const journal = active;
  // The vault can be locked when a past run is downloaded. Redact file
  // copies now, before truncation, without modifying the actual workspace.
  const project = useProjects.getState().current;
  if (project?.id === run.runId)
    journal.data.files = fileList(project, journal.data.calls);
  journal.data.goal = clean(run.goal);
  const { tasks, report, brief } = run;
  Object.assign(journal.data, clean({ tasks, report, brief }));
  if (!run.running) {
    journal.data.ended = Date.now();
    last = journal;
    active = undefined;
  }
  void journal.save();
}
export function traceCall(
  a: Agent,
  system: string,
  user: string,
  trace: Trace,
  retry: number,
) {
  const journal = active;
  if (!journal) return;
  const { name: agent, role, provider, model } = a;
  const purpose = trace.purpose || "chat";
  const call: Call = clean({
    time: Date.now(),
    agent,
    role,
    provider,
    model,
    system,
    user,
    purpose: retry
      ? "retry"
      : trace.repair
        ? "repair"
        : trace.revision
          ? "revision"
          : purpose,
    originalPurpose: purpose,
    taskId: trace.task ?? null,
    attempt: 1 + retry + (trace.repair || 0) + (trace.revision || 0),
    response: "",
    durationMs: 0,
    errorCode: "interrupted",
    inputTokens: null,
    outputTokens: null,
    costUSD: null,
  });
  journal.data.calls.push(call);
  return (
    response: string,
    input: number,
    output: number,
    errorCode: string | null,
  ) => {
    const rate = price(a);
    Object.assign(call, {
      response: clean(response),
      durationMs: Date.now() - call.time,
      errorCode,
      inputTokens: input ?? null,
      outputTokens: output ?? null,
      costUSD:
        rate && input != null && output != null
          ? (input * rate[0] + output * rate[1]) / 1e6
          : null,
    });
    if (journal.data.ended) void journal.save();
  };
}

export async function exportRun(id: string) {
  const [project, journal] = await Promise.all([
    load(id),
    last?.id === id ? last.read() : get<Journal>(storageKey(id)),
  ]);
  if (!project) throw Error("Missing project");
  const calls = (journal?.calls ?? []).map((c, i) => ({
    ...c,
    sequence: i + 1,
  }));
  const brief = journal?.brief ?? project.brief;
  const files = journal?.files ?? fileList(project, calls);
  const count = (field: "agent" | "purpose") => {
    const counts = new Map<string, number>();
    for (const c of calls)
      counts.set(c[field], (counts.get(c[field]) ?? 0) + 1);
    return Object.fromEntries(counts);
  };
  const result = clean({
    runId: id,
    version: journal?.version ?? null,
    settings: journal?.settings ?? null,
    started: project.time,
    ended: journal?.ended ?? null,
    goal: journal?.goal ?? project.goal,
    questions: brief?.questions ?? [],
    answers: brief?.answers ?? [],
    plan: brief?.plan ?? null,
    tasks:
      journal?.tasks.map((t) => ({
        ...t,
        statusName: ["Waiting", "Doing", "Test", "Done", "Error"][t.status],
      })) ?? [],
    report: journal?.report,
    callLogAvailable: !!journal,
    calls,
    meetings: brief?.decisions ?? [],
    reviews: journal?.reviews ?? [],
    files,
    stats: journal
      ? {
          totalCalls: calls.length,
          byAgent: count("agent"),
          byPurpose: count("purpose"),
          totalTokens: calls.reduce(
            (n, c) => n + (c.inputTokens ?? 0) + (c.outputTokens ?? 0),
            0,
          ),
          totalCostUSD: calls.reduce((n, c) => n + (c.costUSD ?? 0), 0),
          unknownCosts: calls.filter((c) => c.costUSD === null).length,
          unknownTokens: calls.filter(
            (c) => c.inputTokens === null || c.outputTokens === null,
          ).length,
          durationMs: journal.ended ? journal.ended - project.time : null,
          retries: calls.filter((c) => c.attempt > 1).length,
          errors: calls.filter((c) => c.errorCode).length,
        }
      : null,
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
  );
  link.download = "ai-office-diagnostics-" + id + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
