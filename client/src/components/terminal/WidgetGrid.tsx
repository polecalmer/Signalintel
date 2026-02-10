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
    moveToIndex,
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
  cycleSize,
  renderWidget,
}: {
  widgets: WidgetConfig[];
  reorder: (fromId: string, toId: string) => void;
  moveToIndex: (fromId: string, toIndex: number) => void;
  cycleSize: (id: string) => void;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const visibleWidgets = [...widgets]
    .filter(w => w.visible)
    .sort((a, b) => a.order - b.order);

  const clearDrag = useCallback(() => {
    setDragState(null);
    setDropIndex(null);
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent, id: string) => {
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;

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
      if (dragState && dropIndex !== null) {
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
      }
      clearDrag();
    };

    const onCancel = () => clearDrag();

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onCancel);

    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onCancel);
    };
  }, [dragState, dropIndex, visibleWidgets, reorder, moveToIndex, clearDrag, findDropIndex]);

  const hasMoved = dragState ? Math.hypot(dragState.curX - dragState.startX, dragState.curY - dragState.startY) > 4 : false;

  const dragIdx = dragState ? visibleWidgets.findIndex(w => w.id === dragState.id) : -1;

  return (
    <div
      ref={containerRef}
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 auto-rows-min",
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

        const isUncapped = w.id === "pitch";
        const heightClass = isUncapped
          ? ""
          : w.size === "sm" ? "min-h-[180px] max-h-[320px]" :
            w.size === "md" ? "min-h-[220px] max-h-[400px]" :
            "min-h-[260px] max-h-[500px]";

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
                "bg-background border flex flex-col overflow-hidden transition-all duration-150",
                colSpan,
                heightClass,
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

              <div className="flex-1 overflow-auto min-h-0">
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
