import { create } from "zustand";
import { get, set } from "idb-keyval";
import {
  activate,
  analyze,
  preset,
  table,
  wallItem,
  type Layout,
  type Piece,
} from "./layoutData";
import { useOffice } from "./store";
import { look, themes, changeTheme, previewTheme } from "./look";
import { useRun } from "./engine";
import { player } from "./replay";
import type { Cell } from "./routes";
type Library = { saved: Layout[]; active: Record<string, string> };
const key = "office-layouts-v1";
const empty: Library = { saved: [], active: {} };
const clean = {
  selected: "",
  past: [] as Layout[],
  future: [] as Layout[],
  fault: "",
  tool: "",
};
export const studio = create(() => ({
  ...clean,
  library: empty,
  draft: null as Layout | null,
  live: null as Layout | null,
}));
const read = studio.getState,
  patch = studio.setState;
export const scene = (s: ReturnType<typeof read>) => s.draft ?? s.live;
export function currentLayout() {
  return scene(read());
}
export function item(kind: string) {
  return currentLayout()?.items.find((i) => i.kind === kind);
}
export function meetingTable() {
  return currentLayout()?.items.find(table);
}
export function defaults(index = 0) {
  return preset(
    read().draft?.theme ?? look.getState().theme.id,
    index,
    Math.max(...useOffice.getState().team.map((a) => a.id + 1)),
  );
}
function sync() {
  const { library } = read(),
    id = look.getState().theme.id;
  const l = library.saved.find(
    (a) => a.theme === id && a.name === library.active[id],
  );
  const live = l && !analyze(l, useOffice.getState().team).error ? l : null;
  activate(live);
  patch({ live });
}
export async function restoreStudio() {
  patch({ library: (await get<Library>(key)) ?? empty });
  sync();
  return look.subscribe(sync);
}
export function editOffice() {
  if (
    useRun.getState().running ||
    player.getState().active ||
    useOffice.getState().demo
  )
    return;
  patch({ ...clean, draft: structuredClone(read().live ?? defaults()) });
}
export function cancel() {
  patch({ ...clean, draft: null });
  previewTheme.setState({ id: "" });
}
export async function commit() {
  const { draft, library } = read();
  if (
    !draft ||
    !draft.name.trim() ||
    analyze(draft, useOffice.getState().team).error
  )
    return;
  const next = {
    saved: [
      ...library.saved.filter(
        (l) => l.theme !== draft.theme || l.name !== draft.name,
      ),
      draft,
    ],
    active: { ...library.active, [draft.theme]: draft.name },
  };
  await set(key, next);
  patch({ library: next });
  if (draft.theme !== look.getState().theme.id) await changeTheme(draft.theme);
  sync();
  cancel();
}
export function modify(change: (d: Layout) => void) {
  const { draft, past } = read();
  if (!draft) return;
  const next = structuredClone(draft);
  change(next);
  patch({
    draft: next,
    past: [...past.slice(-59), draft],
    future: [],
    fault: "",
  });
}
export function undo(redo = false) {
  const { draft, past, future } = read();
  if (!draft) return;
  if (redo && future.length)
    patch({
      draft: future.at(-1),
      past: [...past, draft],
      future: future.slice(0, -1),
    });
  if (!redo && past.length)
    patch({
      draft: past.at(-1),
      future: [...future, draft],
      past: past.slice(0, -1),
    });
}
export function select(id: string) {
  patch({ selected: id, tool: "" });
}
export function assign(id: number, slot: number) {
  modify((d) => {
    for (const o of d.items)
      if (o.slot === slot) o.slot = id;
      else if (o.slot === id) o.slot = slot;
  });
}
export function place([x, z]: Cell, source = read().tool || read().selected) {
  const draft = read().draft;
  if (!draft || !source) return;
  if (source.startsWith("agent:")) {
    const dest = draft.items.find(
      (o) =>
        o.slot !== undefined &&
        Math.abs(o.x - x) <= 1 &&
        Math.abs(o.z - z) <= 1,
    );
    if (dest?.slot !== undefined) assign(Number(source.slice(6)), dest.slot);
    return;
  }
  const old = draft.items.find((o) => o.id === source);
  const o: Piece = old
    ? { ...old }
    : { kind: source, id: crypto.randomUUID(), x, z, r: 0 };
  if (o.kind === "Desk" && !old)
    o.slot = draft.items.filter((v) => v.kind === "Desk").length;
  o.x = x;
  o.z = wallItem(o.kind) ? -6 : z;
  modify((d) => {
    if (old) d.items[d.items.findIndex((t) => t.id === old.id)] = o;
    else d.items.push(o);
  });
  select(o.id);
}
export function remove(o: Piece) {
  const agents = useOffice.getState().team;
  if (o.slot !== undefined && agents.some((a) => a.id === o.slot)) {
    patch({ fault: "Reassign this agent first" });
    return;
  }
  modify((d) => {
    d.items = d.items.filter((i) => i.id !== o.id);
    if (o.slot !== undefined) {
      const last = d.items.find(
        (i) => i.slot === d.items.filter((j) => j.slot !== undefined).length,
      );
      if (last && agents.every((a) => a.id !== last.slot)) last.slot = o.slot;
    }
  });
  select("");
}
export async function switchOffice(id: string) {
  const { draft, live, library } = read();
  if (draft) {
    modify((d) => {
      d.theme = id;
    });
    return;
  }
  if (live && id !== live.theme && !library.active[id]) {
    const copy = {
      ...structuredClone(live),
      theme: id,
      name: "Transferred " + crypto.randomUUID().slice(0, 6),
    };
    const next = {
      saved: [...library.saved, copy],
      active: { ...library.active, [id]: copy.name },
    };
    await set(key, next);
    patch({ library: next });
  }
  await changeTheme(id);
}
export function useVisualTheme() {
  const current = look((s) => s.theme),
    id = previewTheme((s) => s.id),
    draft = studio((s) => s.draft?.theme);
  return themes.find((t) => t.id === (id || draft)) ?? current;
}
