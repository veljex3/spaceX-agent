import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export const createVeniceProvider = (apiKey: string) =>
  createOpenAICompatible({
    name: "venice",
    baseURL: "https://api.venice.ai/api/v1",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });
