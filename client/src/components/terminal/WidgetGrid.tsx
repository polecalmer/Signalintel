import React, { useState, useEffect, useCallback, useRef } from "react";
import GridLayout, { Layout } from "react-grid-layout";
import { cn } from "@/lib/utils";
import {
  LayoutGrid,
  GripVertical,
  RotateCcw,
  ChevronDown,
  Check,
} from "lucide-react";
import "react-grid-layout/css/styles.css";

export interface WidgetConfig {
  id: string;
  title: string;
  icon?: React.ReactNode;
  visible: boolean;
  order: number;
  size: "sm" | "md" | "lg" | "full";
}

export interface WidgetLayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
}

const LAYOUT_KEY = "bespoke-widget-layout-v2";
const VISIBILITY_KEY = "bespoke-widget-visibility";

const DEFAULT_GRID_LAYOUTS: Record<string, WidgetLayoutItem> = {
  "pitch":          { i: "pitch",          x: 0, y: 0,  w: 2, h: 8, minW: 1, minH: 4 },
  "gw-status":      { i: "gw-status",      x: 2, y: 0,  w: 1, h: 4, minW: 1, minH: 3 },
  "mini-league":    { i: "mini-league",    x: 2, y: 4,  w: 1, h: 4, minW: 1, minH: 3 },
  "edge-signals":   { i: "edge-signals",   x: 0, y: 8,  w: 1, h: 6, minW: 1, minH: 4 },
  "projections":    { i: "projections",    x: 1, y: 8,  w: 1, h: 6, minW: 1, minH: 4 },
  "xstats":         { i: "xstats",         x: 2, y: 8,  w: 1, h: 6, minW: 1, minH: 3 },
  "markets-ticker": { i: "markets-ticker", x: 0, y: 14, w: 1, h: 5, minW: 1, minH: 3 },
  "intel-feed":     { i: "intel-feed",     x: 1, y: 14, w: 2, h: 5, minW: 1, minH: 3 },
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

  const [gridLayout, setGridLayout] = useState<WidgetLayoutItem[]>(() => {
    try {
      const stored = localStorage.getItem(LAYOUT_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as WidgetLayoutItem[];
        const ids = new Set(defaultWidgets.map(w => w.id));
        const valid = parsed.filter(l => ids.has(l.i));
        const missing = defaultWidgets
          .filter(w => !valid.find(l => l.i === w.id))
          .map(w => DEFAULT_GRID_LAYOUTS[w.id] || { i: w.id, x: 0, y: 99, w: 1, h: 4, minW: 1, minH: 3 });
        return [...valid, ...missing];
      }
    } catch {}
    return defaultWidgets.map(w =>
      DEFAULT_GRID_LAYOUTS[w.id] || { i: w.id, x: 0, y: 99, w: 1, h: 4, minW: 1, minH: 3 }
    );
  });

  const widgets = defaultWidgets.map(w => ({
    ...w,
    visible: visibility[w.id] ?? w.visible,
  }));

  const saveLayout = useCallback((layout: WidgetLayoutItem[]) => {
    setGridLayout(layout);
    localStorage.setItem(LAYOUT_KEY, JSON.stringify(layout));
  }, []);

  const saveVisibility = useCallback((vis: Record<string, boolean>) => {
    setVisibility(vis);
    localStorage.setItem(VISIBILITY_KEY, JSON.stringify(vis));
  }, []);

  const toggleWidget = useCallback((id: string) => {
    const updated = { ...visibility, [id]: !visibility[id] };
    saveVisibility(updated);
  }, [visibility, saveVisibility]);

  const resetLayout = useCallback(() => {
    localStorage.removeItem(LAYOUT_KEY);
    localStorage.removeItem(VISIBILITY_KEY);
    const defaultLayout = defaultWidgets.map(w =>
      DEFAULT_GRID_LAYOUTS[w.id] || { i: w.id, x: 0, y: 99, w: 1, h: 4, minW: 1, minH: 3 }
    );
    setGridLayout(defaultLayout);
    const vis: Record<string, boolean> = {};
    defaultWidgets.forEach(w => { vis[w.id] = w.visible; });
    setVisibility(vis);
  }, [defaultWidgets]);

  const onLayoutChange = useCallback((layout: Layout[]) => {
    const mapped: WidgetLayoutItem[] = layout.map(l => ({
      i: l.i,
      x: l.x,
      y: l.y,
      w: l.w,
      h: l.h,
      minW: DEFAULT_GRID_LAYOUTS[l.i]?.minW || 1,
      minH: DEFAULT_GRID_LAYOUTS[l.i]?.minH || 3,
    }));
    saveLayout(mapped);
  }, [saveLayout]);

  return {
    widgets,
    gridLayout,
    visibility,
    toggleWidget,
    resetLayout,
    onLayoutChange,
    updateLayout: saveLayout,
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

export function DraggableWidgetGrid({
  widgets,
  gridLayout,
  onLayoutChange,
  renderWidget,
  containerWidth,
}: {
  widgets: WidgetConfig[];
  gridLayout: WidgetLayoutItem[];
  onLayoutChange: (layout: Layout[]) => void;
  renderWidget: (id: string) => React.ReactNode;
  containerWidth: number;
}) {
  const visibleWidgets = widgets.filter(w => w.visible);
  const visibleLayout = gridLayout.filter(l => visibleWidgets.find(w => w.id === l.i));

  const layoutItems: Layout[] = visibleLayout.map(l => ({
    i: l.i,
    x: l.x,
    y: l.y,
    w: l.w,
    h: l.h,
    minW: l.minW || 1,
    minH: l.minH || 3,
    maxW: 3,
  }));

  if (containerWidth < 100) return null;

  const cols = containerWidth >= 1024 ? 3 : containerWidth >= 640 ? 2 : 1;

  return (
    <GridLayout
      className="widget-grid-layout"
      layout={layoutItems}
      cols={cols}
      rowHeight={40}
      width={containerWidth}
      onLayoutChange={onLayoutChange}
      draggableHandle=".widget-drag-handle"
      resizeHandles={["se", "s", "e"]}
      compactType="vertical"
      margin={[12, 12]}
      containerPadding={[0, 0]}
      useCSSTransforms={true}
      isResizable={true}
      isDraggable={true}
    >
      {visibleWidgets.map(w => {
        const widget = widgets.find(ww => ww.id === w.id);
        return (
          <div
            key={w.id}
            data-testid={`widget-${w.id}`}
            className="bg-background border border-border flex flex-col overflow-hidden"
          >
            <div className="widget-drag-handle flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10 shrink-0 cursor-grab active:cursor-grabbing select-none">
              <div className="flex items-center gap-2">
                <GripVertical className="w-3 h-3 text-muted-foreground/50" />
                {widget?.icon}
                <span className="text-[10px] font-mono uppercase font-bold tracking-wider text-foreground">
                  {widget?.title}
                </span>
              </div>
            </div>
            <div className="flex-1 overflow-auto min-h-0">
              {renderWidget(w.id)}
            </div>
          </div>
        );
      })}
    </GridLayout>
  );
}

