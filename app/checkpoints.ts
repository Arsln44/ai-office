import { create } from "zustand";
import type { Agent } from "./client";
import { formats, json } from "./schema";
import { motion } from "./store";
import { z } from "zod";
type Question = z.infer<typeof formats.questions>["questions"][number];
export type Brief = {
  decisions?: { title: string; text: string; path: string }[];
  questions?: Question[];
  answers: { question: string; answer: string }[];
  summary: string;
  research: string;
  approved: string[];
  plan: string;
  changes: string[];
};
export const blank = (): Brief => ({
  answers: [],
  summary: "",
  research: "",
  approved: [],
  plan: "",
  changes: [],
});
export const settings = create(() => ({
  auto: false,
  discover: true,
  confirm: true,
  deliver: true,
}));
export function initSettings() {
  for (const key of Object.keys(settings.getState()))
    settings.setState({
      [key]:
        localStorage.getItem(key) !== null
          ? localStorage.getItem(key) === "true"
          : key !== "auto",
    });
}
export type Card = {
  agent: Agent;
  text: string;
  kind: "ask" | "summary" | "plan" | "final" | "decision" | "typing";
  question?: Question;
  index?: number;
  total?: number;
  previous?: string;
  history?: Brief["answers"];
};
export const chat = create(() => ({
  card: null as Card | null,
  mini: false,
  reply: null as null | { value: string },
  send: (_value: string, _action?: string) => {
    void _value;
    void _action;
  },
}));
export function close() {
  const a = chat.getState().card?.agent;
  if (a) motion(a.id, "Idle");
  chat.setState({ card: null, mini: false });
}
export function show(card: Card) {
  motion(card.agent.id, "Speak");
  chat.setState({ card });
}
export function wait(card: Card, signal: AbortSignal) {
  signal.throwIfAborted();
  return new Promise<{ value: string; action: string }>((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    show(card);
    chat.setState({
      send: (value, action = "next") => {
        signal.removeEventListener("abort", abort);
        chat.setState({ reply: { value: value || action } });
        resolve({ value, action });
      },
    });
  });
}
export function message(raw: string) {
  return formats.message.parse(json(raw)).message;
}
export function preview(raw: string) {
  const text = raw.match(/"message"\s*:\s*"((?:\\.|[^"\\])*)/)?.[1] ?? "";
  try {
    return JSON.parse('"' + text + '"') as string;
  } catch {
    return "";
  }
}
