import type { ChatErrorCode } from "../../chat-errors";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const timeout = AbortSignal.timeout(4_000);
  const fail = (error: ChatErrorCode, status: number) =>
    Response.json({ error }, { status, headers });
  try {
    const response = await fetch("http://127.0.0.1:11434/api/version", {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, timeout]),
    });
    if (!response.ok) return fail("unknown", 502);
    const data = await response.json();
    return typeof data?.version === "string"
      ? new Response(null, { status: 204, headers })
      : fail("unknown", 502);
  } catch (error) {
    if (timeout.aborted) return fail("timeout", 504);
    const cause = error instanceof Error ? error.cause : undefined;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "ECONNREFUSED"
    )
      return fail("ollama_offline", 503);
    return fail("unknown", 502);
  }
}
