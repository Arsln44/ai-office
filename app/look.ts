import { create } from "zustand";
import { get, set } from "idb-keyval";
import themes from "../themes/catalog.json";
export { themes };
export const look = create(() => ({ theme: themes[0] }));
export async function loadLook() {
  const id = await get("office-theme-v1");
  look.setState({ theme: themes.find((t) => t.id === id) ?? themes[0] });
}
export async function changeTheme(id: string) {
  const theme = themes.find((t) => t.id === id);
  if (theme) {
    look.setState({ theme });
    await set("office-theme-v1", id);
  }
}
export const wardrobe = [
  { id: "hat", title: "Beanie", pro: false },
  { id: "glasses", title: "Glasses", pro: false },
  { id: "headphones", title: "Headphones", pro: true },
  { id: "bow", title: "Hair bow", pro: true },
  { id: "scarf", title: "Scarf", pro: true },
  { id: "shirt", title: "Outfit", pro: false },
  { id: "hair", title: "Hair", pro: false },
];
export type Outfit = Record<string, string>;
export const previewTheme = create(() => ({ id: "" }));
