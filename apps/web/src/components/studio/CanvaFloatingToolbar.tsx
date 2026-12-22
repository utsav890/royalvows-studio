import { useEffect, useRef, useState } from 'react';
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  Eye,
  EyeOff,
  RotateCcw,
  Bold,
} from 'lucide-react';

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
  onUpdateElementStyle: (patch: ElementStylePatch) => void;
  onResetElement: () => void;
  /** Canvas container ref (center preview pane) for viewport clamping */
  canvasRef: React.RefObject<HTMLElement> | null;
  /** Header height to avoid overlap (Studio top bar) */
  headerOffset?: number;
}

export function CanvaFloatingToolbar({
  selectedElementId,
  elementStyle,
  onUpdateElementStyle,
  onResetElement,
  canvasRef = null,
  headerOffset = 64,
}: CanvaFloatingToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; maxWidth: number } | null>(null);

  useEffect(() => {
    if (!selectedElementId) {
      setPos(null);
      return;
    }

    let rafId = 0;
    const compute = () => {
      const canvasContainerNow = canvasRef?.current;
      const toolbarElNow = toolbarRef.current;
      if (!canvasContainerNow || !toolbarElNow) return;

      const el = document.querySelector<HTMLElement>(`[data-rv-drag="${CSS.escape(selectedElementId)}"]`);
      const canvasRect = canvasContainerNow.getBoundingClientRect();
      const toolbarRect = toolbarElNow.getBoundingClientRect();

      const padding = 8;
      const offset = 8;
      const toolbarWidth = toolbarRect.width || 360;
      const toolbarHeight = toolbarRect.height || 44;

      const minTop = Math.max(canvasRect.top + padding, (headerOffset || 64) + padding);
      const maxTop = Math.max(minTop, canvasRect.bottom - toolbarHeight - padding);
      const minLeft = canvasRect.left + padding;
      const maxLeft = Math.max(minLeft, canvasRect.right - toolbarWidth - padding);

      let top = minTop;
      let left = minLeft + Math.max(0, (canvasRect.width - toolbarWidth - padding * 2) / 2);

      if (el) {
        const elRect = el.getBoundingClientRect();
        top = elRect.top - toolbarHeight - offset;
        left = elRect.left;
        if (top < minTop) {
          top = elRect.bottom + offset;
        }
      }

      const clampedTop = Math.min(Math.max(top, minTop), maxTop);
      const clampedLeft = Math.min(Math.max(left, minLeft), maxLeft);
      const maxWidth = Math.max(240, Math.floor(canvasRect.width - padding * 2));

      setPos((prev) =>
        prev &&
        Math.abs(prev.top - clampedTop) < 1 &&
        Math.abs(prev.left - clampedLeft) < 1 &&
        Math.abs(prev.maxWidth - maxWidth) < 1
          ? prev
          : { top: clampedTop, left: clampedLeft, maxWidth }
      );
    };

    const schedule = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(compute);
    };

    schedule();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [selectedElementId, canvasRef, headerOffset]);

  if (!selectedElementId) return null;

  const toolbarStyle: React.CSSProperties = pos
    ? {
        position: 'fixed',
        top: pos.top,
        left: pos.left,
        maxWidth: `${pos.maxWidth}px`,
        zIndex: 30,
      }
    : {
        position: 'fixed',
        top: Math.max(headerOffset + 8, 72),
        left: '50%',
        transform: 'translateX(-50%)',
        maxWidth: 'calc(100vw - 32px)',
        zIndex: 30,
        visibility: 'hidden',
      };

  return (
    <div
      ref={toolbarRef}
      onClick={(e) => e.stopPropagation()}
      style={toolbarStyle}
      className="flex flex-nowrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-sm bg-rv-soft-white border border-rv-border shadow-sm text-[11px] overflow-x-auto"
    >
      <span className="font-semibold text-rv-primary-burgundy truncate max-w-[120px] flex-shrink-0">
        {selectedElementId}
      </span>
      <div className="flex flex-nowrap items-center gap-1.5 flex-shrink-0 overflow-x-auto">
        <label className="flex items-center gap-1 text-[11px]">
          <span>Scale</span>
          <input
            type="range"
            min="0.6"
            max="1.6"
            step="0.05"
            value={elementStyle?.scale ?? 1}
            onChange={(e) => onUpdateElementStyle({ scale: Number(e.target.value) })}
            className="w-14 accent-rv-antique-gold"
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
            className="w-14 accent-rv-antique-gold"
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
            className="w-12 accent-rv-antique-gold"
          />
        </label>
        <div className="flex items-center rounded-sm border border-rv-border overflow-hidden bg-rv-warm-ivory">
          <button
            type="button"
            title="Decrease font size"
            onClick={() =>
              onUpdateElementStyle({ fontSize: Math.max(10, (elementStyle?.fontSize ?? 16) - 2) })
            }
            className="px-1.5 py-1 text-[11px] font-semibold hover:bg-rv-surface-subtle text-rv-primary-burgundy"
          >
            A-
          </button>
          <span className="px-1.5 text-[10px] font-mono text-rv-muted-text border-x border-rv-border">
            {elementStyle?.fontSize ? `${elementStyle.fontSize}px` : 'Auto'}
          </span>
          <button
            type="button"
            title="Increase font size"
            onClick={() =>
              onUpdateElementStyle({ fontSize: Math.min(72, (elementStyle?.fontSize ?? 18) + 2) })
            }
            className="px-1.5 py-1 text-[11px] font-semibold hover:bg-rv-surface-subtle text-rv-primary-burgundy"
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
          className={`p-1.5 rounded-sm border ${elementStyle?.fontWeight === 'bold'
            ? 'bg-rv-antique-gold border-rv-antique-gold text-rv-deep-wine'
            : 'bg-rv-warm-ivory border-rv-border text-rv-primary-burgundy hover:bg-rv-surface-subtle'}`}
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
            className="w-12 accent-rv-antique-gold"
          />
        </label>
        <div className="flex items-center rounded-sm border border-rv-border overflow-hidden">
          {(['left', 'center', 'right'] as const).map((align) => {
            const Icon = align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
            const active = elementStyle?.textAlign === align;
            return (
              <button
                key={align}
                type="button"
                title={`Align ${align}`}
                onClick={() => onUpdateElementStyle({ textAlign: align })}
                className={`p-1 ${active ? 'bg-rv-antique-gold text-rv-deep-wine' : 'bg-rv-warm-ivory text-rv-primary-burgundy hover:bg-rv-surface-subtle'}`}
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
            value={elementStyle?.color || '#641C2D'}
            onChange={(e) => onUpdateElementStyle({ color: e.target.value })}
            className="w-6 h-6 rounded border cursor-pointer"
          />
        </label>
        <label className="flex items-center gap-1 text-[11px]" title="Background fill">
          <span>Fill</span>
          <input
            type="color"
            value={elementStyle?.bgColor || '#F8F0E3'}
            onChange={(e) => onUpdateElementStyle({ bgColor: e.target.value })}
            className="w-6 h-6 rounded border cursor-pointer"
          />
        </label>
        <button
          type="button"
          title={elementStyle?.hidden ? 'Show element' : 'Hide element'}
          onClick={() => onUpdateElementStyle({ hidden: !elementStyle?.hidden })}
          className={`p-1.5 rounded-sm border ${
            elementStyle?.hidden
              ? 'bg-rv-primary-tint border-rv-border text-rv-primary-burgundy'
              : 'bg-rv-warm-ivory border-rv-border text-rv-primary-burgundy hover:bg-rv-surface-subtle'
          }`}
        >
          {elementStyle?.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onResetElement}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-full font-semibold bg-rv-primary-tint text-rv-primary-burgundy border border-rv-border hover:bg-rv-primary-tint/80"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      </div>
    </div>
  );
}
