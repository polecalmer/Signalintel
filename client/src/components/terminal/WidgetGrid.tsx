import React, { useState, useEffect, useCallback, useRef } from "react";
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
}

interface WidgetDimensions {
  colSpan: number;
  height: number;
}

const VISIBILITY_KEY = "bespoke-widget-visibility";
const ORDER_KEY = "bespoke-widget-order-v3";
const DIMENSIONS_KEY = "bespoke-widget-dimensions-v1";

const MIN_HEIGHT = 120;
const MAX_HEIGHT = 900;
const GRID_COLS = 3;

function getDefaultDimensions(size: WidgetConfig["size"]): WidgetDimensions {
  switch (size) {
    case "full": return { colSpan: 3, height: 360 };
    case "lg": return { colSpan: 2, height: 360 };
    case "md": return { colSpan: 1, height: 340 };
    case "sm": return { colSpan: 1, height: 280 };
    default: return { colSpan: 1, height: 300 };
  }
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

  const [dimensions, setDimensions] = useState<Record<string, WidgetDimensions>>(() => {
    try {
      const stored = localStorage.getItem(DIMENSIONS_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    const dims: Record<string, WidgetDimensions> = {};
    defaultWidgets.forEach(w => { dims[w.id] = getDefaultDimensions(w.size); });
    return dims;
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

  const reorderWidget = useCallback((dragId: string, dropId: string) => {
    if (dragId === dropId) return;
    const newOrder = order.filter(id => id !== dragId);
    const dropIdx = newOrder.indexOf(dropId);
    if (dropIdx === -1) return;
    newOrder.splice(dropIdx, 0, dragId);
    setOrder(newOrder);
    localStorage.setItem(ORDER_KEY, JSON.stringify(newOrder));
  }, [order]);

  const updateDimensions = useCallback((id: string, dims: Partial<WidgetDimensions>) => {
    setDimensions(prev => {
      const current = prev[id] || getDefaultDimensions("md");
      const updated = { ...prev, [id]: { ...current, ...dims } };
      localStorage.setItem(DIMENSIONS_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const getDimensions = useCallback((id: string, size: WidgetConfig["size"]): WidgetDimensions => {
    return dimensions[id] || getDefaultDimensions(size);
  }, [dimensions]);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(VISIBILITY_KEY);
    localStorage.removeItem(ORDER_KEY);
    localStorage.removeItem(DIMENSIONS_KEY);
    const vis: Record<string, boolean> = {};
    const dims: Record<string, WidgetDimensions> = {};
    defaultWidgets.forEach(w => { vis[w.id] = w.visible; dims[w.id] = getDefaultDimensions(w.size); });
    setVisibility(vis);
    setOrder(defaultWidgets.map(w => w.id));
    setDimensions(dims);
  }, [defaultWidgets]);

  return {
    widgets: orderedWidgets,
    visibility,
    dimensions,
    toggleWidget,
    reorderWidget,
    updateDimensions,
    getDimensions,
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

function ResizeHandle({
  type,
  onResizeStart,
}: {
  type: "right" | "bottom" | "corner";
  onResizeStart: (e: React.MouseEvent, type: "right" | "bottom" | "corner") => void;
}) {
  const cursor = type === "right" ? "cursor-ew-resize" : type === "bottom" ? "cursor-ns-resize" : "cursor-nwse-resize";

  if (type === "right") {
    return (
      <div
        className={cn("absolute top-0 right-0 w-1.5 h-full z-10 group", cursor)}
        onMouseDown={(e) => onResizeStart(e, "right")}
        data-testid="resize-handle-right"
      >
        <div className="absolute top-1/2 -translate-y-1/2 right-0 w-0.5 h-8 bg-border/0 group-hover:bg-emerald-500/60 transition-colors" />
      </div>
    );
  }

  if (type === "bottom") {
    return (
      <div
        className={cn("absolute bottom-0 left-0 w-full h-1.5 z-10 group", cursor)}
        onMouseDown={(e) => onResizeStart(e, "bottom")}
        data-testid="resize-handle-bottom"
      >
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-8 bg-border/0 group-hover:bg-emerald-500/60 transition-colors" />
      </div>
    );
  }

  return (
    <div
      className={cn("absolute bottom-0 right-0 w-3 h-3 z-20 group", cursor)}
      onMouseDown={(e) => onResizeStart(e, "corner")}
      data-testid="resize-handle-corner"
    >
      <svg className="w-3 h-3 text-border/0 group-hover:text-emerald-500/60 transition-colors" viewBox="0 0 12 12">
        <path d="M11 1L1 11M11 5L5 11M11 9L9 11" stroke="currentColor" strokeWidth="1.5" fill="none" />
      </svg>
    </div>
  );
}

function ResizableWidget({
  widget,
  dims,
  onUpdateDimensions,
  isDragOver,
  isDragging,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}: {
  widget: WidgetConfig;
  dims: WidgetDimensions;
  onUpdateDimensions: (id: string, dims: Partial<WidgetDimensions>) => void;
  isDragOver: boolean;
  isDragging: boolean;
  onDragStart: (e: React.DragEvent, id: string) => void;
  onDragEnd: () => void;
  onDragOver: (e: React.DragEvent, id: string) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent, id: string) => void;
  children: React.ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) cleanupRef.current();
    };
  }, []);

  const handleResizeStart = useCallback((e: React.MouseEvent, type: "right" | "bottom" | "corner") => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const startHeight = dims.height;
    const startColSpan = dims.colSpan;
    const containerEl = containerRef.current;
    if (!containerEl) return;

    const gridEl = containerEl.parentElement;
    if (!gridEl) return;
    const gridWidth = gridEl.clientWidth;
    const colWidth = gridWidth / GRID_COLS;

    const handleMouseMove = (moveE: MouseEvent) => {
      const dx = moveE.clientX - startX;
      const dy = moveE.clientY - startY;

      if (type === "bottom" || type === "corner") {
        const newHeight = Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, startHeight + dy));
        onUpdateDimensions(widget.id, { height: Math.round(newHeight) });
      }

      if (type === "right" || type === "corner") {
        const currentWidth = startColSpan * colWidth;
        const newWidth = currentWidth + dx;
        let newColSpan = Math.round(newWidth / colWidth);
        newColSpan = Math.min(GRID_COLS, Math.max(1, newColSpan));
        if (newColSpan !== startColSpan) {
          onUpdateDimensions(widget.id, { colSpan: newColSpan });
        }
      }
    };

    const cleanup = () => {
      setIsResizing(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("blur", cleanup);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      cleanupRef.current = null;
    };

    const handleMouseUp = () => cleanup();

    cleanupRef.current = cleanup;
    document.body.style.cursor = type === "right" ? "ew-resize" : type === "bottom" ? "ns-resize" : "nwse-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    window.addEventListener("blur", cleanup);
  }, [dims, widget.id, onUpdateDimensions]);

  const colSpanClass =
    dims.colSpan >= 3 ? "col-span-1 md:col-span-2 lg:col-span-3" :
    dims.colSpan === 2 ? "col-span-1 md:col-span-2" :
    "col-span-1";

  return (
    <div
      ref={containerRef}
      data-testid={`widget-${widget.id}`}
      className={cn(
        "bg-background border flex flex-col overflow-hidden relative group/widget transition-all duration-150",
        colSpanClass,
        isResizing && "ring-1 ring-emerald-500/40",
        isDragging ? "opacity-30 border-dashed border-muted-foreground/30" : "border-border",
        isDragOver && "ring-2 ring-emerald-500/60 border-emerald-500/40"
      )}
      style={{ height: `${dims.height}px` }}
      onDragOver={(e) => onDragOver(e, widget.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop(e, widget.id)}
    >
      {isDragOver && (
        <div className="absolute inset-0 bg-emerald-500/5 z-30 pointer-events-none flex items-center justify-center">
          <span className="text-[10px] font-mono uppercase text-emerald-400 bg-background/90 px-2 py-1 border border-emerald-500/30">
            Drop here
          </span>
        </div>
      )}

      <div
        className={cn(
          "flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0 select-none",
          !isResizing && "cursor-grab active:cursor-grabbing"
        )}
        draggable={!isResizing}
        onDragStart={(e) => { if (isResizing) { e.preventDefault(); return; } onDragStart(e, widget.id); }}
        onDragEnd={onDragEnd}
      >
        <div className="flex items-center gap-2">
          <GripVertical className="w-3 h-3 text-muted-foreground/50" />
          {widget.icon}
          <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground">
            {widget.title}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <span className="text-[8px] font-mono text-muted-foreground/30 tabular-nums">
            {dims.colSpan}col · {dims.height}px
          </span>
        </div>
      </div>
      <div className="flex-1 overflow-auto min-h-0">
        {children}
      </div>

      <ResizeHandle type="right" onResizeStart={handleResizeStart} />
      <ResizeHandle type="bottom" onResizeStart={handleResizeStart} />
      <ResizeHandle type="corner" onResizeStart={handleResizeStart} />
    </div>
  );
}

export function WidgetGrid({
  widgets,
  onUpdateDimensions,
  onReorder,
  getDimensions,
  renderWidget,
}: {
  widgets: WidgetConfig[];
  onUpdateDimensions: (id: string, dims: Partial<WidgetDimensions>) => void;
  onReorder: (dragId: string, dropId: string) => void;
  getDimensions: (id: string, size: WidgetConfig["size"]) => WidgetDimensions;
  renderWidget: (id: string) => React.ReactNode;
}) {
  const visibleWidgets = widgets.filter(w => w.visible);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
    if (e.currentTarget instanceof HTMLElement) {
      const widget = e.currentTarget.closest("[data-testid^='widget-']");
      if (widget instanceof HTMLElement) {
        e.dataTransfer.setDragImage(widget, 50, 20);
      }
    }
  }, []);

  const handleDragEnd = useCallback(() => {
    setDragId(null);
    setDragOverId(null);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, id: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (id !== dragId) {
      setDragOverId(id);
    }
  }, [dragId]);

  const handleDragLeave = useCallback(() => {
    setDragOverId(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, dropTargetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain");
    if (sourceId && sourceId !== dropTargetId) {
      onReorder(sourceId, dropTargetId);
    }
    setDragId(null);
    setDragOverId(null);
  }, [onReorder]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {visibleWidgets.map(w => {
        const dims = getDimensions(w.id, w.size);
        return (
          <ResizableWidget
            key={w.id}
            widget={w}
            dims={dims}
            onUpdateDimensions={onUpdateDimensions}
            isDragOver={dragOverId === w.id}
            isDragging={dragId === w.id}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {renderWidget(w.id)}
          </ResizableWidget>
        );
      })}
    </div>
  );
}
