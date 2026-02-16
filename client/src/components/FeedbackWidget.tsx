import React, { useState, useCallback } from "react";
import { Send, Check, Bug, Lightbulb, Palette, MessageCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";

const CATEGORIES = [
  { id: "bug" as const, label: "Bug", icon: Bug, color: "#ef4444" },
  { id: "feature" as const, label: "Feature", icon: Lightbulb, color: "#f59e0b" },
  { id: "design" as const, label: "Design", icon: Palette, color: "#3b82f6" },
  { id: "general" as const, label: "General", icon: MessageCircle, color: "#3b82f6" },
];

type Category = "bug" | "feature" | "general" | "design";

export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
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
        setTimeout(() => {
          reset();
          setOpen(false);
        }, 2000);
      }
    } catch {
      setSending(false);
    }
  }, [category, message, location, user, reset]);

  return (
    <div className="fixed bottom-4 left-4 z-50">
      {open && (
        <div
          className="absolute bottom-12 left-0 w-72 rounded-2xl overflow-hidden shadow-xl shadow-black/30 backdrop-blur-xl"
          style={{ background: "rgba(15,15,20,0.95)" }}
          data-testid="panel-feedback"
        >
          {sent ? (
            <div className="px-4 py-4 flex items-center gap-3" data-testid="panel-feedback-sent">
              <div
                className="w-7 h-7 flex items-center justify-center rounded-lg shrink-0"
                style={{ background: "rgba(16,185,129,0.15)" }}
              >
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <span className="text-xs text-emerald-400/80">Thanks for your feedback!</span>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-white/40 font-medium">Send Feedback</span>
                <button
                  onClick={() => { setOpen(false); reset(); }}
                  className="p-1 rounded-lg hover:bg-white/[0.06] transition-colors"
                  data-testid="button-feedback-close"
                >
                  <X className="w-3.5 h-3.5 text-white/30" />
                </button>
              </div>

              <div className="flex gap-1.5">
                {CATEGORIES.map((cat) => {
                  const isActive = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setCategory(isActive ? null : cat.id)}
                      className={cn(
                        "flex items-center gap-1 px-2 py-1.5 transition-all rounded-lg text-[10px]",
                        isActive ? "bg-white/[0.08]" : "hover:bg-white/[0.04]"
                      )}
                      style={{ color: isActive ? cat.color : "rgba(255,255,255,0.3)" }}
                      data-testid={`button-feedback-cat-${cat.id}`}
                    >
                      <cat.icon className="w-3 h-3" />
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  category === "bug" ? "Describe what went wrong..."
                  : category === "feature" ? "What would you like to see?"
                  : category === "design" ? "What could look better?"
                  : "Share your thoughts..."
                }
                className="w-full bg-white/[0.04] rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/15 outline-none focus:bg-white/[0.06] transition-colors resize-none h-20"
                maxLength={2000}
                data-testid="input-feedback-message"
              />

              <button
                onClick={handleSubmit}
                disabled={!category || !message.trim() || sending}
                className={cn(
                  "w-full flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-medium transition-all rounded-xl",
                  category && message.trim() && !sending
                    ? "text-white cursor-pointer hover:opacity-90"
                    : "text-white/15 cursor-not-allowed"
                )}
                style={{
                  background: category && message.trim() && !sending
                    ? "linear-gradient(135deg, rgba(59,130,246,0.7), rgba(99,102,241,0.7))"
                    : "rgba(255,255,255,0.03)",
                }}
                data-testid="button-feedback-submit"
              >
                <Send className="w-3 h-3" />
                {sending ? "Sending..." : "Send"}
              </button>
            </div>
          )}
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-9 h-9 rounded-xl flex items-center justify-center transition-all shadow-lg shadow-black/20",
          open
            ? "bg-white/[0.1] text-white/60"
            : "bg-white/[0.04] hover:bg-white/[0.08] text-white/30 hover:text-white/50"
        )}
        data-testid="button-feedback-toggle"
        title="Send feedback"
      >
        <MessageCircle className="w-4 h-4" />
      </button>
    </div>
  );
}
