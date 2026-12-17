// Estimated USD per million input/output tokens, standard short context.
const prices: Record<string, [number, number]> = {
  "OpenAI/gpt-4o-mini": [0.15, 0.6],
  "OpenAI/gpt-4o": [2.5, 10],
  "OpenAI/gpt-4.1": [2, 8],
  "OpenAI/gpt-4.1-mini": [0.4, 1.6],
  "OpenAI/gpt-4.1-nano": [0.1, 0.4],
  "OpenAI/gpt-5": [1.25, 10],
  "OpenAI/gpt-5-mini": [0.25, 2],
  "OpenAI/gpt-5-nano": [0.05, 0.4],
  "Gemini/gemini-2.5-flash": [0.3, 2.5],
  "Gemini/gemini-2.5-pro": [1.25, 10],
  "Gemini/gemini-2.5-flash-lite": [0.1, 0.4],
  "Anthropic/claude-sonnet-4-5": [3, 15],
  "Anthropic/claude-haiku-4-5": [1, 5],
  "Anthropic/claude-opus-4-5": [5, 25],
};
export function price(a: {
  provider: string;
  model: string;
}): number[] | undefined {
  return a.provider === "Ollama" ? [0, 0] : prices[a.provider + "/" + a.model];
}
