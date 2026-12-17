export function instructions(pack, format, prompt) {
  if (!pack) return "";
  const parts = [pack.identity];
  if (format === "questions") parts.push(pack.questions);
  else if (format === "review") parts.push(pack.checks);
  else if (
    format === "files" ||
    format === "plan" ||
    prompt.startsWith("RESEARCH")
  )
    parts.push(pack.template, pack.example, pack.checks);
  return parts.join("\n");
}
