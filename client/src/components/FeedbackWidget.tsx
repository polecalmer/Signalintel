import React, { useState, useCallback } from "react";
import { Send, Check, Bug, Lightbulb, Palette, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";

const CATEGORIES = [
  { id: "bug" as const, label: "Bug", icon: Bug, color: "#ef4444" },
  { id: "feature" as const, label: "Feature", icon: Lightbulb, color: "#f59e0b" },
  { id: "design" as const, label: "Design", icon: Palette, color: "#8b5cf6" },
  { id: "general" as const, label: "General", icon: MessageCircle, color: "#3b82f6" },
];

type Category = "bug" | "feature" | "general" | "design";

export function FeedbackWidget() {
  const [category, setCategory] = useState<Category | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const { user } = useAuth();
  const [location] = useLocation();

  const reset = useCallback(() => {
    setCategory(null);
    setMessage("");
    setSending(false);
    setSent(false);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!category || !message.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: message.trim(),
          page: location,
          userId: user?.id || undefined,
          email: user?.email || undefined,
        }),
      });
      if (res.ok) {
        setSent(true);
        setTimeout(reset, 2500);
      }
    } catch {
      setSending(false);
    }
  }, [category, message, location, user, reset]);

  if (sent) {
    return (
      <div className="mx-4 mb-4 mt-2" data-testid="panel-feedback-sent">
        <div
          className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{
            background: "rgba(16,185,129,0.06)",
            border: "1px solid rgba(16,185,129,0.12)",
          }}
        >
          <div className="w-7 h-7 flex items-center justify-center rounded-lg shrink-0" style={{
            background: "rgba(16,185,129,0.15)",
          }}>
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <span className="text-xs text-emerald-400/80" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            Thanks for your feedback!
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-4 mb-4 mt-2" data-testid="panel-feedback">
      <div
        className="rounded-xl overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.02)",
          border: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div className="px-4 py-3 flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] text-white/25 mr-1 uppercase tracking-wider" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
              Feedback
            </span>
            {CATEGORIES.map((cat) => {
              const isActive = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setCategory(isActive ? null : cat.id)}
                  className={cn(
                    "flex items-center gap-1 px-2 py-1 transition-all rounded-md text-[10px] font-mono",
                    isActive ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                  )}
                  style={{
                    border: isActive ? `1px solid ${cat.color}30` : "1px solid transparent",
                    color: isActive ? cat.color : "rgba(255,255,255,0.3)",
                  }}
                  data-testid={`button-feedback-cat-${cat.id}`}
                >
                  <cat.icon className="w-3 h-3" />
                  <span className="hidden sm:inline">{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 flex-1 min-w-0">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                category === "bug" ? "Describe what went wrong..."
                : category === "feature" ? "What would you like to see?"
                : category === "design" ? "What could look better?"
                : "Share your thoughts..."
              }
              onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
              className="flex-1 min-w-0 bg-white/[0.03] border border-white/[0.06] rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-white/15 outline-none focus:border-white/12 transition-colors font-mono"
              maxLength={2000}
              data-testid="input-feedback-message"
            />
            <button
              onClick={handleSubmit}
              disabled={!category || !message.trim() || sending}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium transition-all rounded-lg shrink-0",
                category && message.trim() && !sending
                  ? "text-white cursor-pointer hover:opacity-90"
                  : "text-white/15 cursor-not-allowed"
              )}
              style={{
                background: category && message.trim() && !sending
                  ? "linear-gradient(135deg, rgba(139,92,246,0.7), rgba(99,102,241,0.7))"
                  : "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.06)",
                fontFamily: "system-ui, -apple-system, sans-serif",
              }}
              data-testid="button-feedback-submit"
            >
              <Send className="w-3 h-3" />
              {sending ? "..." : "Send"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
