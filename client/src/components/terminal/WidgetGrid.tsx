import React, { useState, useEffect, useCallback, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  GripVertical,
  RotateCcw,
  ChevronDown,
  Check,
  Maximize,
} from "lucide-react";

export interface WidgetConfig {
  id: string;
  title: string;
  icon?: React.ReactNode;
  visible: boolean;
  order: number;
  size: "sm" | "md" | "lg" | "full";
}

export interface WidgetRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const VISIBILITY_KEY = "bespoke-widget-visibility";
const RECTS_KEY = "bespoke-widget-rects-v2";

const MIN_W = 280;
const MIN_H = 140;

function getDefaultRect(size: WidgetConfig["size"], index: number, containerWidth: number): WidgetRect {
  const gap = 8;
  const cols = containerWidth >= 1024 ? 3 : containerWidth >= 640 ? 2 : 1;
  const colW = Math.floor((containerWidth - gap * (cols - 1)) / cols);
  const col = index % cols;
  const row = Math.floor(index / cols);

  const w = size === "full" ? containerWidth : size === "lg" ? colW * 2 + gap : colW;
  const h = size === "sm" ? 280 : size === "md" ? 340 : 380;
  const x = col * (colW + gap);
  const y = row * (h + gap);

  return { x, y, w: Math.min(w, containerWidth), h };
}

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

  const [rects, setRects] = useState<Record<string, WidgetRect>>(() => {
    try {
      const stored = localStorage.getItem(RECTS_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    return {};
  });

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
  }));

  const toggleWidget = useCallback((id: string) => {
    const updated = { ...visibility, [id]: !visibility[id] };
    setVisibility(updated);
    localStorage.setItem(VISIBILITY_KEY, JSON.stringify(updated));
  }, [visibility]);

  const updateRect = useCallback((id: string, rect: Partial<WidgetRect>) => {
    setRects(prev => {
      const current = prev[id] || { x: 0, y: 0, w: 400, h: 300 };
      const updated = { ...prev, [id]: { ...current, ...rect } };
      localStorage.setItem(RECTS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const getRect = useCallback((id: string): WidgetRect | undefined => {
    return rects[id];
  }, [rects]);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(VISIBILITY_KEY);
    localStorage.removeItem(RECTS_KEY);
    const vis: Record<string, boolean> = {};
    defaultWidgets.forEach(w => { vis[w.id] = w.visible; });
    setVisibility(vis);
    setRects({});
  }, [defaultWidgets]);

  return {
    widgets,
    visibility,
    rects,
    toggleWidget,
    updateRect,
    getRect,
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

type Edge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const EDGE_CURSORS: Record<Edge, string> = {
  n: "cursor-ns-resize",
  s: "cursor-ns-resize",
  e: "cursor-ew-resize",
  w: "cursor-ew-resize",
  ne: "cursor-nesw-resize",
  nw: "cursor-nwse-resize",
  se: "cursor-nwse-resize",
  sw: "cursor-nesw-resize",
};

const EDGE_BODY_CURSORS: Record<Edge, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
  sw: "nesw-resize",
};

function FreeWidget({
  widget,
  rect,
  zIndex,
  onFocus,
  onUpdateRect,
  children,
}: {
  widget: WidgetConfig;
  rect: WidgetRect;
  zIndex: number;
  onFocus: (id: string) => void;
  onUpdateRect: (id: string, rect: Partial<WidgetRect>) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [active, setActive] = useState<"drag" | Edge | null>(null);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) cleanupRef.current();
    };
  }, []);

  const startInteraction = useCallback((e: React.MouseEvent, mode: "drag" | Edge) => {
    e.preventDefault();
    e.stopPropagation();
    onFocus(widget.id);
    setActive(mode);

    const startX = e.clientX;
    const startY = e.clientY;
    const startRect = { ...rect };

    const onMove = (me: MouseEvent) => {
      const dx = me.clientX - startX;
      const dy = me.clientY - startY;

      if (mode === "drag") {
        onUpdateRect(widget.id, {
          x: Math.max(0, startRect.x + dx),
          y: Math.max(0, startRect.y + dy),
        });
        return;
      }

      let newX = startRect.x;
      let newY = startRect.y;
      let newW = startRect.w;
      let newH = startRect.h;

      if (mode.includes("e")) newW = Math.max(MIN_W, startRect.w + dx);
      if (mode.includes("w")) {
        newW = Math.max(MIN_W, startRect.w - dx);
        if (newW > MIN_W) newX = startRect.x + dx;
      }
      if (mode.includes("s")) newH = Math.max(MIN_H, startRect.h + dy);
      if (mode.includes("n")) {
        newH = Math.max(MIN_H, startRect.h - dy);
        if (newH > MIN_H) newY = startRect.y + dy;
      }

      onUpdateRect(widget.id, { x: Math.max(0, newX), y: Math.max(0, newY), w: newW, h: newH });
    };

    const cleanup = () => {
      setActive(null);
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      window.removeEventListener("blur", cleanup);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      cleanupRef.current = null;
    };

    const onUp = () => cleanup();

    cleanupRef.current = cleanup;
    document.body.style.cursor = mode === "drag" ? "grabbing" : EDGE_BODY_CURSORS[mode as Edge];
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    window.addEventListener("blur", cleanup);
  }, [rect, widget.id, onUpdateRect, onFocus]);

  const edges: { edge: Edge; className: string }[] = [
    { edge: "n", className: "absolute top-0 left-2 right-2 h-1 cursor-ns-resize z-10" },
    { edge: "s", className: "absolute bottom-0 left-2 right-2 h-1 cursor-ns-resize z-10" },
    { edge: "e", className: "absolute top-2 bottom-2 right-0 w-1 cursor-ew-resize z-10" },
    { edge: "w", className: "absolute top-2 bottom-2 left-0 w-1 cursor-ew-resize z-10" },
    { edge: "nw", className: "absolute top-0 left-0 w-2 h-2 cursor-nwse-resize z-20" },
    { edge: "ne", className: "absolute top-0 right-0 w-2 h-2 cursor-nesw-resize z-20" },
    { edge: "sw", className: "absolute bottom-0 left-0 w-2 h-2 cursor-nesw-resize z-20" },
    { edge: "se", className: "absolute bottom-0 right-0 w-3 h-3 cursor-nwse-resize z-20" },
  ];

  return (
    <div
      ref={ref}
      data-testid={`widget-${widget.id}`}
      className={cn(
        "absolute bg-background border flex flex-col overflow-hidden group/widget",
        active === "drag" ? "border-emerald-500/50 shadow-lg shadow-emerald-500/10" :
        active ? "border-emerald-500/40 ring-1 ring-emerald-500/20" :
        "border-border hover:border-border/80"
      )}
      style={{
        left: `${rect.x}px`,
        top: `${rect.y}px`,
        width: `${rect.w}px`,
        height: `${rect.h}px`,
        zIndex,
      }}
      onMouseDown={() => onFocus(widget.id)}
    >
      <div
        className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0 select-none cursor-grab active:cursor-grabbing"
        onMouseDown={(e) => startInteraction(e, "drag")}
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical className="w-3 h-3 text-muted-foreground/40 shrink-0" />
          {widget.icon}
          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground truncate">
            {widget.title}
          </span>
        </div>
        <span className="text-[7px] font-mono text-muted-foreground/20 tabular-nums shrink-0 ml-2">
          {Math.round(rect.w)}x{Math.round(rect.h)}
        </span>
      </div>

      <div className="flex-1 overflow-auto min-h-0">
        {children}
      </div>

      {edges.map(({ edge, className }) => (
        <div
          key={edge}
          className={className}
          onMouseDown={(e) => startInteraction(e, edge)}
        />
      ))}

      <div
        className="absolute bottom-0 right-0 w-3 h-3 z-30 cursor-nwse-resize group/corner"
        onMouseDown={(e) => startInteraction(e, "se")}
      >
        <svg className="w-3 h-3 text-muted-foreground/20 group-hover/corner:text-emerald-500/60 transition-colors" viewBox="0 0 12 12">
          <path d="M11 1L1 11M11 5L5 11M11 9L9 11" stroke="currentColor" strokeWidth="1.5" fill="none" />
        </svg>
      </div>
    </div>
  );
}

export function WidgetGrid({
  widgets,
  rects,
  onUpdateRect,
  getRect,
  renderWidget,
}: {
  widgets: WidgetConfig[];
  rects: Record<string, WidgetRect>;
  onUpdateRect: (id: string, rect: Partial<WidgetRect>) => void;
  getRect: (id: string) => WidgetRect | undefined;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const visibleWidgets = widgets.filter(w => w.visible);
  const [focusStack, setFocusStack] = useState<string[]>([]);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!containerRef.current || initialized) return;
    const cw = containerRef.current.clientWidth;
    if (cw <= 0) return;

    let visIdx = 0;
    for (const w of visibleWidgets) {
      if (!getRect(w.id)) {
        const defRect = getDefaultRect(w.size, visIdx, cw);
        onUpdateRect(w.id, defRect);
      }
      visIdx++;
    }
    setInitialized(true);
  }, [visibleWidgets, getRect, onUpdateRect, initialized]);

  const bringToFront = useCallback((id: string) => {
    setFocusStack(prev => {
      const filtered = prev.filter(fid => fid !== id);
      return [...filtered, id];
    });
  }, []);

  const canvasHeight = Math.max(
    800,
    ...visibleWidgets.map(w => {
      const r = getRect(w.id);
      return r ? r.y + r.h + 20 : 0;
    })
  );

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: `${canvasHeight}px` }}
    >
      {visibleWidgets.map(w => {
        const r = getRect(w.id);
        if (!r) return null;

        const zBase = 10;
        const zFocus = focusStack.indexOf(w.id);
        const z = zBase + (zFocus >= 0 ? zFocus + 1 : 0);

        return (
          <FreeWidget
            key={w.id}
            widget={w}
            rect={r}
            zIndex={z}
            onFocus={bringToFront}
            onUpdateRect={onUpdateRect}
          >
            {renderWidget(w.id)}
          </FreeWidget>
        );
      })}
    </div>
  );
}
