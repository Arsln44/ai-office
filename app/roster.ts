import catalog from "./catalog.json";
import { set as save } from "idb-keyval";
import { modelForTier, type ModelTier, type ModelProvider } from "./models";
import { set, useOffice } from "./store";
import type { Agent } from "./client";
import { desks } from "./routes";
export const repository = {
  async save(team: Agent[], selected?: number) {
    await save("team", team);
    set({ team, ...(selected === undefined ? {} : { selected }) });
  },
};
export async function recruit(ids: string[], provider?: ModelProvider) {
  const team = [...useOffice.getState().team];
  for (const key of ids) {
    if (team.some((a) => a.packageId === key)) continue;
    const p = catalog.find((x) => x.id === key)!;
    const id = desks.findIndex((_, i) => !team.some((a) => a.id === i));
    if (id < 0) throw Error("Free a desk first");
    const source = provider ?? (team[0].provider as ModelProvider);
    team.push({
      name: p.name,
      id,
      uid: crypto.randomUUID(),
      role: p.role,
      packageId: key,
      replace: false,
      outfit: {},
      system: "",
      color: p.color,
      provider: source,
      model: modelForTier(source, p.tier as ModelTier),
      web: false,
    });
  }
  await repository.save(team, -1);
}
