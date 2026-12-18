import { z } from "zod";
const task = z.object({
  milestone: z.boolean().optional(),
  task: z.string().min(1),
  role: z.string(),
  deps: z.array(z.number().int().nonnegative()),
  stage: z.string(),
});
const decisionRequest = z
  .object({
    question: z.string().min(1),
    options: z.array(z.string()),
    effects: z.array(z.string()),
    contractConflict: z.boolean().optional(),
  })
  .nullish();
export const formats = {
  minutes: z.object({
    digest: z.string(),
    actions: z
      .array(
        z.object({
          owner: z.number().int(),
          task: z.string().min(1),
          update: z.number().int(),
        }),
      )
      .max(8),
    questions: z.array(z.string()),
  }),
  agenda: z.object({
    question: z.string(),
    context: z.string(),
    options: z.array(z.string()),
    participants: z.array(z.number().int()),
  }),
  opinion: z.object({
    position: z.string(),
    reasoning: z.string(),
    risks: z.string(),
    recommendation: z.string(),
    evidence: z.string(),
    pass: z.boolean(),
  }),
  synthesis: z.object({
    summary: z.string(),
    conflict: z.string(),
    responders: z.array(z.number().int()),
    options: z.array(
      z.object({
        title: z.string(),
        pros: z.string(),
        cons: z.string(),
        time: z.string(),
        cost: z.string(),
        risk: z.string(),
      }),
    ),
    recommendation: z.string(),
    changesScope: z.boolean(),
    changesBudget: z.boolean(),
    changesDelivery: z.boolean(),
  }),
  plan: z.object({ tasks: z.array(task).min(1).max(30) }),
  review: z.object({
    needs_decision: decisionRequest,
    verdict: z.enum(["pass", "fail"]),
    reasons: z.array(z.string()),
    corrections: z.array(z.string()),
  }),
  files: z.object({
    approach: z
      .array(z.string().trim().min(1).max(240))
      .min(2)
      .max(5)
      .optional(),
    needs_decision: decisionRequest,
    message: z.string(),
    files: z.array(
      z.object({
        path: z.string(),
        content: z.string(),
        throughStep: z.number().int().min(0).max(5).optional(),
      }),
    ),
  }),
  questions: z.object({
    questions: z
      .array(
        z.object({
          id: z.string(),
          text: z.string(),
          type: z.enum(["single", "multiple"]),
          options: z.array(z.string()).min(1),
          allowDecision: z.boolean(),
        }),
      )
      .max(8),
  }),
  speaker: z.object({ role: z.string() }),
  message: z.object({ message: z.string().min(1) }),
};
export type Format = keyof typeof formats;
export function json(raw: string) {
  return JSON.parse(
    raw.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1] ?? raw.trim(),
  );
}
export function plan(raw: string) {
  const data = json(raw);
  const tasks = Array.isArray(data) ? data : data.tasks;
  return formats.plan
    .parse({ tasks: tasks.map((t: object) => ({ stage: "", ...t })) })
    .tasks.map((t, i) => {
      if (t.deps.some((d) => d >= i))
        throw Error("Dependencies must refer to earlier zero-based indices");
      return t;
    });
}
export function decision(raw: string) {
  if (/^\s*(?:[{`]|\[)/.test(raw)) return formats.review.parse(json(raw));
  const pass = /^\s*(?:\*\*)?pass(?:\*\*)?[.!]?\s*$/i.test(raw);
  return {
    needs_decision: undefined,
    verdict: pass ? "pass" : "fail",
    reasons: [],
    corrections: pass ? [] : [raw],
  };
}
export function fileText(raw: string) {
  if (!/^\s*(?:\{|```json)/i.test(raw)) return raw;
  const { message, files } = formats.files.parse(json(raw));
  return (
    message +
    (files.length ? "\n```files\n" + JSON.stringify(files) + "\n```" : "")
  );
}
export function resolve<T extends { role: string; name: string }>(
  team: T[],
  role: string,
  task = "",
) {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}]/gu, "");
  const key = clean(role);
  const direct = team.find((a) =>
    [a.role, a.name].some((s) => clean(s) === key),
  );
  if (direct) return direct;
  function score(a: T) {
    const r = clean(a.role);
    let row = Array.from({ length: r.length + 1 }, (_, i) => i);
    for (const c of key) {
      const next = [row[0] + 1];
      for (let i = 0; i < r.length; i++)
        next.push(
          Math.min(next[i] + 1, row[i + 1] + 1, row[i] + Number(c !== r[i])),
        );
      row = next;
    }
    if (
      r.length > 2 &&
      (key.includes(r) || row[r.length] <= Math.ceil(r.length / 4))
    )
      return 10;
    const hint = role + " " + task;
    const preferred = /test|qa|doğrula/i.test(hint)
      ? "tester"
      : /code|api|kod|uygulama|ui|backend|frontend|script|engineer/i.test(hint)
        ? "developer"
        : /review|edit|kontrol/i.test(hint)
          ? "reviewer"
          : /plan|manage/i.test(hint)
            ? "orchestrator"
            : "researcher";
    return r === preferred ? 5 : r === "orchestrator" ? 1 : 0;
  }
  return [...team].sort((a, b) => score(b) - score(a))[0];
}
