import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  ArrowUp,
  ArrowDown,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  RotateCcw,
  Bold,
} from 'lucide-react';
import type { WebsiteSectionMeta } from '@/types';

export interface ElementStylePatch {
  scale?: number;
  rotate?: number;
  opacity?: number;
  color?: string;
  bgColor?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  letterSpacing?: number;
  textAlign?: 'left' | 'center' | 'right';
  borderRadius?: number;
  hidden?: boolean;
}

interface CanvaFloatingToolbarProps {
  selectedElementId: string | null;
  elementStyle?: ElementStylePatch;
  activeSectionMeta: WebsiteSectionMeta | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onUpdateElementStyle: (patch: ElementStylePatch) => void;
  onResetElement: () => void;
  onMoveSection: (dir: -1 | 1) => void;
  onDuplicateSection: () => void;
  onAddPageBelow: () => void;
  onRemoveSection: () => void;
}

interface CanvaFloatingToolbarProps {
  selectedElementId: string | null;
  elementStyle?: ElementStylePatch;
  activeSectionMeta: WebsiteSectionMeta | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onUpdateElementStyle: (patch: ElementStylePatch) => void;
  onResetElement: () => void;
  onMoveSection: (dir: -1 | 1) => void;
  onDuplicateSection: () => void;
  onAddPageBelow: () => void;
  onRemoveSection: () => void;
  /** Position of the selected element in document coordinates */
  elementPosition?: { x: number; y: number; width: number; height: number } | null;
  /** Viewport dimensions for edge detection */
  viewportWidth?: number;
  viewportHeight?: number;
}

export function CanvaFloatingToolbar({
  selectedElementId,
  elementStyle,
  activeSectionMeta,
  canMoveUp,
  canMoveDown,
  onUpdateElementStyle,
  onResetElement,
  onMoveSection,
  onDuplicateSection,
  onAddPageBelow,
  onRemoveSection,
  elementPosition,
  viewportWidth = 1200,
  viewportHeight = 800,
}: CanvaFloatingToolbarProps) {
  if (!selectedElementId && !activeSectionMeta) return null;

  // Calculate toolbar position to avoid overlapping the selected element
  const toolbarHeight = 60; // approximate height
  const toolbarWidth = 800; // approximate width
  const offset = 16; // gap between element and toolbar

  let toolbarStyle: React.CSSProperties = {
    position: 'fixed',
    top: 16,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 50,
    maxWidth: 'calc(100vw - 32px)',
  };

  if (elementPosition && selectedElementId) {
    // Try to position below the element
    const elementBottom = elementPosition.y + elementPosition.height + offset;
    const elementTop = elementPosition.y - toolbarHeight - offset;
    const elementLeft = elementPosition.x;

    // Check if there's space below
    const spaceBelow = viewportHeight - elementBottom;
    const spaceAbove = elementTop;

    if (spaceBelow >= toolbarHeight) {
      // Position below element
      toolbarStyle = {
        ...toolbarStyle,
        top: Math.min(elementBottom, viewportHeight - toolbarHeight - 16),
        left: Math.max(16, Math.min(elementLeft, viewportWidth - toolbarWidth - 16)),
        transform: 'none',
      };
    } else if (spaceAbove >= toolbarHeight) {
      // Position above element
      toolbarStyle = {
        ...toolbarStyle,
        top: Math.max(16, elementTop),
        left: Math.max(16, Math.min(elementLeft, viewportWidth - toolbarWidth - 16)),
        transform: 'none',
      };
    } else {
      // Fallback to top center
      toolbarStyle = {
        ...toolbarStyle,
        top: 16,
        left: '50%',
        transform: 'translateX(-50%)',
      };
    }
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={toolbarStyle}
      className="z-50 flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 backdrop-blur border border-champagne-300 shadow-md text-[11px] max-w-full"
    >
      {selectedElementId ? (
        <>
          <span className="font-semibold text-blue-950 truncate max-w-[120px]">
            {selectedElementId}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1 text-[11px]">
              <span>Scale</span>
              <input
                type="range"
                min="0.6"
                max="1.6"
                step="0.05"
                value={elementStyle?.scale ?? 1}
                onChange={(e) => onUpdateElementStyle({ scale: Number(e.target.value) })}
                className="w-14 accent-blue-600"
              />
            </label>
            <label className="flex items-center gap-1 text-[11px]">
              <span>Rotate</span>
              <input
                type="range"
                min="-45"
                max="45"
                step="1"
                value={elementStyle?.rotate ?? 0}
                onChange={(e) => onUpdateElementStyle({ rotate: Number(e.target.value) })}
                className="w-14 accent-blue-600"
              />
            </label>
            <label className="flex items-center gap-1 text-[11px]">
              <span>Opacity</span>
              <input
                type="range"
                min="0.2"
                max="1"
                step="0.05"
                value={elementStyle?.opacity ?? 1}
                onChange={(e) => onUpdateElementStyle({ opacity: Number(e.target.value) })}
                className="w-12 accent-blue-600"
              />
            </label>
            <div className="flex items-center rounded-lg border border-champagne-200 overflow-hidden bg-white">
              <button
                type="button"
                title="Decrease font size"
                onClick={() =>
                  onUpdateElementStyle({ fontSize: Math.max(10, (elementStyle?.fontSize ?? 16) - 2) })
                }
                className="px-1.5 py-1 text-[11px] font-semibold hover:bg-champagne-50"
              >
                A-
              </button>
              <span className="px-1.5 text-[10px] font-mono text-dark-brown-700 border-x border-champagne-200">
                {elementStyle?.fontSize ? `${elementStyle.fontSize}px` : 'Auto'}
              </span>
              <button
                type="button"
                title="Increase font size"
                onClick={() =>
                  onUpdateElementStyle({ fontSize: Math.min(72, (elementStyle?.fontSize ?? 18) + 2) })
                }
                className="px-1.5 py-1 text-[11px] font-semibold hover:bg-champagne-50"
              >
                A+
              </button>
            </div>
            <button
              type="button"
              title="Toggle Bold"
              onClick={() =>
                onUpdateElementStyle({
                  fontWeight: elementStyle?.fontWeight === 'bold' ? 'normal' : 'bold',
                })
              }
              className={`p-1.5 rounded-lg border ${
                elementStyle?.fontWeight === 'bold'
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white border-champagne-200 text-dark-brown-700 hover:bg-champagne-50'
              }`}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <label className="flex items-center gap-1 text-[11px]" title="Corner Radius">
              <span>Radius</span>
              <input
                type="range"
                min="0"
                max="36"
                step="2"
                value={elementStyle?.borderRadius ?? 0}
                onChange={(e) => onUpdateElementStyle({ borderRadius: Number(e.target.value) })}
                className="w-12 accent-blue-600"
              />
            </label>
            <div className="flex items-center rounded-lg border border-champagne-200 overflow-hidden">
              {(['left', 'center', 'right'] as const).map((align) => {
                const Icon = align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
                const active = elementStyle?.textAlign === align;
                return (
                  <button
                    key={align}
                    type="button"
                    title={`Align ${align}`}
                    onClick={() => onUpdateElementStyle({ textAlign: align })}
                    className={`p-1 ${active ? 'bg-blue-600 text-white' : 'bg-white text-dark-brown-700 hover:bg-champagne-50'}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
            <label className="flex items-center gap-1 text-[11px]" title="Text color">
              <span>Text</span>
              <input
                type="color"
                value={elementStyle?.color || '#0f1c30'}
                onChange={(e) => onUpdateElementStyle({ color: e.target.value })}
                className="w-6 h-6 rounded border cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-1 text-[11px]" title="Background fill">
              <span>Fill</span>
              <input
                type="color"
                value={elementStyle?.bgColor || '#ffffff'}
                onChange={(e) => onUpdateElementStyle({ bgColor: e.target.value })}
                className="w-6 h-6 rounded border cursor-pointer"
              />
            </label>
            <button
              type="button"
              title={elementStyle?.hidden ? 'Show element' : 'Hide element'}
              onClick={() => onUpdateElementStyle({ hidden: !elementStyle?.hidden })}
              className={`p-1.5 rounded-lg border ${
                elementStyle?.hidden
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-champagne-200 text-dark-brown-700 hover:bg-champagne-50'
              }`}
            >
              {elementStyle?.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onResetElement}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full font-semibold bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        </>
      ) : activeSectionMeta ? (
        <>
          <span className="font-semibold text-burgundy-950 truncate max-w-[160px]">
            Page: {activeSectionMeta.label}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={!canMoveUp}
              onClick={() => onMoveSection(-1)}
              title="Move Page Up"
              className="p-1.5 rounded-full bg-champagne-100 text-burgundy-950 hover:bg-champagne-200 disabled:opacity-40"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canMoveDown}
              onClick={() => onMoveSection(1)}
              title="Move Page Down"
              className="p-1.5 rounded-full bg-champagne-100 text-burgundy-950 hover:bg-champagne-200 disabled:opacity-40"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDuplicateSection}
              title="Duplicate this page"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold bg-champagne-100 text-burgundy-950 hover:bg-champagne-200"
            >
              <Copy className="w-3 h-3" />
              Duplicate
            </button>
            <button
              type="button"
              onClick={onAddPageBelow}
              title="Insert a new page below"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold bg-burgundy-950 text-white hover:bg-burgundy-900"
            >
              <Plus className="w-3 h-3" />
              Add Page
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Remove "${activeSectionMeta.label}" page?`)) {
                  onRemoveSection();
                }
              }}
              title="Remove this page"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
            >
              <Trash2 className="w-3 h-3" />
              Remove
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
