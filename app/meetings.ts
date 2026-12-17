import { create } from "zustand";
export type Phase = "Plan" | "Review" | "Summary";
export const useMeetings = create(() => ({
  phase: "" as Phase | "",
  cancel: false,
  ids: [] as number[],
  reviews: {} as Record<number, number[]>,
}));
export function meeting(phase: Phase | "", ids: number[] = [], cancel = false) {
  useMeetings.setState({ phase, ids, reviews: {}, cancel });
}
export function review(id: number, ids: number[] = []) {
  useMeetings.setState((s) => {
    const reviews = { ...s.reviews, [id]: ids };
    return {
      reviews,
      phase: "Review",
      ids: [...new Set(Object.values(reviews).flat())],
    };
  });
}

// Keep short streamed phases visible without delaying model requests.
export function presentation() {
  type Snapshot = ReturnType<typeof useMeetings.getState>;
  const pending: Snapshot[] = [];
  let current: Snapshot | undefined,
    elapsed = 0;
  const push = (s: Snapshot) => {
    if (s.phase === "Plan" || s.cancel) {
      pending.length = 0;
      current = undefined;
    }
    const last = pending.at(-1) ?? current;
    if (last && s.phase === last.phase && s.ids.length && last.ids.length) {
      last.ids = s.ids;
      return;
    }
    // Bound lag during large batches of very short model replies.
    if (pending.length > 3) pending.splice(0, pending.length - 1);
    pending.push({ ...s });
  };
  push(useMeetings.getState());
  const unsubscribe = useMeetings.subscribe(push);
  return {
    unsubscribe,
    step(dt: number) {
      elapsed += Math.min(0.15, dt);
      if (!current || elapsed >= (current.ids.length ? 4.3 : 2.6)) {
        if (pending.length) {
          current = pending.shift();
          elapsed = 0;
        }
      }
      return current ?? useMeetings.getState();
    },
  };
}
