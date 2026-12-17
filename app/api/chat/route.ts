import { streamText, type LanguageModel, type ToolSet } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
type Adapter = (
  key: string,
  id: string,
  web: boolean,
) => { model: LanguageModel; tools?: ToolSet };
const providers: Record<string, Adapter> = {
  OpenAI: (apiKey, id, web) => {
    const client = createOpenAI({ apiKey });
    return {
      model: client.responses(id),
      tools: web ? { web_search: client.tools.webSearch({}) } : undefined,
    };
  },
  Gemini: (apiKey, id, web) => {
    const client = createGoogleGenerativeAI({ apiKey });
    return {
      model: client(id),
      tools: web ? { google_search: client.tools.googleSearch({}) } : undefined,
    };
  },
  Anthropic: (apiKey, id, web) => {
    const client = createAnthropic({ apiKey });
    return {
      model: client(id),
      tools: web
        ? { web_search: client.tools.webSearch_20250305({ maxUses: 3 }) }
        : undefined,
    };
  },
  OpenRouter: (apiKey, id, web) => ({
    model: createOpenAICompatible({
      name: "router",
      apiKey,
      baseURL: "https://openrouter.ai/api/v1",
    })(id + (web ? ":online" : "")),
  }),
  Ollama: (_, id) => ({
    model: createOpenAICompatible({
      name: "ollama",
      baseURL: "http://127.0.0.1:11434/v1",
    })(id),
  }),
};
export async function POST(req: Request) {
  if (
    req.headers.get("content-type") !== "application/json" ||
    (req.headers.has("origin") &&
      new URL(req.headers.get("origin")!).host !== req.headers.get("host"))
  )
    return new Response(null, { status: 403 });
  const data = z
    .object({
      provider: z.enum([
        "OpenAI",
        "Gemini",
        "Anthropic",
        "OpenRouter",
        "Ollama",
      ]),
      model: z.string().regex(/^[\w.:/-]+$/),
      key: z.string(),
      system: z.string(),
      prompt: z.string().min(1),
      web: z.boolean(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  const { provider, model, key, system, prompt, web } = data.data;
  if (provider !== "Ollama" && !key.trim())
    return new Response(null, { status: 401 });
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(controller) {
        const send = (item: unknown) =>
          controller.enqueue(encoder.encode(JSON.stringify(item) + "\n"));
        try {
          const result = streamText({
            ...providers[provider](key, model, web),
            prompt,
            system,
            abortSignal: req.signal,
            maxRetries: 0,
            onError: () => {},
          });
          for await (const part of result.fullStream) {
            if (part.type === "text-delta") send({ text: part.text });
            if (part.type === "source" && part.sourceType === "url")
              send({ text: "\n" + part.url + "\n" });
            if (part.type === "error") throw Error();
            if (part.type === "finish")
              send({
                input: part.totalUsage.inputTokens,
                output: part.totalUsage.outputTokens,
                done: true,
              });
          }
        } catch {
          if (!req.signal.aborted) send({ error: true });
        } finally {
          controller.close();
        }
      },
    }),
    {
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "application/x-ndjson",
      },
    },
  );
}
