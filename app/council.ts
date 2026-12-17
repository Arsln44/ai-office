import { create } from "zustand";
export const triggers = {
  plan: "Plan review",
  dispute: "Two rejections or contract conflict",
  decision: "Decision requested",
  scope: "Scope change",
  milestone: "Milestone",
  manual: "Call meeting",
};
export type Trigger = keyof typeof triggers;
const initial = {
  limit: 8,
  plan: false,
  dispute: true,
  decision: true,
  scope: true,
  milestone: true,
  manual: true,
};
export const policy = create(() => initial);
export function configure(change: Partial<typeof initial>) {
  const next = { ...policy.getState(), ...change };
  next.limit = Math.max(1, Math.min(24, Math.floor(next.limit) || 8));
  policy.setState(next);
  localStorage.setItem("meeting-policy", JSON.stringify(next));
}
export function restorePolicy() {
  const raw = localStorage.getItem("meeting-policy");
  if (raw) configure(JSON.parse(raw));
}
export function trigger(event: {
  rejections?: number;
  contractConflict?: boolean;
  needs_decision?: unknown;
  milestone?: boolean;
  kind?: Trigger;
}) {
  const kind =
    event.kind ??
    (event.contractConflict || event.rejections === 2
      ? "dispute"
      : event.needs_decision
        ? "decision"
        : event.milestone
          ? "milestone"
          : undefined);
  return kind && policy.getState()[kind] ? kind : undefined;
}
export function allowance(limit: number) {
  let used = 0;
  return {
    take(reserve = 0) {
      if (used + reserve >= limit) return false;
      used++;
      return true;
    },
    get used() {
      return used;
    },
  };
}

// Auto decisions fail closed on missing or material impact assessments.
export function withinMandate(
  kind: Trigger,
  impact?: {
    changesScope: boolean;
    changesBudget: boolean;
    changesDelivery: boolean;
  },
) {
  return (
    !!impact &&
    kind !== "scope" &&
    kind !== "manual" &&
    impact.changesScope === false &&
    impact.changesBudget === false &&
    impact.changesDelivery === false
  );
}
