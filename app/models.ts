import { strings } from "./strings";

export const MODELS_UPDATED_AT = "2026-12-17";
export const DEFAULT_OLLAMA_MODEL = "qwen2.5:7b";
export const modelIdPattern = /^[\w.:/-]+$/;

export const modelProviders = [
  "Ollama",
  "OpenAI",
  "Anthropic",
  "Gemini",
  "OpenRouter",
] as const;
export type ModelProvider = (typeof modelProviders)[number];
export const modelTiers = ["fast", "balanced", "powerful"] as const;
export type ModelTier = (typeof modelTiers)[number];
type ModelOption = { id: string; description: string; tier: ModelTier };
const description = strings.modelDescriptions;

export const recommendedModels: Record<
  ModelProvider,
  readonly [ModelOption, ...ModelOption[]]
> = {
  Ollama: [
    {
      id: DEFAULT_OLLAMA_MODEL,
      description: description.localDefault,
      tier: "balanced",
    },
    {
      id: "qwen2.5:14b",
      description: description.localPowerful,
      tier: "powerful",
    },
    { id: "llama3.2:3b", description: description.localLight, tier: "fast" },
    { id: "llama3.2:1b", description: description.localSmallest, tier: "fast" },
  ],
  OpenAI: [
    { id: "gpt-6-luna", description: description.fast, tier: "fast" },
    {
      id: "gpt-6.2-sol",
      description: description.codingAgents,
      tier: "balanced",
    },
    {
      id: "gpt-6.3-astra",
      description: description.hardReasoning,
      tier: "powerful",
    },
  ],
  Anthropic: [
    {
      id: "claude-sonnet-5-5",
      description: description.coding,
      tier: "balanced",
    },
    { id: "claude-haiku-5-5", description: description.fast, tier: "fast" },
    {
      id: "claude-opus-5-5",
      description: description.agenticCoding,
      tier: "powerful",
    },
  ],
  Gemini: [
    {
      id: "gemini-3.5-flash-lite",
      description: description.fast,
      tier: "fast",
    },
    {
      id: "gemini-4-neon",
      description: description.fastCoding,
      tier: "balanced",
    },
    {
      id: "gemini-4-carbon",
      description: description.reasoning,
      tier: "powerful",
    },
  ],
  OpenRouter: [
    {
      id: "google/gemini-3.5-flash-lite",
      description: description.fast,
      tier: "fast",
    },
    {
      id: "anthropic/claude-sonnet-5.5",
      description: description.coding,
      tier: "balanced",
    },
    {
      id: "anthropic/claude-opus-5.5",
      description: description.agenticCoding,
      tier: "powerful",
    },
  ],
};

export function modelForTier(provider: ModelProvider, tier: ModelTier) {
  return (
    recommendedModels[provider].find((model) => model.tier === tier) ??
    recommendedModels[provider][0]
  ).id;
}

export function isSmallOllamaModel(id: string) {
  return /(?:^|[:/_-])[0-3](?:\.\d+)?b(?=$|[:/_.-])/i.test(id);
}
