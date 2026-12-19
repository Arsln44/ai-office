export const breakNames = [
  "Coffee",
  "Window",
  "Water",
  "Chat",
  "Host",
  "Lounge",
  "Stretch",
] as const;
export type BreakKind = (typeof breakNames)[number];
export type Indicator =
  | BreakKind
  | "Question"
  | "Plan"
  | "Review"
  | "Summary"
  | "Handoff"
  | "Thinking"
  | "Typing"
  | "Success"
  | "Error"
  | "Speak";
export function indicator(
  question: boolean,
  action: string,
  state: string,
  rest: BreakKind | "",
): Indicator | "" {
  if (question) return "Question";
  if (action === "Plan" || action === "Review" || action === "Summary")
    return action;
  if (action === "Handoff" || state.startsWith("Walking:")) return "Handoff";
  if (
    state === "Thinking" ||
    state === "Typing" ||
    state === "Success" ||
    state === "Error" ||
    state === "Speak"
  )
    return state;
  return state === "Idle" ? rest : "";
}
