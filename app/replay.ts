import { create } from "zustand";
import { createStore, values, set as put, del } from "idb-keyval";
import { chat, type Card, blank } from "./checkpoints";
import { useRun, patch } from "./engine";
import { useOffice, set, team, demo } from "./store";
import { meeting, useMeetings } from "./meetings";
import { useProjects, type Project } from "./projects";
import { preview } from "./previewEngine";
import examples from "../demos/samples.json";
type Run = ReturnType<typeof useRun.getState>;
type Cast = typeof team;
type Event = {
  at: number;
  run?: Partial<
    Pick<Run, "goal" | "tasks" | "logs" | "usage" | "brief" | "report">
  >;
  states?: Record<number, string>;
  meeting?: ReturnType<typeof useMeetings.getState>;
  card?: Card | null;
  project?: Project;
  reply?: string;
};
export type Tape = {
  id: string;
  version: 1;
  title: string;
  cast: Cast;
  events: Event[];
};
const store = () => createStore("office-recordings", "tapes");
export const library = {
  list: () => values<Tape>(store()),
  save: (t: Tape) => put(t.id, t, store()),
  remove: (id: string) => del(id, store()),
};
export const player = create(() => ({
  active: false,
  speed: 1,
  paused: false,
  title: "",
  time: 0,
  end: 0,
  reply: "",
  error: "",
}));
function publicAgent(a: Cast[number]) {
  const { name, id, uid, role, color, packageId } = a;
  return {
    name,
    id,
    uid,
    role,
    color,
    packageId,
    replace: false,
    outfit: a.outfit ?? {},
    provider: "",
    model: "",
    system: "",
    web: false,
  };
}
let tape: Tape | null = null,
  epoch = 0;
export function capture() {
  const push = (data: Omit<Event, "at">) => {
    if (!tape || player.getState().active) return;
    const at = Date.now() - epoch;
    const last = tape.events.at(-1);
    if (last?.run && data.run && at - last.at < 100) {
      last.run = structuredClone(data.run);
      return;
    }
    tape.events.push({ at, ...structuredClone(data) });
  };
  const listeners = [
    useRun.subscribe((s, prev) => {
      if (player.getState().active) return;
      if (s.running && !prev.running) {
        epoch = Date.now();
        tape = {
          id: crypto.randomUUID(),
          version: 1,
          title: s.goal,
          cast: useOffice.getState().team.map(publicAgent),
          events: [],
        };
      }
      const { goal, tasks, logs, usage, brief, report } = s;
      push({ run: { goal, tasks, logs, usage, brief, report } });
      if (tape && !s.running && prev.running) {
        const snapshot = tape;
        tape = null;
        library
          .save(snapshot)
          .catch(() =>
            player.setState({ error: "Recording could not be saved" }),
          );
      }
    }),
    useOffice.subscribe((s, prev) => {
      if (s.states !== prev.states) push({ states: s.states });
    }),
    useMeetings.subscribe((meeting) => push({ meeting })),
    chat.subscribe(({ card, reply }, prev) => {
      if (reply && prev.reply !== reply) answer(reply.value);
      if (card !== prev.card)
        push({
          card: card ? { ...card, agent: publicAgent(card.agent) } : null,
        });
    }),
    useProjects.subscribe(({ current }, prev) => {
      if (current && current !== prev.current) push({ project: current });
    }),
  ];
  return () => listeners.forEach((off) => off());
}
export function answer(value: string) {
  if (tape) tape.events.push({ at: Date.now() - epoch, reply: value });
}
let restore = () => {};
export function finish() {
  restore();
  restore = () => {};
}
export function play(t: Tape) {
  if (useRun.getState().running || player.getState().active) return;
  if (useOffice.getState().demo) demo();
  const office = useOffice.getState(),
    run = useRun.getState(),
    project = useProjects.getState().current;
  player.setState({
    active: true,
    time: 0,
    paused: false,
    title: t.title,
    reply: "",
    end: (t.events.at(-1)?.at ?? 0) + 3500,
  });
  set({ team: t.cast, selected: -1, states: {} });
  patch({
    goal: t.title,
    brief: blank(),
    tasks: [],
    report: "",
    logs: [],
    usage: [],
    resumable: false,
  });
  useProjects.setState({ current: null });
  meeting("", [], true);
  let i = 0,
    prev = performance.now(),
    replyUntil = 0;
  function step() {
    const now = performance.now(),
      s = player.getState(),
      time = s.time + (s.paused ? 0 : (now - prev) * s.speed);
    prev = now;
    if (s.paused) return;
    if (s.reply && time > replyUntil) player.setState({ reply: "" });
    while (i < t.events.length && t.events[i].at <= time) {
      const e = t.events[i++];
      if (e.states) set({ states: e.states });
      if (e.meeting) useMeetings.setState(e.meeting);
      if (e.run) patch(e.run);
      if (e.project)
        useProjects.setState({
          current: {
            ...e.project,
            history: e.project.history.map((h, i, all) =>
              i === all.length - 1 ? { ...h, time: Date.now() } : h,
            ),
          },
        });
      if ("card" in e) chat.setState({ card: e.card, mini: false });
      if (e.reply) {
        player.setState({ reply: e.reply });
        replyUntil = time + 2400;
      }
    }
    player.setState({ time: Math.min(time, s.end), paused: time >= s.end });
  }
  const timer = setInterval(step, 70);
  restore = () => {
    clearInterval(timer);
    chat.setState({ card: null, mini: false });
    meeting("", [], true);
    preview.setState({ open: false });
    useProjects.setState({ current: project });
    patch(run);
    set({ team: office.team, states: {}, selected: office.selected });
    player.setState({ active: false, reply: "" });
  };
  step();
}
export const samples: Tape[] = examples.map((sample) => {
  const events: Event[] = sample.events.map((item) => {
    const a = team[item.agent];
    const completed = item.status === 3;
    return {
      at: item.at,
      states: { [a.id]: item.motion },
      reply: item.reply,
      card: item.message
        ? {
            agent: a,
            kind: completed ? "final" : "decision",
            text: item.message,
          }
        : null,
      run: {
        tasks: item.task
          ? [
              {
                id: 0,
                stage: "Delivery",
                task: item.task,
                agent: 2,
                role: team[2].role,
                deps: [],
                status: item.status,
                output: item.file?.content ?? "",
              },
            ]
          : [],
        report: completed ? item.message : "",
        logs: [a.name + " · " + (item.message || item.task)],
      },
      project: item.file
        ? {
            id: sample.id,
            goal: sample.title,
            time: 0,
            history: [
              {
                ...item.file,
                author: team[2].name,
                uid: team[2].uid,
                time: 0,
                task: 0,
              },
            ],
          }
        : undefined,
    };
  });
  return { id: sample.id, version: 1, title: sample.title, cast: team, events };
});
