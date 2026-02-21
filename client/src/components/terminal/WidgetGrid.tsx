import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  GripVertical,
  RotateCcw,
  ChevronDown,
  Check,
} from "lucide-react";

export interface WidgetConfig {
  id: string;
  title: string;
  icon?: React.ReactNode;
  visible: boolean;
  order: number;
  size: "sm" | "md" | "lg" | "full";
  cols?: 1 | 2 | 3;
  rows?: 1 | 2 | 3;
  minSize?: "sm" | "md" | "lg";
}

const VISIBILITY_KEY = "bespoke-widget-visibility-v5";
const ORDER_KEY = "bespoke-widget-order-v6";

const ROW_HEIGHT = 200;

function getGridCols(): number {
  if (typeof window === "undefined") return 3;
  const w = window.innerWidth;
  if (w >= 1024) return 3;
  if (w >= 640) return 2;
  return 1;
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

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
    cols: (w.cols ?? 1) as 1 | 2 | 3,
    rows: (w.rows ?? 1) as 1 | 2 | 3,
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

  const resetLayout = useCallback(() => {
    localStorage.removeItem(VISIBILITY_KEY);
    localStorage.removeItem(ORDER_KEY);
    const vis: Record<string, boolean> = {};
    defaultWidgets.forEach(w => {
      vis[w.id] = w.visible;
    });
    setVisibility(vis);
    setOrder(defaultWidgets.map(w => w.id));
  }, [defaultWidgets]);

  return {
    widgets,
    toggleWidget,
    reorder,
    moveToIndex,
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
          "flex items-center gap-1.5 h-6 px-2 text-[10px] rounded-lg transition-colors normal-case",
          open
            ? "bg-white/[0.08] text-foreground"
            : "bg-white/[0.04] text-muted-foreground hover:text-foreground hover:bg-white/[0.06]"
        )}
        data-testid="button-customize-widgets"
      >
        <LayoutGrid className="w-3 h-3" />
        Widgets
        <ChevronDown className={cn("w-3 h-3 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          className="absolute top-full right-0 mt-1 z-50 w-64 bg-background/95 backdrop-blur-xl shadow-xl shadow-black/40 rounded-2xl overflow-hidden"
          data-testid="widget-dropdown"
        >
          <div className="px-3 py-2 bg-gradient-to-r from-purple-500/10 to-blue-500/10">
            <span className="text-[10px] font-bold text-muted-foreground">
              Toggle Widgets
            </span>
          </div>

          <div className="py-1 max-h-[300px] overflow-y-auto">
            {widgets.map(w => (
              <button
                key={w.id}
                onClick={() => onToggle(w.id)}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-white/[0.06] transition-colors text-left"
                data-testid={`widget-toggle-${w.id}`}
              >
                <div className={cn(
                  "w-4 h-4 border rounded flex items-center justify-center shrink-0 transition-colors",
                  w.visible
                    ? "border-emerald-500 bg-emerald-500/20"
                    : "border-white/[0.04]"
                )}>
                  {w.visible && <Check className="w-3 h-3 text-emerald-400" />}
                </div>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-muted-foreground shrink-0">{w.icon}</span>
                  <span className="text-[11px] truncate text-foreground">{w.title}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="px-3 py-2 bg-white/[0.02]">
            <button
              onClick={() => { onReset(); setOpen(false); }}
              className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground transition-colors"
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

interface DragData {
  id: string;
  offsetX: number;
  offsetY: number;
  curX: number;
  curY: number;
  width: number;
  startX: number;
  startY: number;
  dropIdx: number | null;
}

export function WidgetGrid({
  widgets,
  reorder,
  moveToIndex,
  renderWidget,
}: {
  widgets: (WidgetConfig & { cols: number; rows: number })[];
  reorder: (fromId: string, toId: string) => void;
  moveToIndex: (fromId: string, toIndex: number) => void;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<DragData | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [, forceRender] = useState(0);

  const visibleWidgets = useMemo(() =>
    [...widgets]
      .filter(w => w.visible)
      .sort((a, b) => a.order - b.order),
    [widgets]
  );

  const visibleWidgetsRef = useRef(visibleWidgets);
  visibleWidgetsRef.current = visibleWidgets;

  const reorderRef = useRef(reorder);
  reorderRef.current = reorder;
  const moveToIndexRef = useRef(moveToIndex);
  moveToIndexRef.current = moveToIndex;

  const findDropIndex = useCallback((clientX: number, clientY: number, dragId: string): number => {
    const vw = visibleWidgetsRef.current;
    let bestIdx = vw.length;
    let bestDist = Infinity;

    for (let i = 0; i < vw.length; i++) {
      const w = vw[i];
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
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent, id: string) => {
    const target = e.target as HTMLElement;
    if (target.closest("button")) return;

    e.preventDefault();
    e.stopPropagation();

    const handleEl = e.currentTarget as HTMLElement;
    handleEl.setPointerCapture(e.pointerId);

    const el = widgetRefs.current.get(id);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const pointerId = e.pointerId;

    dragRef.current = {
      id,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      curX: e.clientX,
      curY: e.clientY,
      width: rect.width,
      startX: e.clientX,
      startY: e.clientY,
      dropIdx: null,
    };

    const onMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      ev.preventDefault();
      drag.curX = ev.clientX;
      drag.curY = ev.clientY;
      const moved = Math.hypot(drag.curX - drag.startX, drag.curY - drag.startY) > 4;
      if (moved) {
        drag.dropIdx = findDropIndex(ev.clientX, ev.clientY, drag.id);
      }
      if (ghostRef.current && moved) {
        ghostRef.current.style.left = `${drag.curX - drag.offsetX}px`;
        ghostRef.current.style.top = `${drag.curY - drag.offsetY}px`;
        ghostRef.current.style.width = `${Math.min(drag.width, 320)}px`;
        ghostRef.current.style.display = "flex";
      }
      forceRender(c => c + 1);
    };

    const finishDrag = () => {
      cleanup();
      const drag = dragRef.current;
      if (!drag) return;
      const hasDragged = Math.hypot(drag.curX - drag.startX, drag.curY - drag.startY) > 4;
      const dIdx = drag.dropIdx;
      if (hasDragged && dIdx !== null) {
        const vw = visibleWidgetsRef.current;
        const currentIdx = vw.findIndex(w => w.id === drag.id);
        const adjustedIdx = dIdx > currentIdx ? dIdx - 1 : dIdx;
        if (adjustedIdx !== currentIdx && adjustedIdx >= 0) {
          const allIds = vw.map(w => w.id);
          allIds.splice(currentIdx, 1);
          const targetId = allIds[Math.min(adjustedIdx, allIds.length - 1)];
          if (targetId) {
            reorderRef.current(drag.id, targetId);
          } else {
            moveToIndexRef.current(drag.id, allIds.length);
          }
        }
      }
      dragRef.current = null;
      if (ghostRef.current) ghostRef.current.style.display = "none";
      forceRender(c => c + 1);
    };

    const cancelDrag = () => {
      cleanup();
      dragRef.current = null;
      if (ghostRef.current) ghostRef.current.style.display = "none";
      forceRender(c => c + 1);
    };

    const cleanup = () => {
      try { handleEl.releasePointerCapture(pointerId); } catch {}
      handleEl.removeEventListener("pointermove", onMove);
      handleEl.removeEventListener("pointerup", finishDrag);
      handleEl.removeEventListener("pointercancel", cancelDrag);
      handleEl.removeEventListener("lostpointercapture", finishDrag);
      window.removeEventListener("blur", cancelDrag);
    };

    handleEl.addEventListener("pointermove", onMove);
    handleEl.addEventListener("pointerup", finishDrag);
    handleEl.addEventListener("pointercancel", cancelDrag);
    handleEl.addEventListener("lostpointercapture", finishDrag);
    window.addEventListener("blur", cancelDrag);
  }, [findDropIndex]);

  const drag = dragRef.current;
  const hasMoved = drag ? Math.hypot(drag.curX - drag.startX, drag.curY - drag.startY) > 4 : false;
  const dragIdx = drag ? visibleWidgets.findIndex(w => w.id === drag.id) : -1;
  const dropIndex = drag?.dropIdx ?? null;

  const colSpanClass = (cols: number) => {
    if (cols >= 3) return "sm:col-span-2 lg:col-span-3";
    if (cols >= 2) return "sm:col-span-2";
    return "col-span-1";
  };

  const rowSpanClass = (rows: number) => {
    if (rows >= 3) return "row-span-3";
    if (rows >= 2) return "row-span-2";
    return "row-span-1";
  };

  const maxHeightForRows = (rows: number) => {
    return ROW_HEIGHT * rows + (rows - 1) * 8;
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 items-start [grid-auto-flow:dense]",
        (drag && hasMoved) && "select-none"
      )}
      style={{ gridAutoRows: `minmax(${ROW_HEIGHT}px, auto)` }}
    >
      {visibleWidgets.map((w, i) => {
        const isBeingDragged = drag?.id === w.id && hasMoved;
        const showDropBefore = hasMoved && dropIndex === i && dragIdx !== i && dragIdx !== i - 1;
        const showDropAfter = hasMoved && dropIndex === visibleWidgets.length && i === visibleWidgets.length - 1 && dragIdx !== i;

        return (
          <React.Fragment key={w.id}>
            {showDropBefore && (
              <div className="border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 rounded-xl flex items-center justify-center col-span-1 min-h-[60px]">
                <span className="text-[9px] font-mono text-emerald-500/70 uppercase">Drop here</span>
              </div>
            )}

            <div
              ref={(el) => { if (el) widgetRefs.current.set(w.id, el); }}
              data-testid={`widget-${w.id}`}
              className={cn(
                "bg-white/[0.02] backdrop-blur-sm overflow-hidden w-full relative group/widget rounded-2xl shadow-lg shadow-black/30",
                colSpanClass(w.cols),
                rowSpanClass(w.rows),
                isBeingDragged
                  ? "opacity-25 scale-[0.98]"
                  : "hover:bg-white/[0.04]",
                "transition-all duration-200"
              )}
            >
              <div
                className="flex items-center justify-between px-3 py-1.5 bg-white/[0.03] shrink-0 select-none cursor-grab active:cursor-grabbing touch-none"
                onPointerDown={(e) => handlePointerDown(e, w.id)}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3 h-3 text-muted-foreground/40 shrink-0" />
                  {w.icon}
                  <span className="text-[10px] font-bold text-foreground truncate">
                    {w.title}
                  </span>
                </div>
              </div>

              <div
                className="overflow-auto"
                style={{ maxHeight: maxHeightForRows(w.rows) - 32 }}
              >
                {renderWidget(w.id)}
              </div>
            </div>

            {showDropAfter && (
              <div className="border-2 border-dashed border-emerald-500/50 bg-emerald-500/5 rounded-xl flex items-center justify-center col-span-1 min-h-[60px]">
                <span className="text-[9px] font-mono text-emerald-500/70 uppercase">Drop here</span>
              </div>
            )}
          </React.Fragment>
        );
      })}

      <div
        ref={ghostRef}
        className="fixed pointer-events-none z-[999] bg-background/95 border border-emerald-500/60 shadow-xl shadow-emerald-500/10 backdrop-blur-sm rounded-lg items-center gap-2 px-3 py-2"
        style={{ display: "none", height: 38 }}
      >
        <GripVertical className="w-3 h-3 text-emerald-500 shrink-0" />
        <span className="text-[10px] font-bold text-foreground truncate">
          {drag ? visibleWidgets.find(w => w.id === drag.id)?.title : ""}
        </span>
      </div>
    </div>
  );
}
