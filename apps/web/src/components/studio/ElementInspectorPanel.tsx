import {
  Lock,
  Unlock,
  Eye,
  EyeOff,
  RotateCcw,
  Copy,
  Trash2,
  AlignHorizontalJustifyStart,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
} from 'lucide-react';
import type { CanvasOverlayElement, ElementStyleConfig } from '@/types';

interface ElementInspectorPanelProps {
  selectedElementId: string;
  position: { x: number; y: number };
  style: ElementStyleConfig;
  customElement?: CanvasOverlayElement;
  onUpdatePosition: (pos: { x: number; y: number }) => void;
  onUpdateStyle: (patch: Partial<ElementStyleConfig>) => void;
  onUpdateCustomContent?: (content: string) => void;
  onDuplicateCustom?: () => void;
  onDeleteCustom?: () => void;
  onResetElement: () => void;
}

const TYPOGRAPHY_PRESETS: { label: string; patch: Partial<ElementStyleConfig> }[] = [
  { label: 'Royal Heading', patch: { fontSize: 34, fontWeight: 'bold', letterSpacing: 0.04, textTransform: 'none', textShadow: 'gold' } },
  { label: 'Hindi Mantra', patch: { fontSize: 20, fontWeight: 'normal', letterSpacing: 0.08, textTransform: 'none' } },
  { label: 'Editorial Upper', patch: { fontSize: 12, fontWeight: 'bold', letterSpacing: 0.24, textTransform: 'uppercase' } },
  { label: 'Minimal Body', patch: { fontSize: 15, fontWeight: 'normal', letterSpacing: 0, lineHeight: 1.6, textShadow: 'none' } },
];

export function ElementInspectorPanel({
  selectedElementId,
  position,
  style,
  customElement,
  onUpdatePosition,
  onUpdateStyle,
  onUpdateCustomContent,
  onDuplicateCustom,
  onDeleteCustom,
  onResetElement,
}: ElementInspectorPanelProps) {
  const isImageLike =
    customElement?.kind === 'image' ||
    selectedElementId.includes('image') ||
    selectedElementId.includes('photo') ||
    selectedElementId.includes('arch');

  return (
    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-blue-950 truncate">
          {customElement ? customElement.label : `Element: ${selectedElementId}`}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={style.locked ? 'Unlock element' : 'Lock element'}
            onClick={() => onUpdateStyle({ locked: !style.locked })}
            className={`p-1 rounded ${style.locked ? 'bg-amber-100 text-amber-800' : 'hover:bg-blue-100 text-blue-800'}`}
          >
            {style.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title={style.hidden ? 'Show element' : 'Hide element'}
            onClick={() => onUpdateStyle({ hidden: !style.hidden })}
            className={`p-1 rounded ${style.hidden ? 'bg-rose-100 text-rose-700' : 'hover:bg-blue-100 text-blue-800'}`}
          >
            {style.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          {customElement && onDuplicateCustom && (
            <button
              type="button"
              title="Duplicate"
              onClick={onDuplicateCustom}
              className="p-1 rounded hover:bg-blue-100 text-blue-800"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          {customElement && onDeleteCustom && (
            <button
              type="button"
              title="Delete element"
              onClick={onDeleteCustom}
              className="p-1 rounded hover:bg-rose-100 text-rose-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onResetElement}
            title="Reset position & styles"
            className="inline-flex items-center gap-0.5 text-[10px] font-medium text-blue-700 hover:underline pl-1"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Inline Text Content Editor */}
      {customElement?.kind === 'text' && onUpdateCustomContent && (
        <div>
          <label className="block text-[10px] font-semibold text-blue-900 mb-0.5">Text Content</label>
          <textarea
            rows={2}
            className="input-field py-1.5 text-xs bg-white"
            value={customElement.content}
            onChange={(e) => onUpdateCustomContent(e.target.value)}
          />
        </div>
      )}

      {/* Position (X, Y) & Z-Index */}
      <div className="grid grid-cols-3 gap-1.5">
        <div>
          <label className="block text-[10px] text-blue-900 mb-0.5">X (px)</label>
          <input
            type="number"
            className="input-field py-1 text-xs bg-white"
            value={position.x}
            onChange={(e) => onUpdatePosition({ x: Number(e.target.value) || 0, y: position.y })}
          />
        </div>
        <div>
          <label className="block text-[10px] text-blue-900 mb-0.5">Y (px)</label>
          <input
            type="number"
            className="input-field py-1 text-xs bg-white"
            value={position.y}
            onChange={(e) => onUpdatePosition({ x: position.x, y: Number(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="block text-[10px] text-blue-900 mb-0.5">Layer Z</label>
          <input
            type="number"
            className="input-field py-1 text-xs bg-white"
            value={style.zIndex ?? 0}
            onChange={(e) => onUpdateStyle({ zIndex: Number(e.target.value) || 0 })}
          />
        </div>
      </div>

      {/* Quick Align */}
      <div className="flex items-center justify-between gap-1 bg-white rounded-lg p-1 border border-blue-200">
        <button type="button" title="Align Left" onClick={() => onUpdatePosition({ x: -120, y: position.y })} className="p-1 rounded hover:bg-blue-50 text-blue-900">
          <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Center Horizontally" onClick={() => onUpdatePosition({ x: 0, y: position.y })} className="p-1 rounded hover:bg-blue-50 text-blue-900">
          <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Align Right" onClick={() => onUpdatePosition({ x: 120, y: position.y })} className="p-1 rounded hover:bg-blue-50 text-blue-900">
          <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />
        </button>
        <div className="w-px h-4 bg-blue-200" />
        <button type="button" title="Align Top" onClick={() => onUpdatePosition({ x: position.x, y: -40 })} className="p-1 rounded hover:bg-blue-50 text-blue-900">
          <AlignVerticalJustifyStart className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Center Vertically" onClick={() => onUpdatePosition({ x: position.x, y: 0 })} className="p-1 rounded hover:bg-blue-50 text-blue-900">
          <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />
        </button>
        <button type="button" title="Align Bottom" onClick={() => onUpdatePosition({ x: position.x, y: 40 })} className="p-1 rounded hover:bg-blue-50 text-blue-900">
          <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Typography Studio */}
      {!isImageLike && customElement?.kind !== 'svg' && (
        <div className="pt-2 border-t border-blue-200/80 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-950">
            Typography Studio
          </p>
          <div className="flex flex-wrap gap-1">
            {TYPOGRAPHY_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onUpdateStyle(p.patch)}
                className="px-2 py-0.5 rounded bg-white border border-blue-200 text-[10px] font-medium text-blue-950 hover:bg-blue-100"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] text-blue-900 mb-0.5">Line Height</label>
              <input
                type="number"
                step="0.1"
                min="0.9"
                max="2.5"
                className="input-field py-1 text-xs bg-white"
                value={style.lineHeight ?? 1.4}
                onChange={(e) => onUpdateStyle({ lineHeight: Number(e.target.value) || 1.4 })}
              />
            </div>
            <div>
              <label className="block text-[10px] text-blue-900 mb-0.5">Letter Spacing (em)</label>
              <input
                type="number"
                step="0.02"
                min="-0.05"
                max="0.5"
                className="input-field py-1 text-xs bg-white"
                value={style.letterSpacing ?? 0}
                onChange={(e) => onUpdateStyle({ letterSpacing: Number(e.target.value) || 0 })}
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] text-blue-900 mb-0.5">Font Family</label>
            <select
              className="input-field py-1 text-xs bg-white"
              value={style.fontFamily || ''}
              onChange={(e) => onUpdateStyle({ fontFamily: e.target.value || undefined })}
            >
              <option value="">Template Default</option>
              <option value="Cormorant Garamond">Cormorant Garamond</option>
              <option value="Cinzel">Cinzel</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Great Vibes">Great Vibes (Script)</option>
              <option value="Rozha One">Rozha One (Hindi Display)</option>
              <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi</option>
              <option value="DM Sans">DM Sans</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] text-blue-900 mb-0.5">Text Gradient</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.textGradient || ''}
                onChange={(e) => onUpdateStyle({ textGradient: e.target.value || undefined })}
              >
                <option value="">Solid Color</option>
                <option value="linear-gradient(135deg, #d4af37, #fff1c1, #b8860b)">Antique Gold Foil</option>
                <option value="linear-gradient(135deg, #173F73, #286fd1)">Udaipur Royal Blue</option>
                <option value="linear-gradient(135deg, #8a1c1c, #f58220)">Marigold Crimson</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-blue-900 mb-0.5">Text Outline</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.textOutline || ''}
                onChange={(e) => onUpdateStyle({ textOutline: e.target.value || undefined })}
              >
                <option value="">None</option>
                <option value="1px #d4af37">Gold Hairline</option>
                <option value="1px #102747">Indigo Crisp</option>
                <option value="1px #ffffff">Ivory Halo</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] text-blue-900 mb-0.5">Case</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.textTransform || 'none'}
                onChange={(e) =>
                  onUpdateStyle({ textTransform: e.target.value as ElementStyleConfig['textTransform'] })
                }
              >
                <option value="none">Normal</option>
                <option value="uppercase">UPPERCASE</option>
                <option value="capitalize">Title Case</option>
                <option value="lowercase">lowercase</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-blue-900 mb-0.5">Text Shadow</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.textShadow || 'none'}
                onChange={(e) =>
                  onUpdateStyle({ textShadow: e.target.value as ElementStyleConfig['textShadow'] })
                }
              >
                <option value="none">None</option>
                <option value="soft">Soft</option>
                <option value="gold">Gold Glow</option>
                <option value="strong">Strong</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Photo Editing Studio */}
      {isImageLike && (
        <div className="pt-2 border-t border-blue-200/80 space-y-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-950">
            Photo &amp; Frame Studio
          </p>
          <div>
            <label className="block text-[10px] text-blue-900 mb-0.5">Wedding Frame Shape</label>
            <select
              className="input-field py-1 text-xs bg-white"
              value={style.frameShape || 'none'}
              onChange={(e) =>
                onUpdateStyle({ frameShape: e.target.value as ElementStyleConfig['frameShape'] })
              }
            >
              <option value="none">Default</option>
              <option value="arch">Traditional Arch</option>
              <option value="oval">Royal Oval</option>
              <option value="circle">Circular Medallion</option>
              <option value="ornamental-arch">Ornamental Arch</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block text-[10px] text-blue-900">
              Brightness ({style.filterBrightness ?? 100}%)
              <input
                type="range"
                min="60"
                max="140"
                value={style.filterBrightness ?? 100}
                onChange={(e) => onUpdateStyle({ filterBrightness: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </label>
            <label className="block text-[10px] text-blue-900">
              Contrast ({style.filterContrast ?? 100}%)
              <input
                type="range"
                min="60"
                max="140"
                value={style.filterContrast ?? 100}
                onChange={(e) => onUpdateStyle({ filterContrast: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </label>
            <label className="block text-[10px] text-blue-900">
              Saturation ({style.filterSaturate ?? 100}%)
              <input
                type="range"
                min="0"
                max="160"
                value={style.filterSaturate ?? 100}
                onChange={(e) => onUpdateStyle({ filterSaturate: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </label>
            <label className="block text-[10px] text-blue-900">
              Blur ({style.filterBlur ?? 0}px)
              <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={style.filterBlur ?? 0}
                onChange={(e) => onUpdateStyle({ filterBlur: Number(e.target.value) })}
                className="w-full accent-blue-600"
              />
            </label>
          </div>
          <div>
            <label className="block text-[10px] text-blue-900 mb-0.5">Drop Shadow</label>
            <select
              className="input-field py-1 text-xs bg-white"
              value={style.shadow || 'none'}
              onChange={(e) =>
                onUpdateStyle({ shadow: e.target.value as ElementStyleConfig['shadow'] })
              }
            >
              <option value="none">None</option>
              <option value="soft">Soft Shadow</option>
              <option value="gold">Antique Gold Glow</option>
              <option value="dramatic">Dramatic Depth</option>
            </select>
          </div>
        </div>
      )}

      {/* Per-element Entrance Animation */}
      <div className="pt-2 border-t border-blue-200/80 grid grid-cols-2 gap-1.5">
        <div>
          <label className="block text-[10px] text-blue-900 mb-0.5">Element Entrance</label>
          <select
            className="input-field py-1 text-xs bg-white"
            value={style.entranceAnim || 'none'}
            onChange={(e) =>
              onUpdateStyle({ entranceAnim: e.target.value as ElementStyleConfig['entranceAnim'] })
            }
          >
            <option value="none">Default</option>
            <option value="fade-up">Fade Up</option>
            <option value="scale-in">Scale In</option>
            <option value="slide-left">Slide Left</option>
            <option value="slide-right">Slide Right</option>
            <option value="blur-reveal">Blur Reveal</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] text-blue-900 mb-0.5">Delay (s)</label>
          <input
            type="number"
            min="0"
            max="3"
            step="0.1"
            className="input-field py-1 text-xs bg-white"
            value={style.animDelay ?? 0}
            onChange={(e) => onUpdateStyle({ animDelay: Number(e.target.value) || 0 })}
          />
        </div>
      </div>

      <p className="text-[10px] text-blue-800/80">
        Tip: Double-click any text on the canvas to edit inline. Drag or use Arrow keys (Shift = 10px) to nudge.
      </p>
    </div>
  );
}
