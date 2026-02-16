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

const VISIBILITY_KEY = "bespoke-widget-visibility-v4";
const ORDER_KEY = "bespoke-widget-order-v5";
const COLS_KEY = "bespoke-widget-cols-v1";
const ROWS_KEY = "bespoke-widget-rows-v1";

function getDefaultCols(w: WidgetConfig): number {
  if (w.cols) return w.cols;
  if (w.size === "lg" || w.size === "full") return 2;
  return 1;
}

function getDefaultRows(w: WidgetConfig): number {
  if (w.rows) return w.rows;
  if (w.size === "lg" || w.size === "full") return 2;
  return 1;
}

const ROW_HEIGHT = 200;

const SIZE_LABEL_MAP: Record<string, string> = {
  "1x1": "1×1",
  "1x2": "1×2",
  "1x3": "1×3",
  "2x1": "2×1",
  "2x2": "2×2",
  "2x3": "2×3",
  "3x1": "3×1",
  "3x2": "3×2",
  "3x3": "3×3",
};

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

  const [colSizes, setColSizes] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem(COLS_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    const c: Record<string, number> = {};
    defaultWidgets.forEach(w => { c[w.id] = getDefaultCols(w); });
    return c;
  });

  const [rowSizes, setRowSizes] = useState<Record<string, number>>(() => {
    try {
      const stored = localStorage.getItem(ROWS_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    const r: Record<string, number> = {};
    defaultWidgets.forEach(w => { r[w.id] = getDefaultRows(w); });
    return r;
  });

  useEffect(() => {
    localStorage.setItem(COLS_KEY, JSON.stringify(colSizes));
  }, [colSizes]);

  useEffect(() => {
    localStorage.setItem(ROWS_KEY, JSON.stringify(rowSizes));
  }, [rowSizes]);

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
    cols: (colSizes[w.id] ?? getDefaultCols(w)) as 1 | 2 | 3,
    rows: (rowSizes[w.id] ?? getDefaultRows(w)) as 1 | 2 | 3,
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

  const setWidgetCols = useCallback((id: string, cols: number) => {
    const maxCols = getGridCols();
    const clamped = Math.max(1, Math.min(cols, maxCols));
    setColSizes(prev => ({ ...prev, [id]: clamped }));
  }, []);

  const setWidgetRows = useCallback((id: string, rows: number) => {
    const clamped = Math.max(1, Math.min(rows, 3));
    setRowSizes(prev => ({ ...prev, [id]: clamped }));
  }, []);

  const setWidgetDimensions = useCallback((id: string, cols: number, rows: number) => {
    const maxCols = getGridCols();
    const clampedCols = Math.max(1, Math.min(cols, maxCols));
    const clampedRows = Math.max(1, Math.min(rows, 3));
    setColSizes(prev => ({ ...prev, [id]: clampedCols }));
    setRowSizes(prev => ({ ...prev, [id]: clampedRows }));
  }, []);

  const cycleSize = useCallback((id: string) => {
    const currentCols = colSizes[id] ?? 1;
    const currentRows = rowSizes[id] ?? 1;
    const maxCols = getGridCols();

    let nextCols = currentCols;
    let nextRows = currentRows;

    if (currentCols < maxCols) {
      nextCols = currentCols + 1;
    } else {
      nextCols = 1;
      if (currentRows < 3) {
        nextRows = currentRows + 1;
      } else {
        nextRows = 1;
      }
    }

    setColSizes(prev => ({ ...prev, [id]: nextCols }));
    setRowSizes(prev => ({ ...prev, [id]: nextRows }));
  }, [colSizes, rowSizes]);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(VISIBILITY_KEY);
    localStorage.removeItem(ORDER_KEY);
    localStorage.removeItem(COLS_KEY);
    localStorage.removeItem(ROWS_KEY);
    const vis: Record<string, boolean> = {};
    const c: Record<string, number> = {};
    const r: Record<string, number> = {};
    defaultWidgets.forEach(w => {
      vis[w.id] = w.visible;
      c[w.id] = getDefaultCols(w);
      r[w.id] = getDefaultRows(w);
    });
    setVisibility(vis);
    setOrder(defaultWidgets.map(w => w.id));
    setColSizes(c);
    setRowSizes(r);
  }, [defaultWidgets]);

  return {
    widgets,
    toggleWidget,
    reorder,
    moveToIndex,
    setWidgetCols,
    setWidgetRows,
    setWidgetDimensions,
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
          "flex items-center gap-1.5 h-6 px-2 text-[10px] font-mono uppercase border rounded-lg transition-colors",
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
          className="absolute top-full right-0 mt-1 z-50 w-64 bg-background/95 backdrop-blur-md border border-white/10 shadow-xl rounded-xl overflow-hidden"
          data-testid="widget-dropdown"
        >
          <div className="px-3 py-2 border-b border-white/5 bg-gradient-to-r from-purple-500/10 to-blue-500/10">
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
                  "w-4 h-4 border rounded flex items-center justify-center shrink-0 transition-colors",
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

type ResizeDirection = "right" | "bottom" | "corner";

interface ResizeData {
  id: string;
  direction: ResizeDirection;
  startX: number;
  startY: number;
  origCols: number;
  origRows: number;
  previewCols: number;
  previewRows: number;
  colWidth: number;
}

export function WidgetGrid({
  widgets,
  reorder,
  moveToIndex,
  setWidgetDimensions,
  cycleSize,
  renderWidget,
}: {
  widgets: (WidgetConfig & { cols: number; rows: number })[];
  reorder: (fromId: string, toId: string) => void;
  moveToIndex: (fromId: string, toIndex: number) => void;
  setWidgetDimensions: (id: string, cols: number, rows: number) => void;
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
  const [previewCols, setPreviewCols] = useState<number | null>(null);
  const [previewRows, setPreviewRows] = useState<number | null>(null);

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
  const setDimsRef = useRef(setWidgetDimensions);
  setDimsRef.current = setWidgetDimensions;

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

  const handleResizePointerDown = useCallback((e: React.PointerEvent, id: string, direction: ResizeDirection, currentCols: number, currentRows: number) => {
    e.preventDefault();
    e.stopPropagation();

    const handleEl = e.currentTarget as HTMLElement;
    const pointerId = e.pointerId;
    handleEl.setPointerCapture(pointerId);

    const containerWidth = containerRef.current?.getBoundingClientRect().width || 600;
    const gridCols = getGridCols();
    const gap = 8;
    const colWidth = (containerWidth - gap * (gridCols - 1)) / gridCols;

    resizeRef.current = {
      id,
      direction,
      startX: e.clientX,
      startY: e.clientY,
      origCols: currentCols,
      origRows: currentRows,
      previewCols: currentCols,
      previewRows: currentRows,
      colWidth,
    };
    setResizingId(id);
    setPreviewCols(currentCols);
    setPreviewRows(currentRows);

    const onMove = (ev: PointerEvent) => {
      const resize = resizeRef.current;
      if (!resize) return;
      ev.preventDefault();

      const deltaX = ev.clientX - resize.startX;
      const deltaY = ev.clientY - resize.startY;

      let newCols = resize.origCols;
      let newRows = resize.origRows;

      if (direction === "right" || direction === "corner") {
        const colDelta = Math.round(deltaX / colWidth);
        newCols = Math.max(1, Math.min(gridCols, resize.origCols + colDelta));
      }

      if (direction === "bottom" || direction === "corner") {
        const rowDelta = Math.round(deltaY / ROW_HEIGHT);
        newRows = Math.max(1, Math.min(3, resize.origRows + rowDelta));
      }

      if (newCols !== resize.previewCols || newRows !== resize.previewRows) {
        resize.previewCols = newCols;
        resize.previewRows = newRows;
        setPreviewCols(newCols);
        setPreviewRows(newRows);
      }
    };

    const finishResize = () => {
      cleanup();
      const resize = resizeRef.current;
      if (resize && (resize.previewCols !== resize.origCols || resize.previewRows !== resize.origRows)) {
        setDimsRef.current(resize.id, resize.previewCols, resize.previewRows);
      }
      resizeRef.current = null;
      setResizingId(null);
      setPreviewCols(null);
      setPreviewRows(null);
    };

    const cancelResize = () => {
      cleanup();
      resizeRef.current = null;
      setResizingId(null);
      setPreviewCols(null);
      setPreviewRows(null);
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
        (drag && hasMoved) && "select-none",
        resizingId && "select-none"
      )}
      style={{ gridAutoRows: `minmax(${ROW_HEIGHT}px, auto)` }}
    >
      {visibleWidgets.map((w, i) => {
        const isBeingDragged = drag?.id === w.id && hasMoved;
        const showDropBefore = hasMoved && dropIndex === i && dragIdx !== i && dragIdx !== i - 1;
        const showDropAfter = hasMoved && dropIndex === visibleWidgets.length && i === visibleWidgets.length - 1 && dragIdx !== i;

        const effectiveCols = (resizingId === w.id && previewCols !== null) ? previewCols : w.cols;
        const effectiveRows = (resizingId === w.id && previewRows !== null) ? previewRows : w.rows;
        const isResizing = resizingId === w.id;
        const sizeChanged = isResizing && (effectiveCols !== w.cols || effectiveRows !== w.rows);

        const sizeLabel = `${effectiveCols}×${effectiveRows}`;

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
                "bg-background/80 backdrop-blur-sm border overflow-hidden w-full relative group/widget rounded-xl",
                colSpanClass(effectiveCols),
                rowSpanClass(effectiveRows),
                isBeingDragged
                  ? "opacity-25 border-dashed border-muted-foreground/20 scale-[0.98]"
                  : isResizing
                    ? "border-emerald-500/60 shadow-lg shadow-emerald-500/10"
                    : "border-white/[0.08] hover:border-white/[0.15]",
                !isResizing && "transition-all duration-200"
              )}
            >
              <div
                className="flex items-center justify-between px-3 py-1.5 border-b border-white/[0.06] bg-gradient-to-r from-white/[0.03] to-transparent shrink-0 select-none cursor-grab active:cursor-grabbing touch-none"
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
                  className="flex items-center gap-1.5 text-[9px] font-mono border border-white/10 bg-white/[0.04] hover:bg-emerald-500/20 hover:border-emerald-500/50 text-muted-foreground hover:text-emerald-400 transition-all px-2 py-0.5 rounded-md cursor-pointer active:scale-95"
                  title="Click to cycle size"
                  data-testid={`widget-resize-${w.id}`}
                >
                  <LayoutGrid className="w-2.5 h-2.5" />
                  <span className="uppercase font-bold">{sizeLabel}</span>
                </button>
              </div>

              <div
                className="overflow-auto"
                style={{ maxHeight: maxHeightForRows(effectiveRows) - 32 }}
              >
                {renderWidget(w.id)}
              </div>

              {sizeChanged && (
                <div className="absolute inset-0 bg-emerald-500/5 border-2 border-emerald-500/40 rounded-xl pointer-events-none z-10 flex items-center justify-center">
                  <div className="bg-background/90 border border-emerald-500/60 px-3 py-1.5 backdrop-blur-sm rounded-lg">
                    <span className="text-[11px] font-mono font-bold text-emerald-400 uppercase">
                      {effectiveCols}×{effectiveRows}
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
                onPointerDown={(e) => handleResizePointerDown(e, w.id, "right", w.cols, w.rows)}
              >
                <div className={cn(
                  "w-1 h-12 rounded-full transition-colors mr-0.5",
                  isResizing ? "bg-emerald-500" : "bg-muted-foreground/30 group-hover/widget:bg-emerald-500/60"
                )} />
              </div>

              <div
                data-resize-handle
                className={cn(
                  "absolute bottom-0 left-0 w-full h-3 cursor-ns-resize z-20 flex items-end justify-center",
                  "opacity-0 group-hover/widget:opacity-100 transition-opacity",
                  isResizing && "opacity-100"
                )}
                onPointerDown={(e) => handleResizePointerDown(e, w.id, "bottom", w.cols, w.rows)}
              >
                <div className={cn(
                  "h-1 w-12 rounded-full transition-colors mb-0.5",
                  isResizing ? "bg-emerald-500" : "bg-muted-foreground/30 group-hover/widget:bg-emerald-500/60"
                )} />
              </div>

              <div
                data-resize-handle
                className={cn(
                  "absolute bottom-0 right-0 w-4 h-4 cursor-nwse-resize z-30 flex items-end justify-end",
                  "opacity-0 group-hover/widget:opacity-100 transition-opacity",
                  isResizing && "opacity-100"
                )}
                onPointerDown={(e) => handleResizePointerDown(e, w.id, "corner", w.cols, w.rows)}
              >
                <svg width="10" height="10" viewBox="0 0 10 10" className={cn(
                  "mr-0.5 mb-0.5 transition-colors",
                  isResizing ? "text-emerald-500" : "text-muted-foreground/30 group-hover/widget:text-emerald-500/60"
                )}>
                  <path d="M9 1L1 9M9 5L5 9M9 9L9 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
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
        <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground truncate">
          {drag ? visibleWidgets.find(w => w.id === drag.id)?.title : ""}
        </span>
      </div>
    </div>
  );
}
