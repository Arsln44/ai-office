import type { Task } from "./engine";
import type { Agent } from "./client";
export function progress(raw: string) {
  const m =
    /^\s*(?:```json\s*)?\{\s*"approach"\s*:\s*(\[(?:\s*"(?:[^"\\]|\\.)*"\s*,?)*\])/.exec(
      raw,
    );
  if (!m) return {};
  try {
    const approach: string[] = JSON.parse(m[1]);
    if (approach.length < 2 || approach.length > 5) return {};
    const completed = Array.from(
      raw.matchAll(/"throughStep"\s*:\s*(\d+)/g),
      (m) => Number(m[1]),
    ).filter((i) => i <= approach.length);
    return { approach, completed: Math.max(0, ...completed) };
  } catch {
    return {};
  }
}
export function describe(
  id: number,
  tasks: Task[],
  team: Agent[],
  tr: boolean,
  approval = false,
  error = "",
  now = Date.now(),
) {
  const mine = tasks.filter((t) => t.agent === id);
  const last = mine.findLast((t) => t.status === 3);
  const next = mine.find((t) => !t.status || t.status === 5);
  const active = mine.find((t) => t.status === 1 || t.status === 2);
  const failed = mine.findLast((t) => t.status === 4);
  const review = tasks.find((t) => t.status === 2 && t.reviewer === id);
  const t = active ?? review ?? failed ?? next ?? last;
  const say = (a: string, b: string) => (tr ? a : b);
  const name = (n: number) => team.find((a) => a.id === n)?.name;
  const lines: string[] = [];
  if (error || t?.error)
    lines.push(
      say("Bir sorunla karşılaştım. ", "I hit a problem. ") +
        (error || t?.error),
    );
  else if (t && t === review)
    lines.push(say("Şu işi inceliyorum: ", "I’m reviewing ") + t.task);
  else if (active) {
    const elapsed = active.started
      ? Math.max(0, Math.floor((now - active.started) / 60000))
      : null;
    lines.push(
      say(
        "“" + active.task + "” üzerinde çalışıyorum.",
        "I’m working on “" + active.task + "”.",
      ),
      elapsed === null
        ? ""
        : elapsed === 0
          ? say("Az önce başladım.", "I just started.")
          : say(
              elapsed + " dakika önce başladım.",
              "I started " + elapsed + " minutes ago.",
            ),
    );
    if (active.status === 2) {
      const who = name(active.reviewer ?? -1);
      lines.push(
        who
          ? say(
              who + " incelemeyi bitirene kadar bekliyorum.",
              "I’m waiting for " + who + " to finish the review.",
            )
          : say("İnceleme sonucunu bekliyorum.", "I’m waiting for review."),
      );
    }
    const dest = tasks
      .filter((q) => q.deps.includes(active.id))
      .map((q) => name(q.agent))
      .filter(Boolean);
    if (dest.length)
      lines.push(
        say("Sonraki adımda işi devralacak kişi veya ekip", "Next up") +
          " · " +
          [...new Set(dest)].join(", "),
      );
  } else {
    if (last)
      lines.push(
        say(
          "Son olarak “" + last.task + "” görevini bitirdim.",
          "I finished “" + last.task + "”.",
        ),
      );
    if (next) {
      const blockers = tasks
        .filter((b) => next.deps.includes(b.id) && b.status !== 3)
        .map((b) => (name(b.agent) ?? b.role) + " · " + b.task);
      lines.push(
        say("Sıradaki görevim ", "My next task is ") + next.task + ".",
      );
      if (blockers.length)
        lines.push(
          say("Beklediğim işler", "Waiting for") + " · " + blockers.join(", "),
        );
    } else
      lines.push(
        say("Sıradaki görevimi bekliyorum.", "I’m waiting for my next task."),
      );
  }
  if (approval)
    lines.push(say("Onayını bekliyorum.", "I’m waiting for your approval."));
  return { task: t, text: lines.filter(Boolean).join(" ") };
}
