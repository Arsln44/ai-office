"use client";
import { Output, inspect, displayAgent } from "./Output";
import { Editor } from "./Editor";
import { restoreStudio } from "./studio";
import { CouncilPanel } from "./CouncilPanel";
import { room } from "./deliberate";
import "./council.css";
import { restorePolicy } from "./council";
import { useAlerts } from "./Alerts";
import "./mobile.css";
import { Preview } from "./Preview";
import { loadLook } from "./look";
import { Replays } from "./Replays";
import { player } from "./replay";
import { Dialogue } from "./Dialogue";
import { initSettings } from "./checkpoints";

import { Gallery, type Template } from "./Gallery";
import { recruit } from "./roster";
import { formats } from "./schema";
import dynamic from "next/dynamic";
import {
  Boxes,
  ChartNoAxesColumn,
  FolderOpen,
  House,
  Settings2,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Board, Goal } from "./Board";
import { PasswordDialog } from "./Connections";
import { loadCredentialStatus } from "./credentials";
import { start, restore, useRun } from "./engine";
import { Sound } from "./Extras";
import { modelProviders, type ModelProvider } from "./models";
import { Settings } from "./Settings";
import { set, useOffice } from "./store";
import { strings } from "./strings";
import { loadTeam, Team } from "./Team";

import { view } from "./planViewState";
const PlanView = dynamic(() => import("./PlanView"), { ssr: false });
const Files = dynamic(() => import("./Files"), { ssr: false });
const Office = dynamic(() => import("./Office"), { ssr: false });
const tabs = [
  { id: "run", icon: ChartNoAxesColumn },
  { id: "team", icon: UsersRound },
  { id: "files", icon: FolderOpen },
  { id: "settings", icon: Settings2 },
] as const;
type Tab = (typeof tabs)[number]["id"];

function connectedProviders(state: ReturnType<typeof useOffice.getState>) {
  return modelProviders.filter((provider) =>
    provider === "Ollama"
      ? state.ollamaConnected
      : state.savedProviders.includes(provider),
  );
}

function remember(key: string) {
  try {
    localStorage.setItem(key, "true");
  } catch {
    // The checklist can still be used during this session.
  }
}

export default function Home() {
  useAlerts();
  const planOpen = view((s) => s.mode === "open");
  const [tab, setTab] = useState<Tab>("run");
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [started, setStarted] = useState(false);
  const [goal, setGoal] = useState("");
  const [runGoal, setRunGoal] = useState("");
  const [status, setStatus] = useState("");
  const [passwordOpen, showPassword] = useState(false);
  const pendingUnlock = useRef<{
    promise: Promise<boolean>;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const office = useOffice();
  const activeMeeting = room((s) => !!s.current);
  const playback = player((s) => s.active);
  const playingGoal = player((s) => s.title);
  const connected = connectedProviders(office);
  const inspecting = displayAgent((s) => s.id);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (inspecting >= 0) panel.current?.scrollTo(0, 0);
  }, [inspecting]);
  const goalInput = useRef<HTMLInputElement>(null);

  const visit = useCallback((next: Tab) => {
    inspect(-1);
    setTab(next);
    if (next === "team") {
      setReviewed(true);
      remember("checked-team");
    }
  }, []);

  useEffect(() => {
    let active = true;
    let dispose: (() => void) | undefined;
    async function initialize() {
      try {
        await Promise.all([loadTeam(), loadLook(), loadCredentialStatus()]);
        if (!active) return;
        dispose = await restoreStudio();
        initSettings();
        restorePolicy();
        await restore();
        setRunGoal(useRun.getState().goal);
        if (!active) return;
        set({
          winter: localStorage.getItem("winter") !== "false",
          ollamaConnected: localStorage.getItem("ollama-connected") === "true",
        });
        setReviewed(
          (prev) => prev || localStorage.getItem("checked-team") === "true",
        );
        setStarted(localStorage.getItem("started-run") === "true");
        setReady(true);
      } catch {
        if (active) setLoadError(true);
      }
    }
    void initialize();
    const unsubscribeOffice = useOffice.subscribe((state, previous) => {
      if (state.selected >= 0 && state.selected !== previous.selected)
        visit("team");
    });
    const unsubscribeRun = useRun.subscribe((state, previous) => {
      if (state.running && !previous.running) visit("run");
    });
    return () => {
      active = false;
      dispose?.();
      unsubscribeOffice();
      unsubscribeRun();
    };
  }, [visit]);

  useEffect(() => {
    panel.current?.scrollTo(0, 0);
  }, [tab, office.selected]);

  function requestUnlock() {
    if (useOffice.getState().unlocked) return Promise.resolve(true);
    if (pendingUnlock.current) return pendingUnlock.current.promise;
    const { promise, resolve } = Promise.withResolvers<boolean>();
    pendingUnlock.current = { promise, resolve };
    showPassword(true);
    return promise;
  }

  function focusGoal() {
    visit("run");
    const input = goalInput.current;
    if (input?.disabled) visit("settings");
    else input?.focus();
  }

  async function submit(template?: Template) {
    setStatus("");
    const initial = useOffice.getState();
    const providers = [...new Set(initial.team.map((agent) => agent.provider))];
    if (
      !initial.unlocked &&
      providers.some(
        (provider) =>
          provider !== "Ollama" &&
          (initial.legacyKeysLocked ||
            initial.savedProviders.some((saved) => saved === provider)),
      ) &&
      !(await requestUnlock())
    )
      return;
    const available = connectedProviders(useOffice.getState());
    const missing = providers.filter(
      (provider) => !available.includes(provider as ModelProvider),
    );
    if (missing.length) {
      setStatus(strings.run.missing(missing.join(", ")));
      visit("run");
      return;
    }
    const text = template?.goal ?? goal.trim();
    if (!text || useRun.getState().running) return;
    setRunGoal(text);
    setStarted(true);
    remember("started-run");
    void start(text, false, template);
  }

  const app = strings.app;
  const hasConnection = connected.length > 0;
  const canTryRun = hasConnection || office.legacyKeysLocked;
  const openConnections = () => visit("settings");
  return (
    <>
      <header>
        <i>
          <Boxes />
        </i>{" "}
        {app.name}{" "}
        <small>
          <House size={16} /> {app.workspace}
        </small>
        <Replays />
        <Sound />
      </header>
      {activeMeeting && <CouncilPanel />}
      {planOpen && <PlanView />}
      <Editor />
      <main inert={playback}>
        <section>
          <Office />
          <Preview />
          <Dialogue />
          <Goal
            goal={goal}
            write={setGoal}
            submit={() => void submit()}
            connect={openConnections}
            ready={ready}
            connected={canTryRun}
            input={goalInput}
          />
        </section>
        <aside ref={panel} className="sidebar">
          <div className="sidebar-tabs" role="tablist" aria-label={app.sidebar}>
            {tabs.map(({ id, icon: Icon }, index) => (
              <button
                key={id}
                role="tab"
                id={`tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`panel-${id}`}
                tabIndex={tab === id ? 0 : -1}
                onClick={() => visit(id)}
                onKeyDown={(e) => {
                  const positions: Record<string, number> = {
                    ArrowRight: (index + 1) % tabs.length,
                    ArrowLeft: (index + tabs.length - 1) % tabs.length,
                    Home: 0,
                    End: tabs.length - 1,
                  };
                  const position = positions[e.key];
                  if (typeof position !== "number") return;
                  e.preventDefault();
                  const next = tabs[position].id;
                  visit(next);
                  document.getElementById(`tab-${next}`)?.focus();
                }}
              >
                <Icon size={17} aria-hidden="true" /> {app.tabs[id]}
              </button>
            ))}
          </div>
          <Output />
          {loadError && <p role="alert">{strings.connections.loadError}</p>}
          {!!office.credentialConflicts.length && (
            <div className="panel-card migration-notice" role="status">
              <p>
                {strings.connections.migrated(
                  office.credentialConflicts.join(", "),
                )}
              </p>
              <button onClick={() => set({ credentialConflicts: [] })}>
                {strings.common.dismiss}
              </button>
            </div>
          )}
          {tabs.map(({ id }) => (
            <div
              key={id}
              className="sidebar-panel"
              role="tabpanel"
              id={`panel-${id}`}
              aria-labelledby={`tab-${id}`}
              hidden={tab !== id || inspecting >= 0}
            >
              {id === "run" && ready && (
                <>
                  <Gallery
                    choose={async (template) => {
                      if (useRun.getState().running) return;
                      setGoal(template.goal);
                      if (!connected.length) {
                        visit("settings");
                        return;
                      }
                      try {
                        formats.questions.parse(template);
                        await recruit(template.team, connected[0]);
                        await submit(template);
                      } catch {
                        setStatus(
                          "Unable to add the recommended team. Check free desks and saved settings.",
                        );
                      }
                    }}
                  />
                  <Board
                    goal={playback ? playingGoal : runGoal}
                    status={status}
                    steps={[hasConnection, reviewed, started]}
                    actions={[openConnections, () => visit("team"), focusGoal]}
                  />
                </>
              )}
              {id === "team" && (
                <Team
                  ready={ready}
                  connected={connected}
                  openConnections={openConnections}
                  requestUnlock={requestUnlock}
                />
              )}
              {id === "files" && <Files />}
              {id === "settings" && (
                <Settings requestUnlock={requestUnlock} ready={ready} />
              )}
            </div>
          ))}
        </aside>
      </main>
      {passwordOpen && (
        <PasswordDialog
          finish={(ok) => {
            pendingUnlock.current?.resolve(ok);
            pendingUnlock.current = null;
            showPassword(false);
          }}
        />
      )}
    </>
  );
}
