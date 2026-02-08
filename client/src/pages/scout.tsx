import React, { useState, useEffect, useRef, useCallback } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import {
  Radar,
  Send,
  Zap,
  Bot,
  Plus,
  Trash2,
  Loader2,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface Conversation {
  id: number;
  title: string;
  createdAt: string;
}

interface ChatMsg {
  id: number;
  role: string;
  content: string;
  createdAt: string;
}

function parseIntentBlocks(text: string) {
  const parts: Array<{ type: "text"; content: string } | { type: "intent"; data: Record<string, string> }> = [];
  let remaining = text;
  const regex = /---INTENT---\s*([\s\S]*?)---END_INTENT---/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    const lines = match[1].trim().split("\n");
    const data: Record<string, string> = {};
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        data[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      }
    }
    parts.push({ type: "intent", data });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ type: "text", content: text.slice(lastIndex) });
  }

  return parts.length > 0 ? parts : [{ type: "text" as const, content: text }];
}

function IntentCard({ data }: { data: Record<string, string> }) {
  const intentType = (data.type || "").toUpperCase();
  const confidence = (data.confidence || "").toUpperCase();

  const typeColors: Record<string, string> = {
    BUY_YES: "border-emerald-500/50 bg-emerald-500/5",
    BUY_NO: "border-red-500/50 bg-red-500/5",
    SELL: "border-orange-500/50 bg-orange-500/5",
    HEDGE: "border-blue-500/50 bg-blue-500/5",
    COMPARE: "border-purple-500/50 bg-purple-500/5",
  };
  const confColors: Record<string, string> = {
    HIGH: "text-emerald-400",
    MEDIUM: "text-yellow-400",
    LOW: "text-red-400",
  };

  return (
    <div data-testid="intent-card" className={cn("border p-3 my-3", typeColors[intentType] || "border-border bg-secondary/30")}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Zap className="w-3 h-3 text-foreground" />
          <span className="text-[10px] font-mono uppercase font-bold text-foreground">{intentType.replace("_", " ")}</span>
        </div>
        <span className={cn("text-[10px] font-mono font-bold", confColors[confidence] || "text-muted-foreground")}>
          {confidence}
        </span>
      </div>
      <div className="text-xs font-medium text-foreground mb-1">{data.market}</div>
      <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground">
        {data.edge && <span>Edge: <span className="text-foreground font-bold">{data.edge}</span></span>}
      </div>
      {data.reasoning && (
        <div className="text-[10px] text-muted-foreground mt-1 font-mono italic">{data.reasoning}</div>
      )}
    </div>
  );
}

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let inList = false;
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="list-disc list-inside space-y-0.5 my-1">
          {listItems.map((item, i) => (
            <li key={i} className="text-xs text-foreground/90">{item}</li>
          ))}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const bulletMatch = line.match(/^[\s]*[-*]\s+(.*)/);
    const headerMatch = line.match(/^(#{1,3})\s+(.*)/);
    const boldLine = line.replace(/\*\*(.*?)\*\*/g, "<<BOLD>>$1<<ENDBOLD>>");

    if (bulletMatch) {
      inList = true;
      listItems.push(bulletMatch[1]);
      continue;
    }

    flushList();

    if (headerMatch) {
      const level = headerMatch[1].length;
      const cls = level === 1 ? "text-sm font-bold" : level === 2 ? "text-xs font-bold uppercase tracking-wide" : "text-xs font-semibold";
      elements.push(
        <div key={i} className={cn(cls, "text-foreground mt-3 mb-1 font-mono flex items-center gap-2")}>
          <div className="w-1 h-3 bg-foreground" />
          {headerMatch[2]}
        </div>
      );
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      const parts = boldLine.split(/(<<BOLD>>.*?<<ENDBOLD>>)/);
      elements.push(
        <p key={i} className="text-xs text-foreground/90 leading-relaxed">
          {parts.map((part, j) => {
            if (part.startsWith("<<BOLD>>")) {
              return <strong key={j} className="text-foreground font-semibold">{part.replace("<<BOLD>>", "").replace("<<ENDBOLD>>", "")}</strong>;
            }
            return part;
          })}
        </p>
      );
    }
  }
  flushList();
  return elements;
}

function MessageBubble({ msg, isStreaming }: { msg: { role: string; content: string }; isStreaming?: boolean }) {
  const parsed = parseIntentBlocks(msg.content);

  return (
    <div data-testid={`message-${msg.role}`} className={cn("flex gap-3 mb-4", msg.role === "user" ? "flex-row-reverse" : "")}>
      <div className={cn(
        "w-7 h-7 flex items-center justify-center shrink-0 border border-border",
        msg.role === "assistant" ? "bg-secondary text-foreground" : "bg-foreground text-background"
      )}>
        {msg.role === "assistant" ? <Bot className="w-4 h-4" /> : <span className="text-[9px] font-mono font-bold">YOU</span>}
      </div>

      <div className={cn("flex-1 max-w-[85%]", msg.role === "user" ? "text-right" : "")}>
        {msg.role === "user" ? (
          <div className="bg-secondary border border-border text-xs p-3 inline-block text-left text-foreground">
            {msg.content}
          </div>
        ) : (
          <div className="space-y-0.5">
            {parsed.map((part, i) =>
              part.type === "intent" ? (
                <IntentCard key={i} data={part.data} />
              ) : (
                <div key={i}>{renderMarkdown(part.content)}</div>
              )
            )}
            {isStreaming && (
              <span className="inline-block w-2 h-4 bg-foreground animate-pulse ml-0.5" />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Scout() {
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [localMessages, setLocalMessages] = useState<Array<{ role: string; content: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: conversations = [] } = useQuery<Conversation[]>({
    queryKey: ["/api/scout/conversations"],
  });

  const { data: activeConv } = useQuery<{ messages: ChatMsg[] }>({
    queryKey: ["/api/scout/conversations", activeId],
    queryFn: async () => {
      if (!activeId) return { messages: [] };
      const res = await fetch(`/api/scout/conversations/${activeId}`);
      return res.json();
    },
    enabled: !!activeId,
  });

  useEffect(() => {
    if (activeConv?.messages) {
      setLocalMessages(activeConv.messages.map(m => ({ role: m.role, content: m.content })));
    }
  }, [activeConv]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, streamingContent]);

  const createConvMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await apiRequest("POST", "/api/scout/conversations", { title });
      return res.json();
    },
    onSuccess: (data: Conversation) => {
      queryClient.invalidateQueries({ queryKey: ["/api/scout/conversations"] });
      setActiveId(data.id);
      setLocalMessages([]);
    },
  });

  const deleteConvMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/scout/conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scout/conversations"] });
      if (activeId) setActiveId(null);
      setLocalMessages([]);
    },
  });

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    let convId = activeId;
    if (!convId) {
      const conv = await createConvMutation.mutateAsync(content.slice(0, 50));
      convId = conv.id;
    }

    setLocalMessages(prev => [...prev, { role: "user", content }]);
    setInput("");
    setIsStreaming(true);
    setStreamingContent("");

    try {
      const response = await fetch(`/api/scout/chat/${convId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";
      let receivedDone = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          if (fullText && !receivedDone) {
            setLocalMessages(prev => [...prev, { role: "assistant", content: fullText }]);
            setStreamingContent("");
            setIsStreaming(false);
            queryClient.invalidateQueries({ queryKey: ["/api/scout/conversations"] });
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === "chunk") {
              fullText += json.text;
              setStreamingContent(fullText);
            } else if (json.type === "done") {
              receivedDone = true;
              setLocalMessages(prev => [...prev, { role: "assistant", content: json.text }]);
              setStreamingContent("");
              setIsStreaming(false);
              queryClient.invalidateQueries({ queryKey: ["/api/scout/conversations"] });
              queryClient.invalidateQueries({ queryKey: ["/api/scout/conversations", convId] });
            } else if (json.type === "error") {
              receivedDone = true;
              setLocalMessages(prev => [...prev, { role: "assistant", content: `Error: ${json.text}` }]);
              setStreamingContent("");
              setIsStreaming(false);
            }
          } catch {}
        }
      }
    } catch (error: any) {
      setLocalMessages(prev => [...prev, { role: "assistant", content: `Connection error: ${error.message}` }]);
      setIsStreaming(false);
      setStreamingContent("");
    }
  }, [activeId, isStreaming, createConvMutation, queryClient]);

  const quickPrompts = [
    "Who are the best differentials under 10% ownership?",
    "Compare Salah vs Palmer for the next 3 gameweeks",
    "Which prediction markets have the most edge right now?",
    "Build me a wildcard team for the next 5 GWs",
  ];

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background">
        <div className="w-56 border-r border-border flex flex-col shrink-0">
          <div className="p-3 border-b border-border flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold text-foreground uppercase tracking-wider">History</span>
            <Button
              data-testid="button-new-chat"
              size="icon"
              variant="ghost"
              className="h-6 w-6 text-muted-foreground hover:text-foreground"
              onClick={() => { setActiveId(null); setLocalMessages([]); }}
            >
              <Plus className="w-3 h-3" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                data-testid={`conversation-item-${conv.id}`}
                className={cn(
                  "group flex items-center justify-between p-2 cursor-pointer border transition-colors",
                  activeId === conv.id
                    ? "bg-secondary/50 border-border"
                    : "border-transparent hover:bg-secondary/30 hover:border-border"
                )}
                onClick={() => { setActiveId(conv.id); setStreamingContent(""); }}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-foreground truncate">{conv.title}</div>
                  <div className="text-[9px] text-muted-foreground font-mono">
                    {new Date(conv.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  data-testid={`button-delete-conversation-${conv.id}`}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-all"
                  onClick={(e) => { e.stopPropagation(); deleteConvMutation.mutate(conv.id); }}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            {conversations.length === 0 && (
              <div className="text-[10px] text-muted-foreground text-center py-8 font-mono">
                No conversations yet
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-10 border-b border-border flex items-center px-4 justify-between">
            <div className="flex items-center gap-2">
              <Radar className="w-4 h-4 text-foreground" />
              <span className="font-bold text-sm text-foreground">Scout AI</span>
              <span className="text-[9px] font-mono text-muted-foreground border border-border px-1.5 py-0.5">CLAUDE</span>
            </div>
            <div className="flex items-center gap-1 text-[9px] font-mono text-muted-foreground">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE DATA
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {localMessages.length === 0 && !isStreaming && (
              <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto">
                <div className="w-12 h-12 border border-border flex items-center justify-center mb-4 bg-secondary">
                  <Bot className="w-6 h-6 text-foreground" />
                </div>
                <h2 className="text-sm font-bold text-foreground mb-1">Scout AI Terminal</h2>
                <p className="text-[11px] text-muted-foreground text-center mb-6 font-mono leading-relaxed">
                  FPL analysis + prediction market intelligence. Ask about players, fixtures, markets, or express trading intent.
                </p>
                <div className="grid grid-cols-2 gap-2 w-full">
                  {quickPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      data-testid={`quick-prompt-${i}`}
                      className="text-left p-2.5 border border-border hover:bg-secondary/50 transition-colors text-[10px] text-muted-foreground hover:text-foreground"
                      onClick={() => sendMessage(prompt)}
                    >
                      <MessageSquare className="w-3 h-3 mb-1 text-foreground" />
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {localMessages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} />
            ))}

            {isStreaming && streamingContent && (
              <MessageBubble msg={{ role: "assistant", content: streamingContent }} isStreaming />
            )}

            {isStreaming && !streamingContent && (
              <div className="flex gap-3 mb-4">
                <div className="w-7 h-7 flex items-center justify-center shrink-0 border border-border bg-secondary">
                  <Bot className="w-4 h-4 text-foreground" />
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Analyzing data...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 border-t border-border">
            <div className="relative max-w-3xl mx-auto">
              <input
                ref={inputRef}
                data-testid="input-chat-message"
                className="w-full bg-background border border-border py-2.5 pl-4 pr-10 text-xs text-foreground outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground/50 font-mono"
                placeholder="Ask about players, markets, or express a trading intent..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                disabled={isStreaming}
              />
              <button
                data-testid="button-send-message"
                className={cn(
                  "absolute right-1.5 top-1.5 p-1.5 transition-colors border",
                  input.trim() && !isStreaming
                    ? "bg-foreground text-background border-foreground hover:opacity-80"
                    : "bg-secondary text-muted-foreground border-border cursor-not-allowed"
                )}
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || isStreaming}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-[9px] text-center text-muted-foreground mt-1.5 font-mono">
              Powered by live FPL data + Polymarket odds. AI analysis may be inaccurate.
            </div>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
