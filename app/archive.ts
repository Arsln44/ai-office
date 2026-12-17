import { zipSync, strToU8 } from "fflate";
import { latest, type Project } from "./projects";
export function download(project: Project) {
  const entries = Object.fromEntries(
    Array.from(latest(project), ([path, file]) => [
      path,
      strToU8(file.content),
    ]),
  );
  const zip = zipSync(entries);
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([new Uint8Array(zip)], { type: "application/zip" }),
  );
  link.download = "ai-office-" + project.id + ".zip";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
