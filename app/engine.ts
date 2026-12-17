import { create } from "zustand";
import { z } from "zod";
import { ask, type Agent } from "./client";
import { motion, useOffice, demo, set } from "./store";
export const columns = ["Waiting", "Doing", "Test", "Done"];
const plan = z
  .array(
    z.object({
      task: z.string().min(1),
      role: z.string(),
      deps: z.array(z.number().int().nonnegative()),
    }),
  )
  .min(1)
  .max(30);
type Task = z.infer<typeof plan>[number] & {
  id: number;
  agent: number;
  status: number;
  output: string;
};
export const useRun = create(() => ({
  tasks: [] as Task[],
  running: false,
  paused: false,
  report: "",
  parallel: 2,
}));
export const patch = useRun.setState;
const get = useRun.getState;
export function change(id: number, next: Partial<Task>) {
  patch((s) => ({
    tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...next } : t)),
  }));
}
let controller: AbortController;
export function stop() {
  controller.abort();
  patch({ paused: false });
}
export async function start(goal: string) {
  if (get().running || !goal.trim()) return;
  if (useOffice.getState().demo) demo();
  set({ selected: -1, states: {} });
  patch({ tasks: [], report: "Planning…", running: true, paused: false });
  controller = new AbortController();
  const signal = controller.signal;
  const team = useOffice.getState().team;
  const pm = team.find((a) => /^(orchestrator|pm)$/i.test(a.role)) || team[0];
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
  async function gate() {
    while (get().paused && !signal.aborted) await delay(150);
    signal.throwIfAborted();
  }
  const report = (report: string) => patch({ report });
  try {
    const raw = await ask(
      pm,
      "PLAN_JSON Return ONLY a JSON array of {task:string,role:string,deps:number[]} with deps referencing earlier zero-based array indexes. Select exact roles from " +
        JSON.stringify(team.map((a) => a.role)) +
        " for goal: " +
        goal,
      report,
      signal,
    );
    const tasks = plan
      .parse(JSON.parse(raw.slice(raw.indexOf("["), raw.lastIndexOf("]") + 1)))
      .map((t, id) => {
        const a = team.find((a) => a.role === t.role);
        if (!a || t.deps.some((d) => d >= id))
          throw Error("Invalid role or dependency");
        return { ...t, id, agent: a.id, status: 0, output: "" };
      });
    patch({ tasks, report: "" });
    async function work(t: Task) {
      const a = team.find((a) => a.id === t.agent)!;
      change(t.id, { status: 1 });
      const inputs = t.deps.map((i) => get().tasks[i]);
      const from = inputs.at(-1)?.agent ?? pm.id;
      if (from !== a.id) {
        motion(from, "Walking:" + a.id);
        await delay(3000);
        motion(from, "Idle");
      }
      await gate();
      const prompt =
        "Goal: " +
        goal +
        "\nTask: " +
        t.task +
        "\nInputs: " +
        JSON.stringify(inputs.map((i) => [i.task, i.output]));
      const output = await ask(
        a,
        prompt,
        (output) => change(t.id, { output }),
        signal,
      );
      change(t.id, { status: 3, output });
    }
    while (get().tasks.some((t) => t.status !== 3)) {
      await gate();
      const ready = get().tasks.filter(
        (t) => !t.status && t.deps.every((d) => get().tasks[d].status === 3),
      );
      const batch = ready
        .filter((t, i) => ready.findIndex((x) => x.agent === t.agent) === i)
        .slice(0, get().parallel);
      if (!batch.length) throw Error("Blocked tasks");
      await Promise.all(batch.map(work));
    }
    await gate();
    await ask(
      pm,
      "Summarize results for " +
        goal +
        "\n" +
        JSON.stringify(get().tasks.map((t) => [t.task, t.output])),
      report,
      signal,
    );
  } catch (e) {
    report(signal.aborted ? "Stopped" : (e as Error).message);
    controller.abort();
  } finally {
    patch({ running: false, paused: false });
    set({ states: {} });
  }
}
