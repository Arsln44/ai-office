import { create } from "zustand";
export const team = ["Luna", "Milo", "Mochi", "Poppy", "Coco"].map(
  (name, id) => ({
    name,
    id,
    role: ["Orchestrator", "Researcher", "Developer", "Tester", "Reviewer"][id],
    color: ["#ab93ff", "#73b8ff", "#5cd5ad", "#ffa467", "#fb8cb2"][id],
  }),
);
export const useOffice = create(() => ({ team, selected: -1 }));
export const set = useOffice.setState;
