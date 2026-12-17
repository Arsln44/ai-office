import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
const schema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  category: z.enum([
    "Business",
    "Marketing",
    "Software",
    "Content",
    "Research",
  ]),
  skills: z.array(z.string()).min(2),
  description: z.string(),
  tier: z.enum(["fast", "balanced", "powerful"]),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  accessory: z.string(),
});
export const catalog = readdirSync("agents")
  .sort()
  .map((id) => {
    const read = (p) => readFileSync("agents/" + id + "/" + p, "utf8").trim();
    const meta = schema.parse(JSON.parse(read("agent.json")));
    if (meta.id !== id) throw Error(id);
    return {
      ...meta,
      identity: read("AGENT.md"),
      questions: read("questions.md"),
      checks: read("checklists/quality.md"),
      template: read("templates/delivery.md"),
      example: read("examples/contrast.md"),
    };
  });
writeFileSync("app/catalog.json", JSON.stringify(catalog, null, 2) + "\n");
