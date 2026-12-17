import type { Brief } from "./checkpoints";
import { create } from "zustand";
import { createStore, get, keys, set, update } from "idb-keyval";
import { z } from "zod";
import type { Agent } from "./client";

type Revision = {
  path: string;
  content: string;
  author: string;
  uid: string;
  time: number;
  task: number;
};
export type Project = {
  id: string;
  brief?: Brief;
  goal: string;
  time: number;
  history: Revision[];
};
const store = () => createStore("ai-office-projects", "runs");
export const useProjects = create(() => ({ current: null as Project | null }));
export async function begin(goal: string) {
  const project: Project = {
    id: crypto.randomUUID(),
    goal,
    time: Date.now(),
    history: [],
  };
  await set(project.id, project, store());
  useProjects.setState({ current: project });
  return project.id;
}
export async function runs() {
  return keys<string>(store());
}
export async function load(id: string) {
  return get<Project>(id, store());
}
export function latest(project: Project) {
  return new Map(project.history.map((f) => [f.path, f]));
}
const pathSchema = z
  .string()
  .min(1)
  .max(240)
  .refine((path) =>
    path
      .split("/")
      .every(
        (part) =>
          !!part &&
          !/[\\:*?"<>|\p{Cc}]/u.test(part) &&
          !/[. ]$/.test(part) &&
          !/^(__proto__|constructor|prototype|\.git|con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(
            part,
          ),
      ),
  );
const files = z
  .array(z.object({ path: pathSchema, content: z.string().max(250000) }))
  .min(1)
  .max(60);
export const fileInstructions =
  'When producing or modifying project files append a fenced block starting with ```files on its own line, then a JSON array [{"path":"src/example.py","content":"complete UTF-8 text with escaped newlines"}], then closing ``` on its own line. Use relative paths, full replacements, no placeholders. Include runnable tests for code. Keep prose outside.';
export async function record(
  id: string,
  agent: Agent,
  task: number,
  text: string,
) {
  const writes = new Map<string, string>();
  const summary = text.replace(
    /^```files[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm,
    (_, json) => {
      for (const file of files.parse(JSON.parse(json)))
        writes.set(file.path.normalize("NFC"), file.content);
      return "Files: " + [...writes.keys()].join(", ");
    },
  );
  if (!writes.size) {
    if (/^```files/m.test(text)) throw Error("Incomplete file response");
    return text;
  }
  let saved: Project | undefined;
  await update<Project>(
    id,
    (old) => {
      if (!old) throw Error("Run missing");
      const existing = latest(old);
      const history = old.history.slice();
      for (const [path, content] of writes) {
        if (
          task >= 0 &&
          (path === "PROJECT.md" || path.startsWith("meetings/")) &&
          existing.has(path)
        )
          throw Error(
            "Project decisions and minutes are managed by the meeting assistant. Omit " +
              path,
          );

        for (const key of existing.keys())
          if (path.startsWith(key + "/") || key.startsWith(path + "/"))
            throw Error("File and folder conflict: " + path);
        if (existing.get(path)?.content === content) continue;
        const revision = {
          path,
          content,
          author: agent.name,
          uid: agent.uid,
          time: Date.now(),
          task,
        };
        history.push(revision);
        existing.set(path, revision);
      }
      saved = { ...old, history };
      return saved;
    },
    store(),
  );
  if (saved && useProjects.getState().current?.id === id)
    useProjects.setState({ current: saved });
  return summary;
}

export async function saveBrief(id: string, brief: Brief) {
  await update<Project>(
    id,
    (old) => {
      if (!old) throw Error("Missing project");
      return { ...old, brief };
    },
    store(),
  );
  useProjects.setState((s) =>
    s.current?.id === id ? { current: { ...s.current, brief } } : {},
  );
}
