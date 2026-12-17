import { get, set as save } from "idb-keyval";
import { modelProviders, type ModelProvider } from "./models";
import { set } from "./store";

export type CloudProvider = Exclude<ModelProvider, "Ollama">;
const cloudProviders = modelProviders.filter((p) => p !== "Ollama");
type Credentials = Partial<Record<CloudProvider, string>>;
type Payload = { version: 2; credentials: Credentials };
type Vault = {
  salt: Uint8Array<ArrayBuffer>;
  iv: Uint8Array<ArrayBuffer>;
  data: ArrayBuffer;
  providers?: CloudProvider[];
};

const enc = new TextEncoder();
let session:
  { key: CryptoKey; salt: Vault["salt"]; keys: Credentials } | undefined;
let writes = Promise.resolve();

export function migrateLegacyKeys(legacy: Record<string, unknown>) {
  const credentials: Credentials = {};
  const conflicts = new Set<CloudProvider>();
  for (const [slot, value] of Object.entries(legacy)) {
    const provider = cloudProviders.find((p) => slot.endsWith(`-${p}`));
    if (!provider || typeof value !== "string" || !value.trim()) continue;
    if (credentials[provider] && credentials[provider] !== value)
      conflicts.add(provider);
    // The old format has no timestamps. Iteration preserves slot insertion
    // order, but cannot tell when an existing slot was last overwritten.
    credentials[provider] = value;
  }
  return { credentials, conflicts: [...conflicts] };
}

function savedProviders(keys: Credentials) {
  return cloudProviders.filter((p) => !!keys[p]);
}

export async function loadCredentialStatus() {
  const vault = await get<Vault>("vault");
  set({
    passwordExists: !!vault,
    savedProviders: cloudProviders.filter((p) => vault?.providers?.includes(p)),
    legacyKeysLocked: !!vault && !vault.providers,
  });
}

export function providerKey(provider: string) {
  const cloud = cloudProviders.find((p) => p === provider);
  return cloud ? session?.keys[cloud] : undefined;
}

export function lock() {
  session = undefined;
  set({ unlocked: false });
}

export async function unlock(password: string) {
  await writes;
  const vault = await get<Vault>("vault");
  const salt = vault?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const raw = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    raw,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const payload = vault
    ? (JSON.parse(
        new TextDecoder().decode(
          await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: vault.iv },
            key,
            vault.data,
          ),
        ),
      ) as Payload | Record<string, unknown>)
    : undefined;
  const migrated =
    payload && payload.version !== 2
      ? migrateLegacyKeys(payload as Record<string, unknown>)
      : undefined;
  const keys =
    migrated?.credentials ??
    (payload as Payload | undefined)?.credentials ??
    {};
  const next = { key, salt, keys };
  if (!vault || migrated) await persist(next);
  session = next;
  set({
    unlocked: true,
    passwordExists: true,
    legacyKeysLocked: false,
    savedProviders: savedProviders(keys),
    ...(migrated?.conflicts.length
      ? { credentialConflicts: migrated.conflicts }
      : {}),
  });
}

async function persist({ key, salt, keys }: NonNullable<typeof session>) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const payload: Payload = { version: 2, credentials: keys };
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(JSON.stringify(payload)),
  );
  await save("vault", {
    iv,
    data,
    salt,
    providers: savedProviders(keys),
  } satisfies Vault);
}

export function saveProviderKey(provider: CloudProvider, value: string) {
  const current = session;
  const write = writes.then(async () => {
    if (!current || session !== current) throw new Error();
    const keys = { ...current.keys };
    if (value.trim()) keys[provider] = value.trim();
    else delete keys[provider];
    await persist({ ...current, keys });
    if (session === current) current.keys = keys;
    set({ savedProviders: savedProviders(keys) });
  });
  writes = write.catch(() => {});
  return write;
}
