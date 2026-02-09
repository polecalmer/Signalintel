import React, { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  GripVertical,
  RotateCcw,
  ChevronDown,
  Check,
  ChevronUp,
  Minimize2,
  Maximize2,
} from "lucide-react";

export interface WidgetConfig {
  id: string;
  title: string;
  icon?: React.ReactNode;
  visible: boolean;
  order: number;
  size: "sm" | "md" | "lg" | "full";
}

const VISIBILITY_KEY = "bespoke-widget-visibility";
const ORDER_KEY = "bespoke-widget-order-v3";
const COLLAPSED_KEY = "bespoke-widget-collapsed";

export function useWidgetLayout(defaultWidgets: WidgetConfig[]) {
  const [visibility, setVisibility] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem(VISIBILITY_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    const vis: Record<string, boolean> = {};
    defaultWidgets.forEach(w => { vis[w.id] = w.visible; });
    return vis;
  });

  const [order, setOrder] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(ORDER_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        const ids = new Set(defaultWidgets.map(w => w.id));
        const valid = parsed.filter(id => ids.has(id));
        const missing = defaultWidgets.filter(w => !valid.includes(w.id)).map(w => w.id);
        return [...valid, ...missing];
      }
    } catch {}
    return defaultWidgets.map(w => w.id);
  });

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      const stored = localStorage.getItem(COLLAPSED_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return {};
  });

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
  }));

  const orderedWidgets = [...widgets].sort((a, b) => {
    const ai = order.indexOf(a.id);
    const bi = order.indexOf(b.id);
    return ai - bi;
  });

  const toggleWidget = useCallback((id: string) => {
    const updated = { ...visibility, [id]: !visibility[id] };
    setVisibility(updated);
    localStorage.setItem(VISIBILITY_KEY, JSON.stringify(updated));
  }, [visibility]);

  const toggleCollapsed = useCallback((id: string) => {
    const updated = { ...collapsed, [id]: !collapsed[id] };
    setCollapsed(updated);
    localStorage.setItem(COLLAPSED_KEY, JSON.stringify(updated));
  }, [collapsed]);

  const moveWidget = useCallback((id: string, direction: "up" | "down") => {
    const idx = order.indexOf(id);
    if (idx === -1) return;
    const newIdx = direction === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= order.length) return;
    const newOrder = [...order];
    [newOrder[idx], newOrder[newIdx]] = [newOrder[newIdx], newOrder[idx]];
    setOrder(newOrder);
    localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder));
  }, [order]);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(VISIBILITY_KEY);
    localStorage.removeItem(ORDER_KEY);
    localStorage.removeItem(COLLAPSED_KEY);
    const vis: Record<string, boolean> = {};
    defaultWidgets.forEach(w => { vis[w.id] = w.visible; });
    setVisibility(vis);
    setOrder(defaultWidgets.map(w => w.id));
    setCollapsed({});
  }, [defaultWidgets]);

  return {
    widgets: orderedWidgets,
    visibility,
    collapsed,
    toggleWidget,
    toggleCollapsed,
    moveWidget,
    resetLayout,
  };
}

export function WidgetDropdown({
  widgets,
  onToggle,
  onReset,
}: {
  widgets: WidgetConfig[];
  onToggle: (id: string) => void;
  onReset: () => void;
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-1.5 h-6 px-2 text-[10px] font-mono uppercase border transition-colors",
          open
            ? "border-foreground/40 bg-secondary/30 text-foreground"
            : "border-border text-muted-foreground hover:text-foreground hover:bg-secondary/20"
        )}
        data-testid="button-customize-widgets"
      >
        <LayoutGrid className="w-3 h-3" />
        Widgets
        <ChevronDown className={cn("w-3 h-3 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          className="absolute top-full right-0 mt-1 z-50 w-64 bg-background border border-border shadow-xl"
          data-testid="widget-dropdown"
        >
          <div className="px-3 py-2 border-b border-border bg-secondary/10">
            <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-muted-foreground">
              Toggle Widgets
            </span>
          </div>

          <div className="py-1 max-h-[300px] overflow-y-auto">
            {widgets.map(w => (
              <button
                key={w.id}
                onClick={() => onToggle(w.id)}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-secondary/20 transition-colors text-left"
                data-testid={`widget-toggle-${w.id}`}
              >
                <div className={cn(
                  "w-4 h-4 border flex items-center justify-center shrink-0 transition-colors",
                  w.visible
                    ? "border-emerald-500 bg-emerald-500/20"
                    : "border-border"
                )}>
                  {w.visible && <Check className="w-3 h-3 text-emerald-400" />}
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-muted-foreground shrink-0">{w.icon}</span>
                  <span className="text-[11px] font-mono truncate text-foreground">{w.title}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="px-3 py-2 border-t border-border">
            <button
              onClick={() => { onReset(); setOpen(false); }}
              className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors uppercase"
              data-testid="button-reset-layout"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Layout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function WidgetGrid({
  widgets,
  collapsed,
  onToggleCollapse,
  onMove,
  renderWidget,
}: {
  widgets: WidgetConfig[];
  collapsed: Record<string, boolean>;
  onToggleCollapse: (id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const visibleWidgets = widgets.filter(w => w.visible);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {visibleWidgets.map(w => {
        const isCollapsed = collapsed[w.id] || false;
        const colSpan =
          w.size === "full" ? "md:col-span-2 lg:col-span-3" :
          w.size === "lg" ? "md:col-span-2" :
          "";

        return (
          <div
            key={w.id}
            data-testid={`widget-${w.id}`}
            className={cn(
              "bg-background border border-border flex flex-col overflow-hidden transition-all",
              colSpan
            )}
          >
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0 select-none">
              <div className="flex items-center gap-2">
                <GripVertical className="w-3 h-3 text-muted-foreground/50" />
                {w.icon}
                <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground">
                  {w.title}
                </span>
              </div>
              <div className="flex items-center gap-0.5">
                <button
                  onClick={() => onMove(w.id, "up")}
                  className="p-0.5 text-muted-foreground/40 hover:text-foreground transition-colors"
                  title="Move up"
                  data-testid={`widget-move-up-${w.id}`}
                >
                  <ChevronUp className="w-3 h-3" />
                </button>
                <button
                  onClick={() => onMove(w.id, "down")}
                  className="p-0.5 text-muted-foreground/40 hover:text-foreground transition-colors"
                  title="Move down"
                  data-testid={`widget-move-down-${w.id}`}
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
                <button
                  onClick={() => onToggleCollapse(w.id)}
                  className="p-0.5 text-muted-foreground/40 hover:text-foreground transition-colors ml-1"
                  title={isCollapsed ? "Expand" : "Collapse"}
                  data-testid={`widget-collapse-${w.id}`}
                >
                  {isCollapsed ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
                </button>
              </div>
            </div>
            {!isCollapsed && (
              <div className="flex-1 overflow-auto min-h-0">
                {renderWidget(w.id)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
