import { useEffect, useState } from "react";
import { useOffice, set, motion } from "./store";
import {
  ask,
  has,
  change,
  lock,
  unlock,
  ChatError,
  type Agent,
} from "./client";
import { logActivity } from "./engine";
import {
  isSmallOllamaModel,
  modelIdPattern,
  modelProviders,
  recommendedModels,
} from "./models";
import { get, set as save } from "idb-keyval";
export function Settings() {
  const { team, selected, unlocked } = useOffice();
  const winter = useOffice((s) => s.winter);
  const [pw, password] = useState(""),
    [error, msg] = useState("");
  useEffect(() => {
    set({ winter: localStorage.getItem("winter") !== "false" });
    get("team").then((team) => {
      if (team) set({ team });
    });
  }, []);
  const a = team.find((x) => x.id === selected);
  const free = [0, 1, 2, 3, 4, 5].filter((i) => !team.some((x) => x.id === i));
  return (
    <>
      <details>
        <summary>Office settings</summary>
        <label>
          <input
            type="checkbox"
            checked={winter}
            onChange={(e) => {
              set({ winter: e.target.checked });
              localStorage.setItem("winter", String(e.target.checked));
            }}
          />{" "}
          Winter scenery
        </label>
      </details>
      <details>
        <summary>{unlocked ? "🔓 Vault open" : "🔒 Key vault"}</summary>
        {unlocked ? (
          <button onClick={lock}>Lock vault</button>
        ) : (
          <>
            <input
              type="password"
              placeholder="Create / unlock · 8+ characters"
              value={pw}
              onChange={(e) => password(e.target.value)}
            />
            <button
              disabled={pw.length < 8}
              onClick={async () => {
                try {
                  await unlock(pw);
                  password("");
                  msg("");
                } catch {
                  msg("Wrong password or storage unavailable");
                }
              }}
            >
              Create / unlock
            </button>
            {error}
          </>
        )}
      </details>
      {a ? (
        <Editor key={a.id + String(unlocked)} a={a} free={free} />
      ) : (
        free.length > 0 && (
          <button
            onClick={() => {
              const id = free[0];
              set({
                team: [
                  ...team,
                  {
                    ...team[0],
                    uid: crypto.randomUUID(),
                    id,
                    name: "New agent",
                    role: "Assistant",
                    system: "",
                    color: "#88ccff",
                  },
                ],
                selected: id,
              });
            }}
          >
            ＋ Add agent
          </button>
        )
      )}
    </>
  );
}
function Editor({ a, free }: { a: Agent; free: number[] }) {
  const { team, unlocked } = useOffice();
  const failure = useOffice((s) => s.chatErrors[a.uid]);
  const chatError =
    failure?.provider === a.provider && failure.model === a.model
      ? failure.message
      : "";
  const [key, secret] = useState(""),
    [reply, show] = useState(""),
    [prompt, write] = useState(""),
    [busy, wait] = useState(false),
    [custom, chooseCustom] = useState(false);
  const provider = modelProviders.find((p) => p === a.provider);
  const models = provider ? recommendedModels[provider] : [];
  const customModel = custom || !models.some(({ id }) => id === a.model);
  const invalidModel = !modelIdPattern.test(a.model);
  function edit(patch: Partial<Agent>) {
    set({ team: team.map((x) => (x === a ? { ...a, ...patch } : x)) });
  }
  async function run(action: string) {
    if (invalidModel) return;
    wait(true);
    show("");
    try {
      if (key && a.provider !== "Ollama") {
        await change(a, key);
        secret("");
      }
      await save("team", team);
      if (action) await ask(a, action, show, undefined, undefined, logActivity);
      else show("Saved");
    } catch (e) {
      show(
        e instanceof ChatError
          ? e.message
          : "Could not save agent settings. Check the key vault and browser storage.",
      );
      motion(a.id, "Error");
    } finally {
      wait(false);
    }
  }
  return (
    <fieldset disabled={busy}>
      <button onClick={() => set({ selected: -1 })}>← Back to team</button>
      {(["name", "role", "color"] as const).map((field) => (
        <label key={field}>
          {field}
          <input
            type={field === "color" ? "color" : "text"}
            value={a[field]}
            onChange={(e) => edit({ [field]: e.target.value })}
          />
        </label>
      ))}
      <label>
        Desk
        <select
          value={a.id}
          onChange={async (e) => {
            const id = +e.target.value;
            const next = team.map((x) => (x === a ? { ...a, id } : x));
            await save("team", next);
            set({ team: next, selected: id });
          }}
        >
          {[a.id, ...free].map((i) => (
            <option key={i} value={i}>
              {i + 1}
            </option>
          ))}
        </select>
      </label>
      <label>
        Provider
        <select
          value={a.provider}
          onChange={(e) => {
            const next = modelProviders.find((p) => p === e.target.value);
            if (!next) return;
            secret("");
            show("");
            chooseCustom(false);
            edit({
              provider: next,
              model: recommendedModels[next][0].id,
              web: false,
            });
          }}
        >
          {modelProviders.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        Model
        <select
          value={customModel ? "" : a.model}
          onChange={(e) => {
            const model = e.target.value;
            chooseCustom(!model);
            if (model) {
              show("");
              edit({ model });
            }
          }}
        >
          {models.map(({ id, description }) => (
            <option key={id} value={id}>
              {id} — {description}
            </option>
          ))}
          <option value="">Custom…</option>
        </select>
      </label>
      {customModel && (
        <label>
          Custom model ID
          <input
            type="text"
            value={a.model}
            aria-invalid={invalidModel}
            aria-describedby={invalidModel ? "custom-model-error" : undefined}
            onChange={(e) => {
              show("");
              edit({ model: e.target.value });
            }}
          />
        </label>
      )}
      {invalidModel && (
        <p id="custom-model-error">
          <small>
            Enter a model ID using only letters, numbers, _, ., :, /, or -.
          </small>
        </p>
      )}
      {a.provider === "Ollama" && isSmallOllamaModel(a.model) && (
        <p>
          <small>Small models may struggle with planning and reviews.</small>
        </p>
      )}
      {a.provider !== "Ollama" && (
        <>
          <input
            type="password"
            autoComplete="off"
            disabled={!unlocked}
            placeholder={
              !unlocked ? "Unlock vault above" : has(a) ? "••••••••" : "API key"
            }
            value={key}
            onChange={(e) => secret(e.target.value)}
          />
          <label>
            <input
              type="checkbox"
              checked={a.web}
              onChange={(e) => edit({ web: e.target.checked })}
            />{" "}
            Web search
          </label>
        </>
      )}
      <textarea
        placeholder="System prompt"
        value={a.system}
        onChange={(e) => edit({ system: e.target.value })}
      />
      <button disabled={invalidModel} onClick={() => run("")}>
        Save
      </button>
      <button disabled={invalidModel} onClick={() => run("Reply OK")}>
        Test connection
      </button>
      <textarea
        placeholder="Message agent"
        value={prompt}
        onChange={(e) => write(e.target.value)}
      />
      <button disabled={!prompt || invalidModel} onClick={() => run(prompt)}>
        Send
      </button>
      <article aria-live="polite">
        {reply || (busy ? "Connecting…" : chatError)}
      </article>
      <button
        disabled={team.length === 1}
        onClick={async () => {
          if (!confirm("Remove " + a.name + "?")) return;
          const next = team.filter((x) => x !== a);
          await save("team", next);
          set({ team: next, selected: -1 });
        }}
      >
        Remove agent
      </button>
    </fieldset>
  );
}
