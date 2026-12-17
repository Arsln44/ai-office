export const chatErrorMessages = {
  invalid_key: "The API key was rejected. Check that it is correct and active.",
  model_not_found:
    "This model is not available for your account. Pick another model.",
  rate_limit:
    "The provider is still rate limiting requests. Wait a moment and try again.",
  insufficient_credit:
    "The provider account is out of credits. Check billing or add credits, then try again.",
  ollama_offline: "Ollama is not running. Start it with `ollama serve`.",
  timeout: "The provider took too long to respond. Try again in a moment.",
  unknown:
    "The provider request failed. Check your connection and agent settings, then try again.",
};

export type ChatErrorCode = keyof typeof chatErrorMessages;
