import { ask, type Agent } from "./client";
import { price } from "./prices";
import {
  current,
  discussion,
  note,
  open,
  revise,
  room,
  type Input,
  type Result,
} from "./deliberate";
import { formats, json } from "./schema";
export function secretary(pm: Agent): Agent {
  const models: Record<string, string> = {
    OpenAI: "gpt-4.1-nano",
    Gemini: "gemini-2.5-flash-lite",
    Anthropic: "claude-haiku-4-5",
    OpenRouter: "openai/gpt-4.1-nano",
  };
  return {
    ...pm,
    name: "Ada",
    role: "Meeting assistant",
    model: models[pm.provider] || pm.model,
    packageId: "",
    replace: true,
    system: "Record accurate concise minutes only. Never decide.",
    web: false,
  };
}
function waitForUser(signal: AbortSignal) {
  return new Promise<Result>((resolve, reject) => {
    signal.throwIfAborted();
    const stop = () => reject(signal.reason);
    signal.addEventListener("abort", stop, { once: true });
    revise({
      answer: (value) => {
        signal.removeEventListener("abort", stop);
        revise({ answer: undefined });
        resolve(value);
      },
    });
  });
}
export async function hold(input: Input) {
  const local = new AbortController();
  const signal = AbortSignal.any([input.signal, local.signal]);
  const { pm, auto, kind } = input;
  open(input);
  revise({ end: () => local.abort() });
  try {
    if (!auto && !(await waitForUser(signal)).choice) return;
    const { run, cap, summarize } = discussion({ ...input, signal });
    await run();
    signal.throwIfAborted();
    let choice: Result;
    for (;;) {
      const s = current(),
        summary = s.summary;
      const safe =
        s.auto &&
        auto &&
        kind !== "scope" &&
        kind !== "manual" &&
        summary &&
        !summary.changesBudget &&
        !summary.changesScope &&
        !summary.changesDelivery &&
        summary.recommendation.trim() &&
        s.options.includes(summary.recommendation) &&
        s.agents.length > 1 &&
        s.entries.some(
          (e) =>
            s.agents.slice(1).some((a) => a.name === e.name) &&
            !e.text.startsWith("No "),
        ) &&
        !s.messages.length;
      revise({ stage: "Decision" });
      if (safe) {
        choice = { choice: summary.recommendation, reason: summary.summary };
        note(pm.name, "Autopilot · " + choice.choice);
        break;
      }
      const result = await waitForUser(signal);
      if (result.choice === "__update__") {
        if (cap.used + 1 < s.limit) await summarize(true);
        else
          note(
            pm.name,
            "Call limit reserved for minutes. Please decide manually.",
          );
        revise({ auto: false });
        continue;
      }
      if (!result.choice) return;
      choice = result;
      note("You", choice.choice + " · " + choice.reason);
      break;
    }
    const assistant = secretary(pm);
    revise({ stage: "Minutes" });
    let minutes = {
      digest: current()
        .entries.map((e) => e.name + " — " + e.text)
        .join("\n"),
      actions: [] as { owner: number; task: string; update: number }[],
      questions: [] as string[],
    };
    if (cap.take()) {
      revise({ calls: cap.used });
      try {
        const raw = await ask(
          assistant,
          "MEETING minutes. Summarize positions, open questions and ONLY actions explicitly required by this decision. owner is team id. update is existing task id or -1 for new. Use user language. " +
            JSON.stringify({
              choice,
              team: input.team.map((a) => [a.id, a.name]),
              transcript: current().entries,
              context: input.context.slice(0, 5000),
            }),
          () => {},
          signal,
          (i, o) => {
            input.meter(assistant)(i, o);
            const rate = price(assistant);
            if (rate)
              revise({
                cost: current().cost + (i * rate[0] + o * rate[1]) / 1e6,
              });
          },
          undefined,
          "minutes",
          true,
        );
        minutes = formats.minutes.parse(json(raw));
      } catch {
        signal.throwIfAborted();
        note("Ada", "Transcript saved in place of summary.");
      }
    }
    return { ...choice, ...minutes, session: current() };
  } catch (error) {
    if (!local.signal.aborted) throw error;
  } finally {
    room.setState({ current: null });
  }
}
