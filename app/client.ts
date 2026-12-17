import { get, set as save } from "idb-keyval";
import { set, team, motion } from "./store";
import { chatErrorMessages, type ChatErrorCode } from "./chat-errors";
export type Agent = (typeof team)[number];
let key: CryptoKey | undefined, salt: Uint8Array<ArrayBuffer>;
let keys: Record<string, string> = {};
const enc = new TextEncoder();
export const index = (a: Agent) => a.uid + "-" + a.provider;
export function has(a: Agent) {
  return !!keys[index(a)];
}
export function lock() {
  key = undefined;
  keys = {};
  set({ unlocked: false });
}
export async function unlock(password: string) {
  const vault = await get("vault");
  salt = vault?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const raw = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const derived = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  keys = vault
    ? JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: vault.iv },
            derived,
            vault.data,
          ),
        ),
      )
    : {};
  key = derived;
  await persist(keys);
  set({ unlocked: true });
}
async function persist(next: typeof keys) {
  if (!key) throw Error("Unlock first");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(next)),
  );
  await save("vault", { iv, data, salt });
  if (key) keys = next;
}
export async function change(a: Agent, value: string) {
  await persist({ ...keys, [index(a)]: value });
}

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

export async function ask(
  a: Agent,
  prompt: string,
  update: (s: string) => void,
  signal?: AbortSignal,
  usage?: (i: number, o: number) => void,
  log?: (line: string) => void,
) {
  set((s) => ({ chatErrors: { ...s.chatErrors, [a.uid]: undefined } }));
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
      );
    } catch (error) {
      signal?.throwIfAborted();
      if (!(error instanceof ChatError)) throw error;
      const seconds = retryDelays[retry];
      if (error.code !== "rate_limit" || seconds === undefined) {
        const { provider, model } = a;
        const message = error.message;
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
      motion(a.id, "Thinking");
      log?.(`${a.name} · rate limited, retrying in ${seconds} s`);
      await backoff(seconds * 1000, signal);
    }
  }
}

async function askOnce(
  a: Agent,
  prompt: string,
  update: (s: string) => void,
  signal?: AbortSignal,
  usage?: (i: number, o: number) => void,
) {
  if (!has(a) && a.provider !== "Ollama")
    throw new ChatError(
      "invalid_key",
      "Unlock the key vault and save an API key for this agent.",
    );
  function unavailable(): never {
    signal?.throwIfAborted();
    throw new ChatError("unknown");
  }
  motion(a.id, "Thinking");
  const r = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      ...a,
      key: keys[index(a)] || "",
      prompt,
      system: "Your role: " + a.role + ". " + a.system,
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
  let text = "",
    buf = "",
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
          motion(a.id, "Typing");
          text += event.text;
          update(text);
        }
        if (event?.done) {
          done = true;
          usage?.(event.input, event.output);
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (!text || !done) throw new ChatError("unknown");
  motion(a.id, "Success");
  return text;
}
