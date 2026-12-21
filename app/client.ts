import { traceCall, type Trace } from "./diagnostics";
import catalog from "./catalog.json";
import { instructions } from "./package-context.mjs";
import type { Format } from "./schema";
import { set, team, motion, useOffice } from "./store";
import { chatErrorMessages, type ChatErrorCode } from "./chat-errors";
import { providerKey } from "./credentials";
import type { ModelProvider } from "./models";
import { strings } from "./strings";
export type Agent = (typeof team)[number];

const defaultInstructions = new Map([
  [
    "orchestrator",
    "Coordinate the team and break goals into clear, actionable tasks.",
  ],
  ["pm", "Coordinate the team and break goals into clear, actionable tasks."],
  [
    "researcher",
    "Find relevant information and distinguish evidence from assumptions.",
  ],
  [
    "developer",
    "Implement the requested changes and explain important decisions.",
  ],
  [
    "tester",
    "Verify behavior against the task and report reproducible failures.",
  ],
  ["reviewer", "Check correctness and identify actionable issues."],
]);

export class ChatError extends Error {
  readonly code: ChatErrorCode;
  constructor(code: unknown, message?: string) {
    const known =
      typeof code === "string" && Object.hasOwn(chatErrorMessages, code)
        ? (code as ChatErrorCode)
        : "unknown";
    super(message ?? chatErrorMessages[known]);
    this.code = known;
  }
}

async function backoff(ms: number, signal?: AbortSignal) {
  signal?.throwIfAborted();
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(signal?.reason);
    }
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export function ask(
  a: Agent,
  prompt: string,
  update: (s: string) => void,
  signal?: AbortSignal,
  usage?: (i: number, o: number) => void,
  log?: (line: string) => void,
  format?: Format,
  single = false,
  trace: Trace = {},
) {
  return requestChat(
    a,
    prompt,
    update,
    signal,
    usage,
    log,
    !single,
    format,
    single,
    trace,
  );
}

export function testProvider(
  provider: ModelProvider,
  model: string,
  log: (line: string) => void,
  signal: AbortSignal,
) {
  return requestChat(
    {
      ...team[0],
      provider,
      model,
      name: provider,
      role: strings.team.assistant,
    },
    "Reply OK",
    () => {},
    signal,
    undefined,
    log,
    false,
    undefined,
    false,
    { purpose: "connection-test" },
  );
}

export async function testOllama(signal: AbortSignal) {
  const response = await fetch("/api/ollama", { signal }).catch(() => {
    signal.throwIfAborted();
    throw new ChatError("unknown");
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ChatError(body?.error);
  }
}

async function requestChat(
  a: Agent,
  prompt: string,
  update: (s: string) => void,
  signal: AbortSignal | undefined,
  usage: ((i: number, o: number) => void) | undefined,
  log: ((line: string) => void) | undefined,
  trackAgent: boolean,
  format?: Format,
  single = false,
  trace: Trace = {},
) {
  if (trackAgent)
    set((s) => ({ chatErrors: { ...s.chatErrors, [a.uid]: undefined } }));
  const status = (state: string) => {
    if (trackAgent) motion(a.id, state);
  };
  const retryDelays = [2, 4, 8];
  for (let retry = 0; ; retry++) {
    signal?.throwIfAborted();
    let hasText = false;
    try {
      return await askOnce(
        a,
        prompt,
        (text) => {
          hasText = true;
          update(text);
        },
        signal,
        usage,
        status,
        format,
        trace,
        retry,
      );
    } catch (error) {
      signal?.throwIfAborted();
      if (single) throw error;
      if (!(error instanceof ChatError)) throw error;
      if (format && error.code === "unknown") {
        format = undefined;
        update("");
        continue;
      }
      if (hasText && retry < 2 && ["unknown", "timeout"].includes(error.code)) {
        update("");
        await backoff(500, signal);
        continue;
      }
      const seconds = retryDelays[retry];
      if (error.code !== "rate_limit" || seconds === undefined) {
        const { provider, model } = a;
        const message = error.message;
        if (trackAgent)
          set((s) => ({
            chatErrors: {
              ...s.chatErrors,
              [a.uid]: { provider, model, message },
            },
          }));
        log?.(`${a.name} · ${message}`);
        throw error;
      }
      if (hasText) update("");
      status("Thinking");
      log?.(`${a.name} · ${strings.connections.retry(seconds)}`);
      await backoff(seconds * 1000, signal);
    }
  }
}

async function askOnce(
  a: Agent,
  prompt: string,
  update: (s: string) => void,
  signal: AbortSignal | undefined,
  usage: ((i: number, o: number) => void) | undefined,
  status: (state: string) => void,
  format: Format | undefined,
  trace: Trace,
  retry: number,
) {
  const key = providerKey(a.provider);
  if (!key && a.provider !== "Ollama")
    throw new ChatError(
      "invalid_key",
      useOffice.getState().unlocked
        ? strings.connections.notConfigured
        : strings.connections.unlockDescription,
    );
  function unavailable(): never {
    signal?.throwIfAborted();
    throw new ChatError("unknown");
  }
  status("Thinking");
  const system =
    "Your role: " +
    a.role +
    ". " +
    (a.replace
      ? ""
      : instructions(
          catalog.find((p) => p.id === a.packageId),
          format,
          prompt,
        ) + "\n") +
    (a.system.trim() ||
      defaultInstructions.get(a.role.trim().toLowerCase()) ||
      "Help the team complete the requested work and communicate clearly.");
  const finish = traceCall(a, system, prompt, trace, retry);
  let text = "",
    input: number,
    output: number;
  try {
    const r = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        ...a,
        format,
        key: key || "",
        prompt,
        system,
      }),
    }).catch(unavailable);
    if (!r.ok) {
      const body = await r.json().catch(() => null);
      const fallback =
        r.status === 429
          ? "rate_limit"
          : r.status === 408 || r.status === 504
            ? "timeout"
            : "unknown";
      throw new ChatError(body?.error ?? fallback);
    }
    if (!r.body) unavailable();
    const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = "",
      done = false;
    try {
      while (true) {
        const result = await reader.read().catch(unavailable);
        if (result.done) break;
        buf += result.value;
        const lines = buf.split("\n");
        buf = lines.pop()!;
        for (const line of lines) {
          let event;
          try {
            event = JSON.parse(line);
          } catch {
            unavailable();
          }
          if (event?.error) throw new ChatError(event.error);
          if (event?.text) {
            status("Typing");
            text += event.text;
            update(text);
          }
          if (event?.done) {
            done = true;
            input = event.input;
            output = event.output;
            usage?.(input, output);
          }
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if (!text || !done) throw new ChatError("unknown");
    status("Success");
    finish?.(text, input, output, null);
    return text;
  } catch (error) {
    finish?.(
      text,
      input,
      output,
      signal?.aborted
        ? "aborted"
        : error instanceof ChatError
          ? error.code
          : "unknown",
    );
    throw error;
  }
}
