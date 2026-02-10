import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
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
  minSize?: "sm" | "md" | "lg";
}

const VISIBILITY_KEY = "bespoke-widget-visibility";
const ORDER_KEY = "bespoke-widget-order-v3";
const SIZE_KEY = "bespoke-widget-sizes-v5";

const SIZE_CYCLE: WidgetConfig["size"][] = ["sm", "md", "lg"];

const SIZE_LABELS: Record<string, string> = {
  sm: "1 col",
  md: "1 col",
  lg: "2 col",
  full: "2 col",
};

function sizeToSpan(size: string): number {
  return (size === "lg" || size === "full") ? 2 : 1;
}

function spanToSize(span: number): WidgetConfig["size"] {
  return span >= 2 ? "lg" : "sm";
}

function clampSize(size: WidgetConfig["size"], minSize?: string): WidgetConfig["size"] {
  if (!minSize) return size;
  const sizeIdx = SIZE_CYCLE.indexOf(size);
  const minIdx = SIZE_CYCLE.indexOf(minSize as any);
  if (minIdx < 0) return size;
  if (sizeIdx < minIdx) return SIZE_CYCLE[minIdx];
  return size;
}

function getGridCols(): number {
  if (typeof window === "undefined") return 3;
  const w = window.innerWidth;
  if (w >= 1024) return 3;
  if (w >= 640) return 2;
  return 1;
}

function repackSizes(
  widgets: { id: string; size: WidgetConfig["size"]; minSize?: string }[],
  totalCols: number
): Record<string, WidgetConfig["size"]> {
  if (totalCols <= 1) return {};

  const updates: Record<string, WidgetConfig["size"]> = {};
  let col = 0;
  let rowWidgets: { id: string; span: number; minSize?: string }[] = [];

  const flushRow = () => {
    if (rowWidgets.length === 0) return;
    const used = rowWidgets.reduce((s, w) => s + w.span, 0);
    const remaining = totalCols - used;
    if (remaining > 0) {
      const last = rowWidgets[rowWidgets.length - 1];
      const newSpan = Math.min(last.span + remaining, 2);
      if (newSpan !== last.span) {
        const newSize = spanToSize(newSpan);
        const clamped = clampSize(newSize, last.minSize);
        updates[last.id] = clamped;
        last.span = sizeToSpan(clamped);
      }
    }
  };

  for (const w of widgets) {
    const span = sizeToSpan(w.size);

    if (col + span > totalCols) {
      flushRow();
      col = 0;
      rowWidgets = [];
    }

    rowWidgets.push({ id: w.id, span, minSize: w.minSize });
    col += span;

    if (col >= totalCols) {
      flushRow();
      col = 0;
      rowWidgets = [];
    }
  }

  flushRow();
  return updates;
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
      if (stored) {
        const parsed = JSON.parse(stored);
        const enforced: Record<string, WidgetConfig["size"]> = {};
        for (const [id, size] of Object.entries(parsed)) {
          const widget = defaultWidgets.find(w => w.id === id);
          enforced[id] = clampSize(size as WidgetConfig["size"], widget?.minSize);
        }
        return enforced;
      }
    } catch {}
    const s: Record<string, WidgetConfig["size"]> = {};
    defaultWidgets.forEach(w => { s[w.id] = w.size; });
    return s;
  });

  const applyRepack = useCallback((currentSizes: Record<string, WidgetConfig["size"]>, currentOrder: string[]) => {
    const totalCols = getGridCols();
    if (totalCols <= 1) return currentSizes;

    const visibleOrdered = currentOrder
      .filter(id => {
        const vis = visibility[id];
        const def = defaultWidgets.find(w => w.id === id);
        return vis ?? def?.visible ?? false;
      })
      .map(id => {
        const def = defaultWidgets.find(w => w.id === id);
        return {
          id,
          size: clampSize(currentSizes[id] ?? def?.size ?? "sm", def?.minSize),
          minSize: def?.minSize,
        };
      });

    const updates = repackSizes(visibleOrdered, totalCols);
    if (Object.keys(updates).length === 0) return currentSizes;

    const merged = { ...currentSizes, ...updates };
    localStorage.setItem(SIZE_KEY, JSON.stringify(merged));
    return merged;
  }, [defaultWidgets, visibility]);

  useEffect(() => {
    setSizes(prev => applyRepack(prev, order));
  }, [order, visibility]);

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
    size: clampSize(sizes[w.id] ?? w.size, w.minSize),
    order: order.indexOf(w.id) >= 0 ? order.indexOf(w.id) : w.order,
  }));

  const toggleWidget = useCallback((id: string) => {
    const updated = { ...visibility, [id]: !visibility[id] };
    setVisibility(updated);
    localStorage.setItem(VISIBILITY_KEY, JSON.stringify(updated));
  }, [visibility]);

  const moveToIndex = useCallback((fromId: string, toIndex: number) => {
    setOrder(prev => {
      const arr = [...prev];
      const fromIdx = arr.indexOf(fromId);
      if (fromIdx < 0) return prev;
      arr.splice(fromIdx, 1);
      arr.splice(toIndex, 0, fromId);
      localStorage.setItem(ORDER_KEY, JSON.stringify(arr));
      return arr;
    });
  }, []);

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

  const setSize = useCallback((id: string, size: WidgetConfig["size"]) => {
    const widget = defaultWidgets.find(w => w.id === id);
    const clamped = clampSize(size, widget?.minSize);
    setSizes(prev => {
      const updated = { ...prev, [id]: clamped };
      const repacked = applyRepack(updated, order);
      return repacked;
    });
  }, [defaultWidgets, order, applyRepack]);

  const cycleSize = useCallback((id: string) => {
    const widget = defaultWidgets.find(w => w.id === id);
    const minSize = widget?.minSize || "sm";
    const minIdx = SIZE_CYCLE.indexOf(minSize);

    setSizes(prev => {
      const current = prev[id] || "sm";
      const currentIdx = SIZE_CYCLE.indexOf(current);
      let nextIdx = (currentIdx + 1) % SIZE_CYCLE.length;
      if (nextIdx < minIdx) nextIdx = minIdx;
      const next = SIZE_CYCLE[nextIdx];
      const updated = { ...prev, [id]: next };
      const repacked = applyRepack(updated, order);
      return repacked;
    });
  }, [defaultWidgets, order, applyRepack]);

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
    moveToIndex,
    setSize,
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

interface DragState {
  id: string;
  offsetX: number;
  offsetY: number;
  curX: number;
  curY: number;
  width: number;
  startX: number;
  startY: number;
}

export function WidgetGrid({
  widgets,
  reorder,
  moveToIndex,
  setSize,
  cycleSize,
  renderWidget,
}: {
  widgets: WidgetConfig[];
  reorder: (fromId: string, toId: string) => void;
  moveToIndex: (fromId: string, toIndex: number) => void;
  setSize: (id: string, size: WidgetConfig["size"]) => void;
  cycleSize: (id: string) => void;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const visibleWidgets = useMemo(() =>
    [...widgets]
      .filter(w => w.visible)
      .sort((a, b) => a.order - b.order),
    [widgets]
  );

  const clearDrag = useCallback(() => {
    setDragState(null);
    setDropIndex(null);
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent, id: string) => {
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;

    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);

    const el = widgetRefs.current.get(id);
    if (!el) return;

    const rect = el.getBoundingClientRect();

    setDragState({
      id,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      curX: e.clientX,
      curY: e.clientY,
      width: rect.width,
      startX: e.clientX,
      startY: e.clientY,
    });
  }, []);

  const findDropIndex = useCallback((clientX: number, clientY: number, dragId: string): number => {
    let bestIdx = visibleWidgets.length;
    let bestDist = Infinity;

    for (let i = 0; i < visibleWidgets.length; i++) {
      const w = visibleWidgets[i];
      if (w.id === dragId) continue;
      const el = widgetRefs.current.get(w.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();

      const midX = rect.left + rect.width / 2;
      const midY = rect.top + rect.height / 2;

      const isBefore = clientY < midY || (Math.abs(clientY - midY) < rect.height / 2 && clientX < midX);
      const targetIdx = isBefore ? i : i + 1;

      const dist = Math.hypot(clientX - midX, clientY - midY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = targetIdx;
      }
    }

    return bestIdx;
  }, [visibleWidgets]);

  useEffect(() => {
    if (!dragState) return;

    const onMove = (e: PointerEvent) => {
      setDragState(prev => prev ? { ...prev, curX: e.clientX, curY: e.clientY } : null);
      const idx = findDropIndex(e.clientX, e.clientY, dragState.id);
      setDropIndex(idx);
    };

    const onUp = () => {
      if (!dragState) { clearDrag(); return; }

      const hasDragged = Math.hypot(dragState.curX - dragState.startX, dragState.curY - dragState.startY) > 4;
      if (!hasDragged || dropIndex === null) { clearDrag(); return; }

      const currentIdx = visibleWidgets.findIndex(w => w.id === dragState.id);
      const adjustedIdx = dropIndex > currentIdx ? dropIndex - 1 : dropIndex;

      if (adjustedIdx !== currentIdx && adjustedIdx >= 0) {
        const allIds = visibleWidgets.map(w => w.id);
        allIds.splice(currentIdx, 1);
        const targetId = allIds[Math.min(adjustedIdx, allIds.length - 1)];
        if (targetId) {
          reorder(dragState.id, targetId);
        } else {
          moveToIndex(dragState.id, allIds.length);
        }
      }

      clearDrag();
    };

    const onCancel = () => clearDrag();

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
    document.addEventListener("lostpointercapture", onUp);
    window.addEventListener("blur", onCancel);

    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      document.removeEventListener("lostpointercapture", onUp);
      window.removeEventListener("blur", onCancel);
    };
  }, [dragState, dropIndex, visibleWidgets, reorder, moveToIndex, clearDrag, findDropIndex]);

  const hasMoved = dragState ? Math.hypot(dragState.curX - dragState.startX, dragState.curY - dragState.startY) > 4 : false;

  const dragIdx = dragState ? visibleWidgets.findIndex(w => w.id === dragState.id) : -1;

  return (
    <div
      ref={containerRef}
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 auto-rows-min items-start",
        dragState && hasMoved && "select-none"
      )}
    >
      {visibleWidgets.map((w, i) => {
        const isBeingDragged = dragState?.id === w.id && hasMoved;
        const showDropBefore = hasMoved && dropIndex === i && dragIdx !== i && dragIdx !== i - 1;
        const showDropAfter = hasMoved && dropIndex === visibleWidgets.length && i === visibleWidgets.length - 1 && dragIdx !== i;

        const colSpan =
          (w.size === "full" || w.size === "lg") ? "col-span-2" :
          "col-span-1";

        const heightClass = "";

        return (
          <React.Fragment key={w.id}>
            {showDropBefore && (
              <div className={cn("border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 flex items-center justify-center transition-all", colSpan, "min-h-[60px]")}>
                <span className="text-[9px] font-mono text-emerald-500/70 uppercase">Drop here</span>
              </div>
            )}

            <div
              ref={(el) => { if (el) widgetRefs.current.set(w.id, el); }}
              data-testid={`widget-${w.id}`}
              className={cn(
                "bg-background border overflow-hidden transition-all duration-150 w-full",
                colSpan,
                isBeingDragged
                  ? "opacity-25 border-dashed border-muted-foreground/20 scale-[0.98]"
                  : "border-border"
              )}
            >
              <div
                className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0 select-none cursor-grab active:cursor-grabbing touch-none"
                onPointerDown={(e) => handlePointerDown(e, w.id)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3 h-3 text-muted-foreground/40 shrink-0" />
                  {w.icon}
                  <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground truncate">
                    {w.title}
                  </span>
                </div>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); cycleSize(w.id); }}
                  onPointerDown={(e) => e.stopPropagation()}
                  className="flex items-center gap-1.5 text-[9px] font-mono border border-border bg-secondary/20 hover:bg-secondary/50 hover:border-foreground/30 text-muted-foreground hover:text-foreground transition-all px-2 py-0.5 cursor-pointer"
                  title="Click to resize"
                  data-testid={`widget-resize-${w.id}`}
                >
                  {w.size === "lg" ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                  <span className="uppercase font-bold">{SIZE_LABELS[w.size]}</span>
                </button>
              </div>

              <div className={cn(
                "overflow-auto",
                w.id === "pitch" || w.id === "intel-feed" ? "" : "max-h-[400px]"
              )}>
                {renderWidget(w.id)}
              </div>
            </div>

            {showDropAfter && (
              <div className={cn("border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 flex items-center justify-center transition-all col-span-1 min-h-[60px]")}>
                <span className="text-[9px] font-mono text-emerald-500/70 uppercase">Drop here</span>
              </div>
            )}
          </React.Fragment>
        );
      })}

      {dragState && hasMoved && (
        <div
          className="fixed pointer-events-none z-[999] bg-background/95 border border-emerald-500/60 shadow-xl shadow-emerald-500/10 backdrop-blur-sm flex items-center gap-2 px-3 py-2"
          style={{
            left: dragState.curX - dragState.offsetX,
            top: dragState.curY - dragState.offsetY,
            width: Math.min(dragState.width, 320),
            height: 38,
          }}
        >
          <GripVertical className="w-3 h-3 text-emerald-500 shrink-0" />
          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground truncate">
            {visibleWidgets.find(w => w.id === dragState.id)?.title}
          </span>
        </div>
      )}
    </div>
  );
}
