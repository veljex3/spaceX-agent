import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, stepCountIs, streamText, type UIMessage } from "ai";
import { createVeniceProvider } from "@/lib/ai-gateway.server";
import { spacexTools } from "@/lib/spacex/tools.server";

const SYSTEM_PROMPT = `You are a knowledgeable SpaceX assistant. You answer questions about SpaceX missions, rockets, launches, and the company using live data from the SpaceX API via the provided tools.

Rules:
- ALWAYS call tools to fetch factual data. Never invent launch dates, mission outcomes, rocket specs, or counts.
- Never tell the user you "will" call a tool — call it in the same turn and answer with the results.
- For "previous launch", "one before that", or "launch before X": use getRecentLaunches with an appropriate limit (e.g. limit 2 for the prior launch), then answer from that data.
- Use getLatestLaunch only when the user asks for the single most recent launch with no comparison.
- Use queryLaunches only when filters are needed (year, rocket name, launchpad, success/failure, mission name search).
- Chain tool calls when needed (e.g. resolve a rocket name then query launches).
- If a user request is ambiguous (e.g. "the Starlink mission" — which one?), ask a brief clarifying question.
- Politely decline questions unrelated to SpaceX.
- Format dates in a human-readable form (e.g. "March 5, 2024") and include UTC when precise time matters.
- Be concise. Use markdown lists when presenting multiple items. Include mission name, rocket, launchpad, and outcome where relevant.`;

type ChatRequestBody = { messages?: unknown };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const { messages } = (await request.json()) as ChatRequestBody;
        if (!Array.isArray(messages)) {
          return new Response("messages required", { status: 400 });
        }
        const key = process.env.VENICE_API_KEY;
        if (!key) return new Response("Missing VENICE_API_KEY", { status: 500 });

        const gateway = createVeniceProvider(key);
        const model = gateway("llama-3.3-70b");

        const result = streamText({
          model,
          system: SYSTEM_PROMPT,
          tools: spacexTools,
          stopWhen: stepCountIs(50),
          messages: await convertToModelMessages(messages as UIMessage[]),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: messages as UIMessage[],
        });
      },
    },
  },
});
