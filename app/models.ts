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
type ModelOption = { id: string; description: string };

export const recommendedModels: Record<
  ModelProvider,
  readonly [ModelOption, ...ModelOption[]]
> = {
  Ollama: [
    { id: DEFAULT_OLLAMA_MODEL, description: "Balanced local default" },
    { id: "qwen2.5:14b", description: "More capable, needs more memory" },
    { id: "llama3.2:3b", description: "Lightweight option" },
    { id: "llama3.2:1b", description: "Lowest memory use" },
  ],
  OpenAI: [
    { id: "gpt-6-luna", description: "Fast and cost-efficient" },
    { id: "gpt-6.2-sol", description: "Balanced for coding and agents" },
    { id: "gpt-6.3-astra", description: "For the hardest reasoning tasks" },
  ],
  Anthropic: [
    { id: "claude-sonnet-5-5", description: "Balanced for everyday coding" },
    { id: "claude-haiku-5-5", description: "Fast and cost-efficient" },
    { id: "claude-opus-5-5", description: "For demanding agentic coding" },
  ],
  Gemini: [
    { id: "gemini-3.5-flash-lite", description: "Fast and cost-efficient" },
    { id: "gemini-4-neon", description: "Fast coding and reasoning" },
    { id: "gemini-4-carbon", description: "For complex reasoning" },
  ],
  OpenRouter: [
    {
      id: "google/gemini-3.5-flash-lite",
      description: "Fast and cost-efficient",
    },
    { id: "anthropic/claude-sonnet-5.5", description: "Balanced for coding" },
  ],
};

export function isSmallOllamaModel(id: string) {
  return /(?:^|[:/_-])[0-3](?:\.\d+)?b(?=$|[:/_.-])/i.test(id);
}
