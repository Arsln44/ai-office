import { get, set as save } from "idb-keyval";
import { set, team, motion } from "./store";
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
export async function ask(
  a: Agent,
  prompt: string,
  update: (s: string) => void,
  signal?: AbortSignal,
  usage?: (i: number, o: number) => void,
) {
  if (!has(a) && a.provider !== "Ollama")
    throw Error("Unlock and save a key for " + a.name);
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
  });
  if (!r.ok || !r.body) throw Error("Check model and settings");
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "",
    buf = "",
    done = false;
  while (true) {
    const result = await reader.read();
    if (result.done) break;
    buf += result.value;
    const lines = buf.split("\n");
    buf = lines.pop()!;
    for (const line of lines) {
      const event = JSON.parse(line);
      if (event.error)
        throw Error("Provider failed. Check credentials, service and model.");
      if (event.text) {
        motion(a.id, "Typing");
        text += event.text;
        update(text);
      }
      if (event.done) {
        done = true;
        usage?.(event.input, event.output);
      }
    }
  }
  if (!text || !done) throw Error("Incomplete response");
  motion(a.id, "Success");
  return text;
}
