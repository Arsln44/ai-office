import type { Outfit } from "./look";
import { create } from "zustand";
import { DEFAULT_OLLAMA_MODEL } from "./models";
import type { CloudProvider } from "./credentials";
export const team = ["Luna", "Milo", "Mochi", "Poppy", "Coco"].map(
  (name, id) => ({
    name,
    uid: String(id),
    provider: "Ollama",
    model: DEFAULT_OLLAMA_MODEL,
    system: "",
    replace: false,
    outfit: {} as Outfit,
    packageId: [
      "orchestrator",
      "researcher",
      "frontend-developer",
      "tester",
      "reviewer",
    ][id],
    web: false,
    id,
    role: ["Orchestrator", "Researcher", "Developer", "Tester", "Reviewer"][id],
    color: ["#89929c", "#465c77", "#879681", "#c2ae98", "#c692a0"][id],
  }),
);
export const useOffice = create(() => ({
  team,
  selected: -1,
  states: {} as Record<number, string>,
  chatErrors: {} as Record<
    string,
    { provider: string; model: string; message: string } | undefined
  >,
  demo: false,
  winter: true,
  unlocked: false,
  passwordExists: false,
  legacyKeysLocked: false,
  savedProviders: [] as CloudProvider[],
  credentialConflicts: [] as CloudProvider[],
  ollamaConnected: false,
}));
export const set = useOffice.setState;
export function motion(id: number, state: string) {
  set((s) => ({ states: { ...s.states, [id]: state } }));
}
let timer: ReturnType<typeof setInterval>;
export function demo() {
  clearInterval(timer);
  if (useOffice.getState().demo) return set({ demo: false, states: {} });
  let n = 0;
  function tick() {
    set((s) => ({
      demo: true,
      states: Object.fromEntries(
        s.team.map((a, i) => [
          a.id,
          [
            "Thinking",
            "Typing",
            "Walking:" + s.team[(i + 1) % s.team.length].id,
            "Success",
            "Idle",
          ][(i + n) % 5],
        ]),
      ),
    }));
    n++;
  }
  tick();
  timer = setInterval(tick, 3000);
}
