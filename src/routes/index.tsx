import { createFileRoute } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Rocket, Send, RotateCcw, Wrench, Loader2 } from "lucide-react";
import { StarsBackground } from "@/components/stars-background";

export const Route = createFileRoute("/")({
  component: ChatPage,
  head: () => ({
    meta: [
      { title: "SpaceX Agent - Ask anything about SpaceX" },
      {
        name: "description",
        content:
          "Conversational AI agent that answers questions about SpaceX missions, rockets, and launches using live data from the SpaceX API.",
      },
    ],
  }),
});

const SUGGESTIONS = [
  "When was the last SpaceX launch?",
  "What's the next launch and where?",
  "How many launches did SpaceX complete in 2024?",
  "Show me all successful Falcon Heavy launches.",
];

function ChatPage() {
  const [transport] = useState(() => new DefaultChatTransport({ api: "/api/chat" }));
  const { messages, sendMessage, status, setMessages, error } = useChat({ transport });
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  useEffect(() => {
    if (!isLoading) inputRef.current?.focus();
  }, [isLoading]);

  const handleSend = (text: string) => {
    const value = text.trim();
    if (!value || isLoading) return;
    void sendMessage({ text: value });
    setInput("");
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col text-foreground">
      <StarsBackground scrollRef={scrollRef} />
      <header className="relative z-10 border-b border-border/40 bg-card/5 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Rocket className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight">SpaceX Agent</h1>
              <p className="text-xs text-muted-foreground">Live answers from the SpaceX API</p>
            </div>
          </div>
          <button
            onClick={() => setMessages([])}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-50"
            disabled={messages.length === 0 || isLoading}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </header>

      <main
        ref={scrollRef}
        className="relative z-10 flex-1 overflow-y-auto max-h-[calc(100vh-184px)] scrollbar-thin scrollbar-thumb-gray-900 scrollbar-track-transparent"
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
          {messages.length === 0 && (
            <EmptyState
              onPick={(p) => {
                setInput(p);
                handleSend(p);
              }}
            />
          )}
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {status === "submitted" && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Thinking…
            </div>
          )}
          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error.message || "Something went wrong. Please try again."}
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 border-t border-border/40 bg-card/5 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-4 py-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/70 p-2 backdrop-blur-sm focus-within:ring-2 focus-within:ring-ring"
          >
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend(input);
                }
              }}
              placeholder="Ask anyhing about SpaceX launches, rockets, missions…"
              rows={1}
              name="message"
              className="h-10 pt-2.25 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none placeholder:text-muted-foreground"
              disabled={isLoading}
              autoFocus
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="inline-flex cursor-pointer h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground transition hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label="Send"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Data from the public SpaceX API
          </p>
        </div>
      </footer>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (p: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Rocket className="h-7 w-7" />
      </div>
      <div className="space-y-1.5">
        <h2 className="text-xl font-semibold">Ask anything about SpaceX</h2>
        <p className="text-sm text-muted-foreground">
          Missions, rockets, launchpads, launch history all from live data.
        </p>
      </div>
      <div className="grid w-full max-w-xl grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="rounded-lg cursor-pointer border border-border/70 bg-card/50 px-3 py-2.5 text-left text-sm text-card-foreground backdrop-blur-sm transition hover:bg-accent/80"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}>
      {message.parts.map((part, i) => {
        if (part.type === "text") {
          return (
            <div
              key={i}
              className={
                isUser
                  ? "max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground"
                  : "max-w-full text-sm leading-relaxed"
              }
            >
              {isUser ? (
                <p className="whitespace-pre-wrap">{part.text}</p>
              ) : (
                <div className="prose prose-sm max-w-none dark:prose-invert prose-p:my-2 prose-ul:my-2 prose-li:my-0.5 prose-headings:mb-2 prose-headings:mt-3">
                  <ReactMarkdown>{part.text}</ReactMarkdown>
                </div>
              )}
            </div>
          );
        }
        if (part.type.startsWith("tool-")) {
          const toolName = part.type.replace(/^tool-/, "");
          const state = (part as { state?: string }).state;
          const done = state === "output-available";
          const failed = state === "output-error";
          return (
            <div
              key={i}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2 py-1 text-[11px] font-medium text-muted-foreground"
            >
              {done || failed ? (
                <Wrench className="h-3 w-3" />
              ) : (
                <Loader2 className="h-3 w-3 animate-spin" />
              )}
              <span>
                {done ? "Used" : failed ? "Failed" : "Calling"} {toolName}
              </span>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}
