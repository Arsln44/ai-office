import { Activity } from "./Activity";
import { Appearance } from "./Appearance";
import { Market } from "./Market";
import { repository } from "./roster";
import { desks } from "./routes";
import catalog from "./catalog.json";
import { get } from "idb-keyval";
import { ChevronLeft, Plus, Smile, UsersRound } from "lucide-react";
import { useState } from "react";
import { ask, ChatError, type Agent } from "./client";
import type { RequestUnlock } from "./Connections";
import { logActivity, useRun } from "./engine";
import {
  isSmallOllamaModel,
  modelForTier,
  modelIdPattern,
  modelProviders,
  modelTiers,
  recommendedModels,
  type ModelProvider,
  type ModelTier,
} from "./models";
import { motion, set, useOffice } from "./store";
import { strings } from "./strings";

const copy = strings.team;
type ConnectionProps = {
  connected: ModelProvider[];
  openConnections: () => void;
};

const saveTeam = repository.save;
export async function loadTeam() {
  const team = await get<Agent[]>("team");
  if (team?.length)
    set({
      team: team.map((a) => ({
        ...a,
        packageId:
          a.packageId ??
          catalog.find(
            (p) =>
              p.role === a.role ||
              (a.role === "Developer" && p.id === "frontend-developer"),
          )?.id ??
          "",
        replace: a.replace ?? false,
      })),
    });
}

function Levels({
  value,
  onChange,
}: {
  value: ModelTier | "";
  onChange: (tier: ModelTier) => void;
}) {
  return (
    <label>
      {copy.tier}
      <select
        value={value}
        onChange={(e) => {
          const tier = modelTiers.find((tier) => tier === e.target.value);
          if (tier) onChange(tier);
        }}
      >
        {!value && (
          <option value="" disabled>
            {copy.specific}
          </option>
        )}
        {modelTiers.map((tier) => (
          <option key={tier} value={tier}>
            {copy.tiers[tier]}
          </option>
        ))}
      </select>
    </label>
  );
}

function ProviderPicker({
  value,
  onChange,
  connected,
}: {
  value: string;
  onChange: (provider: ModelProvider) => void;
  connected: ModelProvider[];
}) {
  const missing = !connected.some((provider) => provider === value);
  return (
    <label>
      {copy.ai}
      <select
        value={value}
        disabled={!connected.length}
        onChange={(e) => {
          const provider = connected.find((item) => item === e.target.value);
          if (provider) onChange(provider);
        }}
      >
        {missing && (
          <option value={value} disabled>
            {value ? copy.disconnected(value) : copy.selectAI}
          </option>
        )}
        {connected.map((provider) => (
          <option key={provider} value={provider}>
            {provider}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Team({
  connected,
  openConnections,
  requestUnlock,
  ready,
}: ConnectionProps & {
  requestUnlock: RequestUnlock;
  ready: boolean;
}) {
  const { team, selected, states } = useOffice();
  const running = useRun((s) => s.running);
  const [picked, pick] = useState<ModelProvider>();
  const [tier, chooseTier] = useState<ModelTier>("balanced");
  const [busy, wait] = useState(false);
  const [message, show] = useState("");
  const provider = picked && connected.includes(picked) ? picked : connected[0];
  const agent = team.find((a) => a.id === selected);
  const free = desks
    .map((_, i) => i)
    .filter((i) => !team.some((a) => a.id === i));

  if (agent)
    return (
      <Editor
        key={agent.uid}
        agent={agent}
        free={free}
        connected={connected}
        openConnections={openConnections}
        requestUnlock={requestUnlock}
        disabled={!ready || running}
      />
    );

  async function update(add: boolean) {
    show("");
    wait(true);
    try {
      if (add && free.length) {
        const id = free[0];
        const original = team[0];
        const available =
          connected.find((provider) => provider === original.provider) ??
          connected[0];
        const newAgent = {
          ...original,
          uid: crypto.randomUUID(),
          id,
          name: copy.newAgent,
          outfit: {},
          role: copy.assistant,
          packageId: "",
          replace: false,
          system: "",
          color: "#88ccff",
          ...(available && available !== original.provider
            ? {
                provider: available,
                model: modelForTier(available, "balanced"),
                web: false,
              }
            : {}),
        };
        await saveTeam([...team, newAgent], id);
      } else if (!add && provider) {
        await saveTeam(
          team.map((a) => ({
            ...a,
            provider,
            model: modelForTier(provider, tier),
            web: provider !== "Ollama" && a.provider === provider && a.web,
          })),
        );
        show(copy.applied);
      }
    } catch {
      show(strings.common.storageError);
    } finally {
      wait(false);
    }
  }

  return (
    <>
      <div className="panel-card">
        <h2>
          <UsersRound size={20} /> {copy.title} <small>{team.length}</small>
        </h2>
        <Market disabled={running || busy || !ready} provider={provider} />
        {running && <p>{copy.editAfterRun}</p>}
        <details>
          <summary>{copy.apply}</summary>
          <p>{copy.applyHint}</p>
          {provider ? (
            <fieldset disabled={running || busy || !ready}>
              <ProviderPicker
                value={provider}
                onChange={pick}
                connected={connected}
              />
              <Levels value={tier} onChange={chooseTier} />
              <button onClick={() => void update(false)}>{copy.apply}</button>
            </fieldset>
          ) : (
            <button onClick={openConnections}>
              {strings.common.connectFirst}
            </button>
          )}
        </details>
        <p role="status">{message}</p>
      </div>
      {team.map((a) => (
        <button
          className="team-card"
          key={a.uid}
          onClick={() => set({ selected: a.id })}
        >
          <b aria-hidden="true" style={{ background: a.color }}>
            <Smile aria-hidden size={20} />
          </b>
          <span>
            {a.name}
            <span className="team-card-role">
              {a.role} · {a.provider}
            </span>
          </span>
          <small>{states[a.id]?.split(":")[0] || copy.idle}</small>
        </button>
      ))}
      {!!free.length && (
        <button
          disabled={running || busy || !ready}
          onClick={() => void update(true)}
        >
          <Plus size={16} /> {copy.add}
        </button>
      )}
    </>
  );
}

function Editor({
  agent,
  free,
  connected,
  openConnections,
  requestUnlock,
  disabled,
}: ConnectionProps & {
  agent: Agent;
  free: number[];
  requestUnlock: RequestUnlock;
  disabled: boolean;
}) {
  const [draft, setDraft] = useState(agent);
  const [custom, chooseCustom] = useState(false);
  const [prompt, write] = useState("");
  const [reply, show] = useState("");
  const [busy, wait] = useState(false);
  const failure = useOffice((s) => s.chatErrors[agent.uid]);
  const provider = modelProviders.find(
    (provider) => provider === draft.provider,
  );
  const models = provider ? recommendedModels[provider] : [];
  const model = models.find(({ id }) => id === draft.model);
  const customModel = custom || !model;
  const invalidModel = !modelIdPattern.test(draft.model);
  const available = !!provider && connected.includes(provider);
  const chatError =
    failure?.provider === draft.provider && failure.model === draft.model
      ? failure.message
      : "";

  function edit(patch: Partial<Agent>) {
    show("");
    setDraft((a) => ({ ...a, ...patch }));
  }

  async function act(action: "save" | "test" | "send" | "remove") {
    if (action === "remove" && !confirm(copy.confirmRemove(agent.name))) return;
    wait(true);
    show("");
    try {
      const current = useOffice.getState().team;
      if (action === "remove") {
        await saveTeam(
          current.filter((a) => a.uid !== agent.uid),
          -1,
        );
        return;
      }
      if (invalidModel) return;
      if (
        action !== "save" &&
        provider !== "Ollama" &&
        !(await requestUnlock())
      )
        return;
      if (draft.id !== agent.id && current.some((a) => a.id === draft.id))
        return;
      await saveTeam(
        current.map((a) => (a.uid === draft.uid ? draft : a)),
        draft.id,
      );
      if (action === "save") show(strings.common.saved);
      else
        await ask(
          draft,
          action === "test" ? "Reply OK" : prompt,
          show,
          undefined,
          undefined,
          logActivity,
          undefined,
          false,
          { purpose: action === "test" ? "connection-test" : "chat" },
        );
    } catch (error) {
      show(
        error instanceof ChatError
          ? error.message
          : strings.common.storageError,
      );
      if (error instanceof ChatError) motion(draft.id, "Error");
    } finally {
      wait(false);
    }
  }

  return (
    <>
      <button onClick={() => set({ selected: -1 })}>
        <ChevronLeft size={16} /> {copy.back}
      </button>
      <div className="panel-card">
        <h2>{agent.name}</h2>
        <Activity agent={agent} unlock={requestUnlock} />
        {!available && (
          <button onClick={openConnections}>
            {strings.common.connectFirst}
          </button>
        )}
        <fieldset disabled={busy || disabled}>
          {(["name", "role", "color"] as const).map((field) => (
            <label key={field}>
              {copy.fields[field]}
              <input
                type={field === "color" ? "color" : "text"}
                value={draft[field]}
                onChange={(e) => edit({ [field]: e.target.value })}
              />
            </label>
          ))}
          <ProviderPicker
            value={draft.provider}
            connected={connected}
            onChange={(next) => {
              chooseCustom(false);
              edit({
                provider: next,
                model: modelForTier(next, "balanced"),
                web: false,
              });
            }}
          />
          {provider && (
            <Levels
              value={customModel ? "" : model.tier}
              onChange={(tier) => {
                chooseCustom(false);
                edit({ model: modelForTier(provider, tier) });
              }}
            />
          )}
          {draft.model && <p className="model-id">{draft.model}</p>}
          {draft.provider === "Ollama" && isSmallOllamaModel(draft.model) && (
            <p>{copy.smallModel}</p>
          )}
          <label>
            {draft.packageId && !draft.replace
              ? "Additional instructions"
              : copy.system}
            <textarea
              value={draft.system}
              onChange={(e) => edit({ system: e.target.value })}
            />
          </label>
          <Appearance agent={draft} edit={edit} />
          <details>
            <summary>{copy.advanced}</summary>
            <label>
              {copy.model}
              <select
                value={customModel ? "" : draft.model}
                onChange={(e) => {
                  chooseCustom(!e.target.value);
                  if (e.target.value) edit({ model: e.target.value });
                }}
              >
                {models.map(({ id, description }) => (
                  <option key={id} value={id}>
                    {id} — {description}
                  </option>
                ))}
                <option value="">{copy.custom}</option>
              </select>
            </label>
            {customModel && (
              <label>
                {copy.customId}
                <input
                  value={draft.model}
                  aria-invalid={invalidModel}
                  aria-describedby={invalidModel ? "invalid-model" : undefined}
                  onChange={(e) => edit({ model: e.target.value })}
                />
              </label>
            )}
            {invalidModel && <p id="invalid-model">{copy.invalidId}</p>}
            {draft.packageId && (
              <>
                <label>
                  <input
                    type="checkbox"
                    checked={draft.replace}
                    onChange={(e) => edit({ replace: e.target.checked })}
                  />{" "}
                  Replace built-in package (keeping it is recommended)
                </label>
                <button
                  type="button"
                  onClick={() => edit({ replace: false, system: "" })}
                >
                  Restore defaults
                </button>
              </>
            )}
            {draft.provider !== "Ollama" && (
              <label>
                <input
                  type="checkbox"
                  checked={draft.web}
                  onChange={(e) => edit({ web: e.target.checked })}
                />{" "}
                {copy.web}
              </label>
            )}
            <label>
              {copy.desk}
              <select
                value={draft.id}
                onChange={(e) => edit({ id: +e.target.value })}
              >
                {[agent.id, ...free].map((id) => (
                  <option key={id} value={id}>
                    {id + 1}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={useOffice.getState().team.length === 1}
              onClick={() => void act("remove")}
            >
              {copy.remove}
            </button>
          </details>
          <div className="panel-actions">
            <button disabled={invalidModel} onClick={() => void act("save")}>
              {strings.common.save}
            </button>
            <button
              disabled={invalidModel || !available}
              onClick={() => void act("test")}
            >
              {copy.test}
            </button>
          </div>
          <label>
            {copy.message}
            <textarea value={prompt} onChange={(e) => write(e.target.value)} />
          </label>
          <button
            disabled={!prompt.trim() || invalidModel || !available}
            onClick={() => void act("send")}
          >
            {copy.send}
          </button>
        </fieldset>
        <article aria-live="polite">
          {reply || (busy ? strings.common.working : chatError)}
        </article>
      </div>
    </>
  );
}
