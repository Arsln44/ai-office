import { useEffect, useRef, useState } from "react";
import { KeyRound } from "lucide-react";
import { ChatError, testOllama, testProvider } from "./client";
import { lock, providerKey, saveProviderKey, unlock } from "./credentials";
import { logActivity, useRun } from "./engine";
import {
  DEFAULT_OLLAMA_MODEL,
  modelForTier,
  modelIdPattern,
  modelProviders,
  type ModelProvider,
} from "./models";
import { set, useOffice } from "./store";
import { strings } from "./strings";

const copy = strings.connections;
const links: Record<ModelProvider, string> = {
  OpenAI: "https://platform.openai.com/api-keys",
  Anthropic: "https://platform.claude.com/settings/keys",
  Gemini: "https://aistudio.google.com/apikey",
  OpenRouter: "https://openrouter.ai/settings/keys",
  Ollama: "https://ollama.com/download",
};

export type RequestUnlock = () => Promise<boolean>;

export function PasswordDialog({ finish }: { finish: (ok: boolean) => void }) {
  const existing = useOffice((s) => s.passwordExists);
  const dialog = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function close(ok: boolean) {
    dialog.current?.close();
    finish(ok);
  }
  return (
    <dialog
      className="connection-dialog"
      ref={dialog}
      aria-labelledby="password-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close(false);
      }}
    >
      <h2 id="password-title">
        <KeyRound size={20} /> {existing ? copy.unlock : copy.createPassword}
      </h2>
      <p>{existing ? copy.unlockDescription : copy.createDescription}</p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError(false);
          try {
            await unlock(password);
            close(true);
          } catch {
            setError(true);
            setBusy(false);
          }
        }}
      >
        <label>
          {copy.password}
          <input
            type="password"
            autoComplete={existing ? "current-password" : "new-password"}
            value={password}
            autoFocus
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />
        </label>
        {!existing && <p>{copy.passwordHint}</p>}
        {error && <p role="alert">{copy.passwordError}</p>}
        <div className="panel-actions">
          <button type="button" onClick={() => close(false)} disabled={busy}>
            {strings.common.cancel}
          </button>
          <button
            type="submit"
            className="panel-primary"
            disabled={busy || password.length < (existing ? 1 : 8)}
          >
            {busy
              ? strings.common.working
              : existing
                ? copy.unlock
                : copy.createPassword}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function Connections({
  requestUnlock,
  ready,
}: {
  requestUnlock: RequestUnlock;
  ready: boolean;
}) {
  const { unlocked, passwordExists, legacyKeysLocked } = useOffice();
  const running = useRun((s) => s.running);
  return (
    <div className="panel-card">
      <h2>
        <KeyRound size={19} /> {copy.title}
      </h2>
      <p>{copy.description}</p>
      {legacyKeysLocked && <p>{copy.unlockLegacy}</p>}
      {passwordExists && (
        <button
          disabled={running || !ready}
          onClick={() => (unlocked ? lock() : void requestUnlock())}
        >
          {unlocked ? copy.lock : copy.unlock}
        </button>
      )}
      <div className="connection-list">
        {modelProviders.map((provider) => (
          <ConnectionCard
            key={provider}
            provider={provider}
            requestUnlock={requestUnlock}
            disabled={running || !ready}
          />
        ))}
      </div>
    </div>
  );
}

function ConnectionCard({
  provider,
  requestUnlock,
  disabled,
}: {
  provider: ModelProvider;
  requestUnlock: RequestUnlock;
  disabled: boolean;
}) {
  const connected = useOffice((s) =>
    provider === "Ollama"
      ? s.ollamaConnected
      : s.savedProviders.includes(provider),
  );
  const unlocked = useOffice((s) => s.unlocked);
  const [editing, edit] = useState(false);
  const [value, setValue] = useState("");
  const [busy, wait] = useState(false);
  const [result, setResult] = useState<{ message: string; error?: boolean }>();
  const test = useRef<AbortController | null>(null);
  useEffect(() => () => test.current?.abort(), []);

  function setOllama(connected: boolean) {
    try {
      localStorage.setItem("ollama-connected", String(connected));
    } catch {
      // The service can still be used during this session.
    }
    set({ ollamaConnected: connected });
  }

  async function act(action: "save" | "test" | "remove") {
    wait(true);
    setResult(undefined);
    try {
      if (provider !== "Ollama" && !(await requestUnlock())) return;
      if (action === "save" && provider !== "Ollama") {
        await saveProviderKey(provider, value);
        setValue("");
        edit(false);
      } else if (action === "remove") {
        if (provider === "Ollama") setOllama(false);
        else await saveProviderKey(provider, "");
        setResult({ message: copy.removed });
      } else if (action === "test") {
        test.current = new AbortController();
        if (provider === "Ollama") {
          await testOllama(test.current.signal);
          setOllama(true);
        } else {
          if (!providerKey(provider)) {
            setResult({ message: copy.notConfigured, error: true });
            return;
          }
          const model =
            useOffice
              .getState()
              .team.find(
                (a) => a.provider === provider && modelIdPattern.test(a.model),
              )?.model ?? modelForTier(provider, "balanced");
          await testProvider(provider, model, logActivity, test.current.signal);
        }
        setResult({ message: copy.passed });
      }
    } catch (error) {
      if (test.current?.signal.aborted) return;
      if (
        provider === "Ollama" &&
        error instanceof ChatError &&
        error.code === "ollama_offline"
      )
        setOllama(false);
      setResult({
        message:
          error instanceof ChatError
            ? error.message
            : strings.common.storageError,
        error: true,
      });
    } finally {
      test.current = null;
      wait(false);
    }
  }

  const status = result?.error
    ? copy.error
    : !connected
      ? copy.disconnected
      : provider !== "Ollama" && !unlocked
        ? copy.locked
        : copy.connected;
  return (
    <div className="connection-card" role="group" aria-label={provider}>
      <div className="connection-heading">
        <h3>{provider}</h3>
        <span
          className="connection-status"
          data-status={
            result?.error ? "error" : connected ? "connected" : "idle"
          }
        >
          {status}
        </span>
      </div>
      {provider === "Ollama" ? (
        <p>{copy.ollamaHint(DEFAULT_OLLAMA_MODEL)}</p>
      ) : (
        connected && (
          <p className="masked-key">
            {copy.apiKey} <span aria-hidden="true">••••••••</span>
          </p>
        )
      )}
      <a href={links[provider]} target="_blank" rel="noreferrer">
        {provider === "Ollama" ? copy.install : copy.help}
      </a>
      {editing ? (
        <div>
          <label>
            {copy.apiKey}
            <input
              autoComplete="off"
              type="password"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              disabled={busy || disabled}
            />
          </label>
          <div className="panel-actions">
            <button
              disabled={busy || disabled || !value.trim()}
              onClick={() => void act("save")}
            >
              {strings.common.save}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                edit(false);
                setValue("");
              }}
            >
              {strings.common.cancel}
            </button>
          </div>
        </div>
      ) : (
        <div className="panel-actions">
          {provider !== "Ollama" && (
            <button
              disabled={disabled || busy}
              onClick={() => {
                edit(true);
                setResult(undefined);
              }}
            >
              {connected ? copy.replace : copy.connect}
            </button>
          )}
          <button
            disabled={disabled || busy || (!connected && provider !== "Ollama")}
            onClick={() => void act("test")}
          >
            {provider === "Ollama" ? copy.testOllama : copy.test}
          </button>
          <button
            disabled={disabled || busy || !connected}
            onClick={() => void act("remove")}
          >
            {copy.remove}
          </button>
        </div>
      )}
      <p role="status">
        {result?.message || (busy ? strings.common.working : "")}
      </p>
    </div>
  );
}
