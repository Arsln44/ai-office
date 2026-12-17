import { create } from "zustand";
export const view = create(() => ({
  mode: "room" as "room" | "zoom" | "open",
}));
export const approach = () => view.setState({ mode: "zoom" });
