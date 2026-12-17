import { formats, type Format } from "../../schema";
import { Output } from "ai";
import {
  APICallError,
  LoadAPIKeyError,
  NoSuchModelError,
  streamText,
  type LanguageModel,
  type ToolSet,
} from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { z } from "zod";
import type { ChatErrorCode } from "../../chat-errors";
import {
  modelIdPattern,
  modelProviders,
  type ModelProvider,
} from "../../models";

function field(value: unknown, key: string): unknown {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

function classify(error: unknown, provider: ModelProvider): ChatErrorCode {
  const seen = new Set<unknown>();
  while (error !== undefined && !seen.has(error)) {
    seen.add(error);
    if (LoadAPIKeyError.isInstance(error)) return "invalid_key";
    if (NoSuchModelError.isInstance(error)) return "model_not_found";
    // Some streaming adapters emit the structured error directly, without
    // wrapping it in an APICallError (the HTTP status is already 200).
    const apiError = APICallError.isInstance(error) ? error : undefined;
    const details = apiError
      ? (field(apiError.data, "error") ?? apiError.data)
      : error;
    const code = field(details, "code");
    const type = field(details, "type");
    // OpenAI can report exhausted quota as HTTP 429.
    if (
      code === "insufficient_quota" ||
      type === "insufficient_quota" ||
      type === "billing_error"
    )
      return "insufficient_credit";
    if (code === "model_not_found" || type === "not_found_error")
      return "model_not_found";
    const reasons = field(details, "details");
    if (
      code === "invalid_api_key" ||
      type === "authentication_error" ||
      type === "permission_error" ||
      (provider === "Gemini" &&
        Array.isArray(reasons) &&
        reasons.some((reason) => field(reason, "reason") === "API_KEY_INVALID"))
    )
      return "invalid_key";
    if (code === "rate_limit_exceeded" || type === "rate_limit_error")
      return "rate_limit";
    const status = apiError?.statusCode ?? code;
    switch (typeof status === "number" ? String(status) : status) {
      case "401":
      case "403":
        return "invalid_key";
      case "404":
        return "model_not_found";
      case "429":
        return "rate_limit";
      case "402":
        return "insufficient_credit";
      case "408":
      case "504":
        return "timeout";
    }
    const transportCode = field(error, "code");
    if (provider === "Ollama" && transportCode === "ECONNREFUSED")
      return "ollama_offline";
    if (
      field(error, "name") === "TimeoutError" ||
      transportCode === "ETIMEDOUT" ||
      transportCode === "ESOCKETTIMEDOUT" ||
      transportCode === "UND_ERR_CONNECT_TIMEOUT" ||
      transportCode === "UND_ERR_HEADERS_TIMEOUT" ||
      transportCode === "UND_ERR_BODY_TIMEOUT"
    )
      return "timeout";
    error = field(error, "cause");
  }
  return "unknown";
}

type Adapter = (
  key: string,
  id: string,
  web: boolean,
) => { model: LanguageModel; tools?: ToolSet };
const providers: Record<ModelProvider, Adapter> = {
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
      provider: z.enum(modelProviders),
      model: z.string().regex(modelIdPattern),
      key: z.string(),
      system: z.string(),
      prompt: z.string().min(1),
      web: z.boolean(),
      format: z.enum(Object.keys(formats) as [Format, ...Format[]]).optional(),
    })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  const { provider, model, key, system, prompt, web } = data.data;
  if (provider !== "Ollama" && !key.trim())
    return Response.json({ error: "invalid_key" }, { status: 401 });
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream({
      async start(controller) {
        const send = (item: unknown) =>
          controller.enqueue(encoder.encode(JSON.stringify(item) + "\n"));
        let streamError: ChatErrorCode | undefined;
        try {
          const format = data.data.format;
          const result = streamText({
            output: format
              ? Output.object({ schema: formats[format] as z.ZodType<unknown> })
              : undefined,
            ...providers[provider](key, model, web),
            prompt,
            system,
            abortSignal: req.signal,
            maxRetries: 0,
            onError: ({ error }) => {
              // The SDK's default callback logs the raw provider error.
              streamError = classify(error, provider);
            },
          });
          for await (const part of result.fullStream) {
            if (part.type === "text-delta") send({ text: part.text });
            if (!format && part.type === "source" && part.sourceType === "url")
              send({ text: "\n" + part.url + "\n" });
            if (part.type === "error") throw part.error;
            if (part.type === "finish") {
              if (part.finishReason === "error") throw Error();
              send({
                input: part.totalUsage.inputTokens,
                output: part.totalUsage.outputTokens,
                done: true,
              });
            }
          }
        } catch (error) {
          if (!req.signal.aborted) {
            const code = classify(error, provider);
            send({ error: code === "unknown" ? (streamError ?? code) : code });
          }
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
