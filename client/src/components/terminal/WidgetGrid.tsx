import React, { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  GripVertical,
  Eye,
  EyeOff,
  X,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export interface WidgetConfig {
  id: string;
  title: string;
  icon?: React.ReactNode;
  visible: boolean;
  order: number;
  size: "sm" | "md" | "lg" | "full";
}

interface WidgetGridProps {
  widgets: WidgetConfig[];
  onLayoutChange: (widgets: WidgetConfig[]) => void;
  renderWidget: (id: string) => React.ReactNode;
}

const LAYOUT_KEY = "bespoke-widget-layout";

export function useWidgetLayout(defaultWidgets: WidgetConfig[]) {
  const [widgets, setWidgets] = useState<WidgetConfig[]>(() => {
    try {
      const stored = localStorage.getItem(LAYOUT_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as WidgetConfig[];
        const merged = defaultWidgets.map(dw => {
          const saved = parsed.find(p => p.id === dw.id);
          return saved
            ? { ...dw, visible: saved.visible, order: saved.order, size: saved.size }
            : dw;
        });
        return merged.sort((a, b) => a.order - b.order);
      }
    } catch {}
    return defaultWidgets;
  });

  const updateLayout = useCallback((updated: WidgetConfig[]) => {
    setWidgets(updated);
    localStorage.setItem(
      LAYOUT_KEY,
      JSON.stringify(updated.map(w => ({ id: w.id, visible: w.visible, order: w.order, size: w.size })))
    );
  }, []);

  const toggleWidget = useCallback((id: string) => {
    updateLayout(
      widgets.map(w => (w.id === id ? { ...w, visible: !w.visible } : w))
    );
  }, [widgets, updateLayout]);

  const moveWidget = useCallback((id: string, direction: "up" | "down") => {
    const idx = widgets.findIndex(w => w.id === id);
    if (idx < 0) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= widgets.length) return;
    const updated = [...widgets];
    const tmp = updated[idx].order;
    updated[idx] = { ...updated[idx], order: updated[swapIdx].order };
    updated[swapIdx] = { ...updated[swapIdx], order: tmp };
    updateLayout(updated.sort((a, b) => a.order - b.order));
  }, [widgets, updateLayout]);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(LAYOUT_KEY);
    setWidgets(defaultWidgets);
  }, [defaultWidgets]);

  return { widgets, toggleWidget, moveWidget, resetLayout, updateLayout };
}

export function WidgetCustomizer({
  widgets,
  onToggle,
  onMove,
  onReset,
  isOpen,
  onClose,
}: {
  widgets: WidgetConfig[];
  onToggle: (id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onReset: () => void;
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="absolute top-12 right-4 z-50 w-72 bg-background border border-border shadow-xl" data-testid="widget-customizer">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-secondary/20">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-3.5 h-3.5 text-foreground" />
          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground">Customize Widgets</span>
        </div>
        <button onClick={onClose} className="p-0.5 hover:bg-secondary transition-colors" data-testid="button-close-customizer">
          <X className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>

      <div className="p-2 space-y-0.5 max-h-[400px] overflow-y-auto">
        {widgets.map((w, i) => (
          <div
            key={w.id}
            data-testid={`widget-toggle-${w.id}`}
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 transition-colors group",
              w.visible ? "bg-secondary/10" : "opacity-50"
            )}
          >
            <GripVertical className="w-3 h-3 text-muted-foreground/40 shrink-0" />

            <button
              onClick={() => onToggle(w.id)}
              className="shrink-0 p-0.5 hover:bg-secondary transition-colors"
            >
              {w.visible ? (
                <Eye className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />
              )}
            </button>

            <span className="text-[11px] font-mono flex-1 truncate text-foreground">{w.title}</span>

            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onMove(w.id, "up")}
                disabled={i === 0}
                className="p-0.5 hover:bg-secondary disabled:opacity-20 transition-colors"
              >
                <ChevronUp className="w-3 h-3 text-muted-foreground" />
              </button>
              <button
                onClick={() => onMove(w.id, "down")}
                disabled={i === widgets.length - 1}
                className="p-0.5 hover:bg-secondary disabled:opacity-20 transition-colors"
              >
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="px-3 py-2 border-t border-border">
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors uppercase"
          data-testid="button-reset-layout"
        >
          <RotateCcw className="w-3 h-3" />
          Reset to Default
        </button>
      </div>
    </div>
  );
}

export function WidgetCard({
  config,
  children,
}: {
  config: WidgetConfig;
  children: React.ReactNode;
}) {
  if (!config.visible) return null;

  const sizeClasses = {
    sm: "col-span-1",
    md: "col-span-1 lg:col-span-1",
    lg: "col-span-1 lg:col-span-2",
    full: "col-span-1 lg:col-span-3",
  };

  return (
    <div
      data-testid={`widget-${config.id}`}
      className={cn(
        "bg-background border border-border flex flex-col overflow-hidden min-h-0",
        sizeClasses[config.size]
      )}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0">
        <div className="flex items-center gap-2">
          {config.icon}
          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground">{config.title}</span>
        </div>
      </div>
      <div className="flex-1 overflow-auto min-h-0">
        {children}
      </div>
    </div>
  );
}
