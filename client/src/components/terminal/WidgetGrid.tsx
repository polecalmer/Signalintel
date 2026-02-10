import React, { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  GripVertical,
  RotateCcw,
  ChevronDown,
  Check,
  Maximize2,
  Minimize2,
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
const SIZE_KEY = "bespoke-widget-sizes-v3";

const SIZE_CYCLE: WidgetConfig["size"][] = ["sm", "md", "lg"];

const SIZE_LABELS: Record<string, string> = {
  sm: "1 col",
  md: "1 col+",
  lg: "2 col",
  full: "2 col",
};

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
      if (stored) return JSON.parse(stored);
    } catch {}
    return defaultWidgets.map(w => w.id);
  });

  const [sizes, setSizes] = useState<Record<string, WidgetConfig["size"]>>(() => {
    try {
      const stored = localStorage.getItem(SIZE_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    const s: Record<string, WidgetConfig["size"]> = {};
    defaultWidgets.forEach(w => { s[w.id] = w.size; });
    return s;
  });

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
    size: sizes[w.id] ?? w.size,
    order: order.indexOf(w.id) >= 0 ? order.indexOf(w.id) : w.order,
  }));

  const toggleWidget = useCallback((id: string) => {
    const updated = { ...visibility, [id]: !visibility[id] };
    setVisibility(updated);
    localStorage.setItem(VISIBILITY_KEY, JSON.stringify(updated));
  }, [visibility]);

  const reorder = useCallback((fromId: string, toId: string) => {
    setOrder(prev => {
      const arr = [...prev];
      const fromIdx = arr.indexOf(fromId);
      const toIdx = arr.indexOf(toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, fromId);
      localStorage.setItem(ORDER_KEY, JSON.stringify(arr));
      return arr;
    });
  }, []);

  const cycleSize = useCallback((id: string) => {
    setSizes(prev => {
      const current = prev[id] || "sm";
      const idx = SIZE_CYCLE.indexOf(current);
      const next = SIZE_CYCLE[(idx + 1) % SIZE_CYCLE.length];
      const updated = { ...prev, [id]: next };
      localStorage.setItem(SIZE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(VISIBILITY_KEY);
    localStorage.removeItem(ORDER_KEY);
    localStorage.removeItem(SIZE_KEY);
    const vis: Record<string, boolean> = {};
    const s: Record<string, WidgetConfig["size"]> = {};
    defaultWidgets.forEach(w => { vis[w.id] = w.visible; s[w.id] = w.size; });
    setVisibility(vis);
    setOrder(defaultWidgets.map(w => w.id));
    setSizes(s);
  }, [defaultWidgets]);

  return {
    widgets,
    toggleWidget,
    reorder,
    cycleSize,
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

function GridWidget({
  widget,
  onCycleSize,
  onDragStart,
  onDragOver,
  onDrop,
  children,
}: {
  widget: WidgetConfig;
  onCycleSize: (id: string) => void;
  onDragStart: (id: string) => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDrop: (id: string) => void;
  children: React.ReactNode;
}) {
  const colSpan =
    (widget.size === "full" || widget.size === "lg") ? "col-span-2" :
    "col-span-1";

  const isUncapped = widget.id === "pitch";

  const heightClass = isUncapped
    ? ""
    : widget.size === "sm" ? "min-h-[180px] max-h-[320px]" :
      widget.size === "md" ? "min-h-[220px] max-h-[400px]" :
      "min-h-[260px] max-h-[500px]";

  return (
    <div
      data-testid={`widget-${widget.id}`}
      draggable
      onDragStart={() => onDragStart(widget.id)}
      onDragOver={(e) => onDragOver(e, widget.id)}
      onDrop={() => onDrop(widget.id)}
      className={cn(
        "bg-background border border-border flex flex-col overflow-hidden transition-all",
        colSpan,
        heightClass
      )}
    >
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0 select-none cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical className="w-3 h-3 text-muted-foreground/40 shrink-0" />
          {widget.icon}
          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground truncate">
            {widget.title}
          </span>
        </div>
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); onCycleSize(widget.id); }}
          onMouseDown={(e) => e.stopPropagation()}
          className="flex items-center gap-1.5 text-[9px] font-mono border border-border bg-secondary/20 hover:bg-secondary/50 hover:border-foreground/30 text-muted-foreground hover:text-foreground transition-all px-2 py-0.5 cursor-pointer"
          title="Click to resize"
          data-testid={`widget-resize-${widget.id}`}
        >
          {widget.size === "lg" ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          <span className="uppercase font-bold">{SIZE_LABELS[widget.size]}</span>
        </button>
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        {children}
      </div>
    </div>
  );
}

export function WidgetGrid({
  widgets,
  reorder,
  cycleSize,
  renderWidget,
}: {
  widgets: WidgetConfig[];
  reorder: (fromId: string, toId: string) => void;
  cycleSize: (id: string) => void;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const [dragId, setDragId] = useState<string | null>(null);

  const visibleWidgets = [...widgets]
    .filter(w => w.visible)
    .sort((a, b) => a.order - b.order);

  const handleDragStart = (id: string) => setDragId(id);

  const handleDragOver = (e: React.DragEvent, _id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (targetId: string) => {
    if (dragId && dragId !== targetId) {
      reorder(dragId, targetId);
    }
    setDragId(null);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 auto-rows-min">
      {visibleWidgets.map(w => (
        <GridWidget
          key={w.id}
          widget={w}
          onCycleSize={cycleSize}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          {renderWidget(w.id)}
        </GridWidget>
      ))}
    </div>
  );
}
