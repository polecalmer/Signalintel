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
  GripHorizontal,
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

const VISIBILITY_KEY = "bespoke-widget-visibility-v3";
const ORDER_KEY = "bespoke-widget-order-v5";
const SIZE_KEY = "bespoke-widget-sizes-v8";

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

  useEffect(() => {
    localStorage.setItem(SIZE_KEY, JSON.stringify(sizes));
  }, [sizes]);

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
    setSizes(prev => ({ ...prev, [id]: clamped }));
  }, [defaultWidgets]);

  const cycleSize = useCallback((id: string) => {
    const widget = defaultWidgets.find(w => w.id === id);
    const minSize = widget?.minSize || "sm";
    const minIdx = SIZE_CYCLE.indexOf(minSize);

    setSizes(prev => {
      const current = prev[id] || "sm";
      const currentSpan = sizeToSpan(current);
      const nextSize = currentSpan >= 2 ? "sm" : "lg";
      const clamped = clampSize(nextSize as WidgetConfig["size"], widget?.minSize);
      return { ...prev, [id]: clamped };
    });
  }, [defaultWidgets]);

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

interface ResizeData {
  id: string;
  startX: number;
  startWidth: number;
  currentX: number;
  originalSize: WidgetConfig["size"];
  previewSize: WidgetConfig["size"] | null;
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
  const dragRef = useRef<DragData | null>(null);
  const resizeRef = useRef<ResizeData | null>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const [, forceRender] = useState(0);
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [resizePreview, setResizePreview] = useState<WidgetConfig["size"] | null>(null);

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
  const setSizeRef = useRef(setSize);
  setSizeRef.current = setSize;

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
    if (target.closest("button") || target.closest("[data-resize-handle]")) return;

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

  const handleResizePointerDown = useCallback((e: React.PointerEvent, id: string, currentSize: WidgetConfig["size"]) => {
    e.preventDefault();
    e.stopPropagation();

    const el = widgetRefs.current.get(id);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const handleEl = e.currentTarget as HTMLElement;
    const pointerId = e.pointerId;
    handleEl.setPointerCapture(pointerId);

    resizeRef.current = {
      id,
      startX: e.clientX,
      startWidth: rect.width,
      currentX: e.clientX,
      originalSize: currentSize,
      previewSize: null,
    };
    setResizingId(id);
    setResizePreview(null);

    const gridCols = getGridCols();
    const containerWidth = containerRef.current?.getBoundingClientRect().width || rect.width * 2;
    const colWidth = containerWidth / gridCols;

    const onMove = (ev: PointerEvent) => {
      const resize = resizeRef.current;
      if (!resize) return;
      ev.preventDefault();
      resize.currentX = ev.clientX;

      const deltaX = ev.clientX - resize.startX;
      const currentSpan = sizeToSpan(resize.originalSize);

      let newSize: WidgetConfig["size"] = resize.originalSize;
      if (currentSpan === 1 && deltaX > colWidth * 0.3) {
        newSize = "lg";
      } else if (currentSpan === 2 && deltaX < -colWidth * 0.3) {
        newSize = "sm";
      }

      if (newSize !== resize.previewSize) {
        resize.previewSize = newSize;
        setResizePreview(newSize);
      }
    };

    const finishResize = () => {
      cleanup();
      const resize = resizeRef.current;
      if (resize && resize.previewSize && resize.previewSize !== resize.originalSize) {
        setSizeRef.current(resize.id, resize.previewSize);
      }
      resizeRef.current = null;
      setResizingId(null);
      setResizePreview(null);
    };

    const cancelResize = () => {
      cleanup();
      resizeRef.current = null;
      setResizingId(null);
      setResizePreview(null);
    };

    const cleanup = () => {
      try { handleEl.releasePointerCapture(pointerId); } catch {}
      handleEl.removeEventListener("pointermove", onMove);
      handleEl.removeEventListener("pointerup", finishResize);
      handleEl.removeEventListener("pointercancel", cancelResize);
      handleEl.removeEventListener("lostpointercapture", finishResize);
    };

    handleEl.addEventListener("pointermove", onMove);
    handleEl.addEventListener("pointerup", finishResize);
    handleEl.addEventListener("pointercancel", cancelResize);
    handleEl.addEventListener("lostpointercapture", finishResize);
  }, []);

  const drag = dragRef.current;
  const hasMoved = drag ? Math.hypot(drag.curX - drag.startX, drag.curY - drag.startY) > 4 : false;
  const dragIdx = drag ? visibleWidgets.findIndex(w => w.id === drag.id) : -1;
  const dropIndex = drag?.dropIdx ?? null;

  return (
    <div
      ref={containerRef}
      className={cn(
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 items-start [grid-auto-flow:dense] [grid-auto-rows:auto]",
        (drag && hasMoved) && "select-none",
        resizingId && "select-none"
      )}
    >
      {visibleWidgets.map((w, i) => {
        const isBeingDragged = drag?.id === w.id && hasMoved;
        const showDropBefore = hasMoved && dropIndex === i && dragIdx !== i && dragIdx !== i - 1;
        const showDropAfter = hasMoved && dropIndex === visibleWidgets.length && i === visibleWidgets.length - 1 && dragIdx !== i;

        const effectiveSize = (resizingId === w.id && resizePreview) ? resizePreview : w.size;
        const isWide = effectiveSize === "full" || effectiveSize === "lg";
        const colSpan = isWide ? "sm:col-span-2" : "col-span-1";
        const rowSpan = isWide ? "sm:row-span-2" : "";
        const isResizing = resizingId === w.id;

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
                "bg-background border overflow-hidden w-full relative group/widget",
                colSpan,
                rowSpan,
                isBeingDragged
                  ? "opacity-25 border-dashed border-muted-foreground/20 scale-[0.98]"
                  : isResizing
                    ? "border-emerald-500/60 shadow-lg shadow-emerald-500/10"
                    : "border-border",
                isResizing ? "" : "transition-all duration-200"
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
                  onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  className="flex items-center gap-1.5 text-[9px] font-mono border border-border bg-secondary/30 hover:bg-emerald-500/20 hover:border-emerald-500/50 text-muted-foreground hover:text-emerald-400 transition-all px-2.5 py-1 cursor-pointer active:scale-95"
                  title="Click to toggle size"
                  data-testid={`widget-resize-${w.id}`}
                >
                  {isWide ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
                  <span className="uppercase font-bold">{SIZE_LABELS[effectiveSize]}</span>
                </button>
              </div>

              <div className={cn(
                "overflow-auto",
                w.id === "intel-feed" ? "" :
                w.id === "pitch" ? "max-h-[600px]" : "max-h-[400px]"
              )}>
                {renderWidget(w.id)}
              </div>

              {isResizing && resizePreview && resizePreview !== w.size && (
                <div className="absolute inset-0 bg-emerald-500/5 border-2 border-emerald-500/40 pointer-events-none z-10 flex items-center justify-center">
                  <div className="bg-background/90 border border-emerald-500/60 px-3 py-1.5 backdrop-blur-sm">
                    <span className="text-[11px] font-mono font-bold text-emerald-400 uppercase">
                      {resizePreview === "lg" ? "Expand to 2 columns" : "Shrink to 1 column"}
                    </span>
                  </div>
                </div>
              )}

              <div
                data-resize-handle
                className={cn(
                  "absolute top-0 right-0 w-3 h-full cursor-ew-resize z-20 flex items-center justify-end",
                  "opacity-0 group-hover/widget:opacity-100 transition-opacity",
                  isResizing && "opacity-100"
                )}
                onPointerDown={(e) => handleResizePointerDown(e, w.id, w.size)}
              >
                <div className={cn(
                  "w-1 h-12 rounded-full transition-colors mr-0.5",
                  isResizing ? "bg-emerald-500" : "bg-muted-foreground/30 group-hover/widget:bg-emerald-500/60"
                )} />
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

      <div
        ref={ghostRef}
        className="fixed pointer-events-none z-[999] bg-background/95 border border-emerald-500/60 shadow-xl shadow-emerald-500/10 backdrop-blur-sm items-center gap-2 px-3 py-2"
        style={{ display: "none", height: 38 }}
      >
        <GripVertical className="w-3 h-3 text-emerald-500 shrink-0" />
        <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground truncate">
          {drag ? visibleWidgets.find(w => w.id === drag.id)?.title : ""}
        </span>
      </div>
    </div>
  );
}
