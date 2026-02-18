import React, { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";
import {
  Radar,
  Send,
  Bot,
  Loader2,
  X,
  Zap,
  TrendingUp,
  ExternalLink,
  Minimize2,
  Maximize2,
  Command,
  ImagePlus,
} from "lucide-react";

interface TradeIntent {
  type: string;
  market: string;
  confidence: string;
  edge: string;
  reasoning: string;
}

function stripThinkingMarkers(text: string): string {
  return text.replace(/\[\[THINKING:.*?\]\]\n?/g, "");
}

function parseIntentBlocks(text: string) {
  const parts: Array<{ type: "text"; content: string } | { type: "intent"; data: Record<string, string> }> = [];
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

function renderInlineFmt(text: string): React.ReactNode[] {
  const parts = text.replace(/\*\*(.*?)\*\*/g, "<<B>>$1<<EB>>").split(/(<<B>>.*?<<EB>>)/);
  return parts.map((part, j) => {
    if (part.startsWith("<<B>>")) {
      return <strong key={j} className="text-foreground font-semibold">{part.replace("<<B>>", "").replace("<<EB>>", "")}</strong>;
    }
    return <React.Fragment key={j}>{part}</React.Fragment>;
  });
}

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let tableRows: string[][] = [];
  let tableHeaders: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="space-y-0.5 my-1">
          {listItems.map((item, i) => (
            <li key={i} className="text-[11px] text-foreground/90 flex items-start gap-1.5">
              <span className="text-foreground/25 mt-0.5 shrink-0 text-[8px]">&bull;</span>
              <span className="leading-relaxed">{renderInlineFmt(item)}</span>
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const flushTable = () => {
    if (tableHeaders.length > 0 && tableRows.length > 0) {
      elements.push(
        <div key={`table-${elements.length}`} className="my-2 overflow-x-auto">
          <table className="w-full text-[9px] font-mono" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                {tableHeaders.map((h, j) => (
                  <th key={j} className="text-left py-1 px-1.5 text-foreground/40 font-bold uppercase tracking-wider text-[8px]">{h.trim()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, ri) => (
                <tr key={ri} style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
                  {row.map((cell, ci) => (
                    <td key={ci} className="py-1 px-1.5 text-foreground/70">{renderInlineFmt(cell.trim())}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    tableHeaders = [];
    tableRows = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const bulletMatch = line.match(/^[\s]*[-*]\s+(.*)/);
    const headerMatch = line.match(/^(#{1,3})\s+(.*)/);
    const tableMatch = line.match(/^\|(.+)\|$/);
    const separatorMatch = line.match(/^\|[\s:]*-{2,}[\s:]*(\|[\s:]*-{2,}[\s:]*)*\|$/);

    if (tableMatch && !separatorMatch) {
      flushList();
      const cells = tableMatch[1].split("|");
      if (tableHeaders.length === 0) {
        const nextLine = lines[i + 1] || "";
        if (nextLine.match(/^\|[\s:]*-{2,}/)) {
          tableHeaders = cells;
          i++;
          continue;
        }
      }
      if (tableHeaders.length > 0) {
        tableRows.push(cells);
        continue;
      }
    } else if (separatorMatch) {
      continue;
    }

    if (tableHeaders.length > 0 || tableRows.length > 0) {
      flushTable();
    }

    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      continue;
    }

    flushList();

    if (headerMatch) {
      const level = headerMatch[1].length;
      const cls = level === 1 ? "text-xs font-bold" : "text-[11px] font-semibold";
      elements.push(
        <div key={i} className={cn(cls, "text-foreground mt-2 mb-1 flex items-center gap-1.5")}>
          <div className="w-0.5 h-2.5 bg-foreground" />
          {headerMatch[2]}
        </div>
      );
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-1" />);
    } else {
      elements.push(
        <p key={i} className="text-[11px] text-foreground/90 leading-relaxed">
          {renderInlineFmt(line)}
        </p>
      );
    }
  }
  flushList();
  flushTable();
  return elements;
}

function MiniMarketCard({ data }: { data: Record<string, string> }) {
  const [, navigate] = useLocation();
  const intentType = (data.type || "").toUpperCase();
  const confidence = (data.confidence || "").toUpperCase();
  const yesPrice = parseFloat(data.yes_price) || 0;
  const noPrice = parseFloat(data.no_price) || 0;

  const confColors: Record<string, string> = {
    HIGH: "text-emerald-400",
    MEDIUM: "text-yellow-400",
    LOW: "text-red-400",
  };

  return (
    <div className="my-2 rounded-lg overflow-hidden relative group" style={{
      background: "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)",
      border: "1px solid rgba(255,255,255,0.08)",
      boxShadow: "0 2px 12px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.04)",
    }}>
      <div className="px-2.5 py-1.5 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-1.5">
          <Zap className="w-2.5 h-2.5 text-foreground/70" />
          <span className="text-[9px] font-semibold uppercase text-foreground/60 tracking-[0.12em]">{intentType.replace("_", " ")}</span>
        </div>
        <span className={cn(
          "text-[8px] font-bold px-1.5 py-0.5 rounded-full",
          confidence === "HIGH" ? "bg-emerald-500/15 text-emerald-400" :
          confidence === "MEDIUM" ? "bg-yellow-500/15 text-yellow-400" :
          "bg-red-500/15 text-red-400"
        )}>{confidence}</span>
      </div>
      <div className="px-2.5 py-2">
        <div className="text-[10px] font-semibold text-foreground/85">{data.market}</div>
        {data.edge && (
          <div className="text-[9px] font-mono tabular-nums mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>Edge <span className="text-emerald-400 font-bold">{data.edge}</span></div>
        )}
        <div className="flex items-center gap-2 mt-1.5">
          {(yesPrice > 0 || noPrice > 0) && (
            <>
              <span className="text-[10px] font-mono tabular-nums font-bold text-emerald-400">{yesPrice > 0 ? `${(yesPrice * 100).toFixed(0)}¢` : "—"}</span>
              <span className="text-[8px]" style={{ color: "rgba(255,255,255,0.15)" }}>/</span>
              <span className="text-[10px] font-mono tabular-nums font-bold text-red-400">{noPrice > 0 ? `${(noPrice * 100).toFixed(0)}¢` : "—"}</span>
            </>
          )}
          <button
            className="ml-auto flex items-center gap-1 text-[8px] font-semibold text-foreground/30 hover:text-foreground/60 transition-colors"
            onClick={() => navigate("/markets")}
          >
            <ExternalLink className="w-2 h-2" /> Markets
          </button>
        </div>
      </div>
    </div>
  );
}

export function ScoutCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [localMessages, setLocalMessages] = useState<Array<{ role: string; content: string; images?: string[] }>>([]);
  const [pendingImages, setPendingImages] = useState<Array<{ data: string; mediaType: string; preview: string }>>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      setPendingImages(prev => [...prev, { data: base64, mediaType: file.type, preview: result }]);
    };
    reader.readAsDataURL(file);
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) processFile(file);
      }
    }
  }, [processFile]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, streamingContent]);

  const sendMessage = useCallback(async (content: string) => {
    const hasImages = pendingImages.length > 0;
    if ((!content.trim() && !hasImages) || isStreaming) return;

    const imagePreviews = pendingImages.map(img => img.preview);
    const imagePayload = pendingImages.map(img => ({ data: img.data, mediaType: img.mediaType }));
    const newUserMsg = { role: "user" as const, content, images: imagePreviews.length > 0 ? imagePreviews : undefined };
    const updatedMessages = [...localMessages, newUserMsg];
    setLocalMessages(updatedMessages);
    setInput("");
    setPendingImages([]);
    setIsStreaming(true);
    setStreamingContent("");

    const historyForServer = updatedMessages
      .filter(m => !m.images)
      .map(m => ({ role: m.role, content: m.content }));

    try {
      const storedTeamId = localStorage.getItem("bespoke-fpl-team-id");
      const response = await fetch("/api/scout/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          teamId: storedTeamId || undefined,
          images: imagePayload.length > 0 ? imagePayload : undefined,
          history: historyForServer,
        }),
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
              const cleanedFinal = stripThinkingMarkers(json.text);
              setLocalMessages(prev => [...prev, { role: "assistant", content: cleanedFinal }]);
              setStreamingContent("");
              setIsStreaming(false);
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
  }, [isStreaming, localMessages, pendingImages]);

  const renderMessage = (msg: { role: string; content: string; images?: string[] }, i: number, streaming?: boolean) => {
    const cleanContent = msg.role === "assistant" ? stripThinkingMarkers(msg.content) : msg.content;
    const parsed = parseIntentBlocks(cleanContent);

    return (
      <div key={i} className={cn("flex gap-2 mb-3", msg.role === "user" ? "flex-row-reverse" : "")}>
        <div className={cn(
          "w-5 h-5 flex items-center justify-center shrink-0 border border-white/[0.04] rounded-lg text-[7px]",
          msg.role === "assistant" ? "bg-white/[0.04] text-foreground" : "bg-foreground text-background"
        )}>
          {msg.role === "assistant" ? <Bot className="w-3 h-3" /> : "YOU"}
        </div>
        <div className={cn("flex-1 max-w-[90%]", msg.role === "user" ? "text-right" : "")}>
          {msg.role === "user" ? (
            <div className="bg-white/[0.04] border border-white/[0.04] rounded-lg text-[11px] p-2 inline-block text-left text-foreground">
              {msg.images && msg.images.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-1.5">
                  {msg.images.map((src, j) => (
                    <img key={j} src={src} alt="Screenshot" className="max-w-[120px] max-h-[80px] border border-white/[0.04] rounded-lg object-contain" />
                  ))}
                </div>
              )}
              {msg.content}
            </div>
          ) : (
            <div className="space-y-0">
              {parsed.map((part, j) =>
                part.type === "intent" ? (
                  <MiniMarketCard key={j} data={part.data} />
                ) : (
                  <div key={j}>{renderMarkdown(part.content)}</div>
                )
              )}
              {streaming && <span className="inline-block w-1.5 h-3 bg-foreground animate-pulse ml-0.5" />}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-[calc(1rem+56px)] md:bottom-4 right-4 z-50 flex items-center gap-2 px-3 py-2 bg-background border border-white/[0.04] rounded-lg shadow-lg hover:bg-white/[0.06] backdrop-blur-md transition-colors group"
        data-testid="button-open-scout"
      >
        <Radar className="w-4 h-4 text-foreground" />
        <span className="text-[10px] font-bold text-foreground hidden sm:inline">Scout AI</span>
        <kbd className="text-[9px] text-muted-foreground border border-white/[0.04] rounded-lg px-1 py-0.5 hidden sm:inline-flex items-center gap-0.5">
          <Command className="w-2.5 h-2.5" />K
        </kbd>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "fixed z-50 flex flex-col bg-background/80 backdrop-blur-md border border-white/[0.04] rounded-lg shadow-2xl transition-all duration-200",
        isExpanded
          ? "inset-2 sm:inset-4 md:inset-8"
          : "inset-2 bottom-[calc(0.5rem+56px)] md:bottom-2 sm:right-4 sm:inset-auto sm:bottom-[calc(0.5rem+56px)] md:bottom-2 sm:w-[420px] sm:h-[520px] sm:max-w-[calc(100vw-2rem)] sm:max-h-[calc(100vh-2rem)]"
      )}
      data-testid="scout-command-palette"
    >
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/[0.04] bg-white/[0.02] shrink-0">
        <div className="flex items-center gap-2">
          <Radar className="w-3.5 h-3.5 text-foreground" />
          <span className="text-[10px] font-bold text-foreground">Scout AI</span>
          <span className="text-[8px] text-muted-foreground border border-white/[0.04] rounded-lg px-1 py-0.5">CLAUDE</span>
          <div className="flex items-center gap-1 text-[8px] text-emerald-500">
            <div className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
            LIVE
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => { setLocalMessages([]); setStreamingContent(""); }}
            className="p-1 hover:bg-white/[0.06] rounded-lg transition-colors text-muted-foreground hover:text-foreground text-[9px]"
            data-testid="button-new-scout-chat"
          >
            NEW
          </button>
          <button onClick={() => setIsExpanded(!isExpanded)} className="p-1 hover:bg-white/[0.06] rounded-lg transition-colors" data-testid="button-expand-scout">
            {isExpanded ? <Minimize2 className="w-3 h-3 text-muted-foreground" /> : <Maximize2 className="w-3 h-3 text-muted-foreground" />}
          </button>
          <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/[0.06] rounded-lg transition-colors" data-testid="button-close-scout">
            <X className="w-3 h-3 text-muted-foreground" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 min-h-0">
        {localMessages.length === 0 && !isStreaming && (
          <div className="flex flex-col items-center justify-center h-full">
            <Bot className="w-8 h-8 text-muted-foreground mb-3" />
            <p className="text-[11px] text-muted-foreground text-center mb-4 max-w-[280px]">
              Ask about players, markets, your squad, or express a trading intent
            </p>
            <div className="grid grid-cols-2 gap-1.5 w-full max-w-sm">
              {[
                "Best differentials under 10% ownership?",
                "Which markets have edge right now?",
                "Analyze my squad weaknesses",
                "Compare Salah vs Palmer next 3 GWs",
              ].map((prompt, i) => (
                <button
                  key={i}
                  className="text-left p-2 border border-white/[0.04] rounded-lg hover:bg-white/[0.06] transition-colors text-[9px] text-muted-foreground hover:text-foreground"
                  onClick={() => sendMessage(prompt)}
                  data-testid={`scout-quick-prompt-${i}`}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {localMessages.map((msg, i) => renderMessage(msg, i))}

        {isStreaming && streamingContent && renderMessage({ role: "assistant", content: streamingContent }, -1, true)}

        {isStreaming && !streamingContent && (
          <div className="flex gap-2 mb-3">
            <div className="w-5 h-5 flex items-center justify-center shrink-0 border border-white/[0.04] rounded-lg bg-white/[0.04]">
              <Bot className="w-3 h-3 text-foreground" />
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" />
              Analyzing...
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="p-2 border-t border-white/[0.04] shrink-0">
        {pendingImages.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-1.5 p-1.5 border border-white/[0.04] rounded-lg bg-white/[0.04]">
            {pendingImages.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img.preview} alt="Upload" className="h-10 w-auto border border-white/[0.04] rounded-lg object-contain" />
                <button
                  data-testid={`button-remove-palette-image-${i}`}
                  className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-background border border-white/[0.04] rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:border-red-500 hover:text-white"
                  onClick={() => setPendingImages(prev => prev.filter((_, j) => j !== i))}
                >
                  <X className="w-2 h-2" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="relative">
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept="image/*"
            multiple
            onChange={(e) => {
              const files = e.target.files;
              if (files) Array.from(files).forEach(processFile);
              e.target.value = "";
            }}
          />
          <input
            ref={inputRef}
            className="w-full bg-background border border-white/[0.04] rounded-lg py-2 pl-8 pr-8 text-[11px] text-foreground outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground/50"
            placeholder={pendingImages.length > 0 ? "Describe your transfer question..." : "Ask Scout anything... (paste screenshots)"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
            onPaste={handlePaste}
            disabled={isStreaming}
            data-testid="input-scout-command"
          />
          <button
            className="absolute left-1 top-1 p-1 transition-colors text-muted-foreground hover:text-foreground"
            onClick={() => fileInputRef.current?.click()}
            title="Upload FPL screenshot"
            data-testid="button-palette-upload-image"
          >
            <ImagePlus className="w-3 h-3" />
          </button>
          <button
            className={cn(
              "absolute right-1 top-1 p-1 transition-colors border rounded-lg",
              (input.trim() || pendingImages.length > 0) && !isStreaming
                ? "bg-foreground text-background border-foreground hover:opacity-80"
                : "bg-white/[0.04] text-muted-foreground border-white/[0.04] cursor-not-allowed"
            )}
            onClick={() => sendMessage(input)}
            disabled={(!input.trim() && pendingImages.length === 0) || isStreaming}
            data-testid="button-send-scout-message"
          >
            <Send className="w-3 h-3" />
          </button>
        </div>
        <div className="flex items-center justify-between mt-1">
          <span className="text-[8px] text-muted-foreground">
            <kbd className="border border-white/[0.04] rounded-lg px-0.5">Esc</kbd> close
          </span>
          <span className="text-[8px] text-muted-foreground">Upload screenshots or paste images</span>
        </div>
      </div>
    </div>
  );
}
