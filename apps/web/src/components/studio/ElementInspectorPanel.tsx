import { useState } from 'react';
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
  ChevronDown,
  ChevronRight,
  Maximize2,
  Type,
  Image,
  Layers,
  SlidersHorizontal,
  Scissors,
} from 'lucide-react';
import type { CanvasOverlayElement, ElementStyleConfig } from '@/types';
import { PhotoCropEditor } from './PhotoCropEditor';

const TYPOGRAPHY_PRESETS: { label: string; patch: Partial<ElementStyleConfig> }[] = [
  { label: 'Royal Heading', patch: { fontSize: 34, fontWeight: 'bold', letterSpacing: 0.04, textTransform: 'none', textShadow: 'gold' } },
  { label: 'Hindi Mantra', patch: { fontSize: 20, fontWeight: 'normal', letterSpacing: 0.08, textTransform: 'none' } },
  { label: 'Editorial Upper', patch: { fontSize: 12, fontWeight: 'bold', letterSpacing: 0.24, textTransform: 'uppercase' } },
  { label: 'Minimal Body', patch: { fontSize: 15, fontWeight: 'normal', letterSpacing: 0, lineHeight: 1.6, textShadow: 'none' } },
];

interface CollapsibleSectionProps {
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

function CollapsibleSection({ title, icon, defaultOpen = true, children }: CollapsibleSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-champagne-200 pt-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 w-full text-left py-1"
        aria-expanded={open}
      >
        {open ? <ChevronDown className="w-3.5 h-3.5 text-burgundy-900" /> : <ChevronRight className="w-3.5 h-3.5 text-burgundy-900" />}
        <span className="text-[10px] font-semibold uppercase tracking-wider text-burgundy-950 flex items-center gap-1">
          {icon}
          {title}
        </span>
      </button>
      {open && <div className="space-y-2 mt-1 animate-slide-down">{children}</div>}
    </div>
  );
}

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
  measuredSize?: { width: number; height: number } | null;
}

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
  measuredSize,
}: ElementInspectorPanelProps) {
  const isImageLike =
    customElement?.kind === 'image' ||
    selectedElementId.includes('image') ||
    selectedElementId.includes('photo');

  const [showCropEditor, setShowCropEditor] = useState(false);

  const handleOpenCropEditor = () => {
    if (customElement?.kind === 'image' && customElement.content) {
      setShowCropEditor(true);
    }
  };

  const handleCropSave = (croppedDataUrl: string) => {
    if (customElement?.kind === 'image' && onUpdateCustomContent) {
      onUpdateCustomContent(croppedDataUrl);
    }
    setShowCropEditor(false);
  };

  return (
    <div className="p-3 rounded-xl bg-ivory-50 border border-antique-gold-300 space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-burgundy-950 truncate flex items-center gap-1">
          {customElement?.kind === 'image' && <Image className="w-3.5 h-3.5" />}
          {customElement?.kind === 'svg' && <SlidersHorizontal className="w-3.5 h-3.5" />}
          {customElement?.kind === 'text' && <Type className="w-3.5 h-3.5" />}
          {customElement ? customElement.label : `Element: ${selectedElementId}`}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            title={style.locked ? 'Unlock element' : 'Lock element'}
            onClick={() => onUpdateStyle({ locked: !style.locked })}
            className={`p-1 rounded ${style.locked ? 'bg-amber-100 text-amber-800' : 'hover:bg-champagne-100 text-burgundy-800'}`}
          >
            {style.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            title={style.hidden ? 'Show element' : 'Hide element'}
            onClick={() => onUpdateStyle({ hidden: !style.hidden })}
            className={`p-1 rounded ${style.hidden ? 'bg-rose-100 text-rose-700' : 'hover:bg-champagne-100 text-burgundy-800'}`}
          >
            {style.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
          {customElement && onDuplicateCustom && (
            <button
              type="button"
              title="Duplicate"
              onClick={onDuplicateCustom}
              className="p-1 rounded hover:bg-champagne-100 text-burgundy-800"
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
            className="inline-flex items-center gap-0.5 text-[10px] font-medium text-rv-primary-burgundy hover:underline pl-1"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>
      </div>

      {/* Inline Text Content Editor */}
      {customElement?.kind === 'text' && onUpdateCustomContent && (
        <CollapsibleSection title="Text Content" icon={<Type className="w-3.5 h-3.5" />}>
          <label className="block text-[10px] font-semibold text-burgundy-900 mb-0.5">Text Content</label>
          <textarea
            rows={2}
            className="input-field py-1.5 text-xs bg-white"
            value={customElement.content}
            onChange={(e) => onUpdateCustomContent(e.target.value)}
          />
        </CollapsibleSection>
      )}

      {/* Position & Size */}
      <CollapsibleSection title="Position & Size" icon={<Maximize2 className="w-3.5 h-3.5" />} defaultOpen={true}>
        <div className="grid grid-cols-4 gap-1.5 items-end">
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5 whitespace-nowrap">X (px)</label>
            <input
              type="number"
              className="input-field py-1 text-xs bg-white"
              value={position.x}
              onChange={(e) => onUpdatePosition({ x: Number(e.target.value) || 0, y: position.y })}
            />
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5 whitespace-nowrap">Y (px)</label>
            <input
              type="number"
              className="input-field py-1 text-xs bg-white"
              value={position.y}
              onChange={(e) => onUpdatePosition({ x: position.x, y: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5 whitespace-nowrap">Width (px)</label>
            <input
              type="number"
              className="input-field py-1 text-xs bg-white"
              value={style.width ?? measuredSize?.width ?? ''}
              onChange={(e) => onUpdateStyle({ width: Number(e.target.value) || undefined })}
              placeholder="Auto"
            />
            {measuredSize && (
              <div className="text-[10px] text-rv-antique-gold/80 mt-0.5">Measured: {Math.round(measuredSize.width)}px</div>
            )}
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5 whitespace-nowrap">Height (px)</label>
            <input
              type="number"
              className="input-field py-1 text-xs bg-white"
              value={style.height ?? measuredSize?.height ?? ''}
              onChange={(e) => onUpdateStyle({ height: Number(e.target.value) || undefined })}
              placeholder="Auto"
            />
            {measuredSize && (
              <div className="text-[10px] text-rv-antique-gold/80 mt-0.5">Measured: {Math.round(measuredSize.height)}px</div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 mt-1">
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Rotation (deg)</label>
            <input
              type="number"
              className="input-field py-1 text-xs bg-white"
              value={style.rotate ?? 0}
              onChange={(e) => onUpdateStyle({ rotate: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Scale</label>
            <input
              type="number"
              step="0.05"
              min="0.25"
              max="3"
              className="input-field py-1 text-xs bg-white"
              value={style.scale ?? 1}
              onChange={(e) => onUpdateStyle({ scale: Number(e.target.value) || 1 })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 mt-1">
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Layer Z</label>
            <input
              type="number"
              className="input-field py-1 text-xs bg-white"
              value={style.zIndex ?? 0}
              onChange={(e) => onUpdateStyle({ zIndex: Number(e.target.value) || 0 })}
            />
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Opacity</label>
            <input
              type="number"
              step="0.05"
              min="0"
              max="1"
              className="input-field py-1 text-xs bg-white"
              value={style.opacity ?? 1}
              onChange={(e) => onUpdateStyle({ opacity: Number(e.target.value) || 1 })}
            />
          </div>
        </div>
        {isImageLike && (
          <div className="grid grid-cols-2 gap-1.5 mt-1">
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Fit / Fill</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.objectFit || 'cover'}
                onChange={(e) => onUpdateStyle({ objectFit: e.target.value as 'cover' | 'contain' | 'fill' })}
              >
                <option value="cover">Cover (Fill Frame)</option>
                <option value="contain">Contain (Fit Frame)</option>
                <option value="fill">Fill (Stretch)</option>
              </select>
            </div>
            <div>
              <label className="flex items-center gap-1 text-[11px]">
                <input
                  type="checkbox"
                  checked={style.aspectLocked}
                  onChange={(e) => onUpdateStyle({ aspectLocked: e.target.checked })}
                  className="rounded border-rv-antique-gold/50 text-rv-antique-gold/80"
                />
                <span>Lock Aspect Ratio</span>
              </label>
            </div>
          </div>
        )}
      </CollapsibleSection>

      {/* Alignment */}
      <CollapsibleSection title="Alignment" icon={<Layers className="w-3.5 h-3.5" />}>
        <div className="flex items-center justify-between gap-1 bg-white rounded-lg p-1 border border-antique-gold-300">
          <button type="button" title="Align Left" onClick={() => onUpdatePosition({ x: -120, y: position.y })} className="p-1 rounded hover:bg-champagne-50 text-burgundy-900">
            <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Center Horizontally" onClick={() => onUpdatePosition({ x: 0, y: position.y })} className="p-1 rounded hover:bg-champagne-50 text-burgundy-900">
            <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Align Right" onClick={() => onUpdatePosition({ x: 120, y: position.y })} className="p-1 rounded hover:bg-champagne-50 text-burgundy-900">
            <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-rv-border" />
          <button type="button" title="Align Top" onClick={() => onUpdatePosition({ x: position.x, y: -40 })} className="p-1 rounded hover:bg-champagne-50 text-burgundy-900">
            <AlignVerticalJustifyStart className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Center Vertically" onClick={() => onUpdatePosition({ x: position.x, y: 0 })} className="p-1 rounded hover:bg-champagne-50 text-burgundy-900">
            <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />
          </button>
          <button type="button" title="Align Bottom" onClick={() => onUpdatePosition({ x: position.x, y: 40 })} className="p-1 rounded hover:bg-champagne-50 text-burgundy-900">
            <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5 mt-1">
          <label className="flex items-center gap-1 text-[11px]">
            <input
              type="checkbox"
              checked={style.locked}
              onChange={(e) => onUpdateStyle({ locked: e.target.checked })}
              className="rounded border-rv-antique-gold/50 text-rv-antique-gold/80"
            />
            <span>Lock Position</span>
          </label>
          <label className="flex items-center gap-1 text-[11px]">
            <input
              type="checkbox"
              checked={style.hidden}
              onChange={(e) => onUpdateStyle({ hidden: e.target.checked })}
              className="rounded border-rv-antique-gold/50 text-rv-antique-gold/80"
            />
            <span>Hide Element</span>
          </label>
        </div>
      </CollapsibleSection>

      {/* Typography */}
      {!isImageLike && customElement?.kind !== 'svg' && (
        <CollapsibleSection title="Typography" icon={<Type className="w-3.5 h-3.5" />}>
          <div className="flex flex-wrap gap-1">
            {TYPOGRAPHY_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onUpdateStyle(p.patch)}
                className="px-2 py-0.5 rounded bg-white border border-antique-gold-300 text-[10px] font-medium text-burgundy-950 hover:bg-champagne-100"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Font Size (px)</label>
              <input
                type="number"
                min="8"
                max="120"
                className="input-field py-1 text-xs bg-white"
                value={style.fontSize ?? 16}
                onChange={(e) => onUpdateStyle({ fontSize: Number(e.target.value) || 16 })}
              />
            </div>
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Line Height</label>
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
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Letter Spacing (em)</label>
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
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Font Weight</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.fontWeight || 'normal'}
                onChange={(e) => onUpdateStyle({ fontWeight: e.target.value as ElementStyleConfig['fontWeight'] })}
              >
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Font Family</label>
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
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Text Gradient</label>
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
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Text Outline</label>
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
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Case</label>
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
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Text Shadow</label>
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
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Text Align</label>
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.textAlign || 'left'}
                onChange={(e) => onUpdateStyle({ textAlign: e.target.value as ElementStyleConfig['textAlign'] })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-burgundy-900 mb-0.5">Text Color</label>
              <input
                type="color"
                className="w-full h-8 rounded border cursor-pointer"
                value={style.color || '#0f1c30'}
                onChange={(e) => onUpdateStyle({ color: e.target.value })}
              />
            </div>
          </div>
        </CollapsibleSection>
      )}

      {/* Photo & Frame Studio */}
      {isImageLike && (
        <CollapsibleSection title="Photo & Frame" icon={<Image className="w-3.5 h-3.5" />}>
          <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
            <div className="flex flex-wrap gap-1">
              {[
                { label: 'Natural', patch: { filterBrightness: 100, filterContrast: 100, filterSaturate: 100, filterSepia: 0, filterGrayscale: 0, filterHueRotate: 0, filterBlur: 0 } },
                { label: 'Royal Portrait', patch: { filterBrightness: 104, filterContrast: 112, filterSaturate: 108, filterSepia: 10, filterGrayscale: 0 } },
                { label: 'Warm Wedding', patch: { filterBrightness: 106, filterContrast: 105, filterSaturate: 115, filterSepia: 18, filterHueRotate: -6 } },
                { label: 'Soft Romantic', patch: { filterBrightness: 110, filterContrast: 94, filterSaturate: 92, filterSepia: 8, filterBlur: 0.5 } },
                { label: 'Vintage', patch: { filterBrightness: 98, filterContrast: 95, filterSaturate: 75, filterSepia: 42, filterGrayscale: 0 } },
                { label: 'Golden Glow', patch: { filterBrightness: 108, filterContrast: 108, filterSaturate: 122, filterSepia: 24, filterHueRotate: -10 } },
                { label: 'B&W', patch: { filterGrayscale: 100, filterContrast: 114, filterBrightness: 104, filterSepia: 0 } },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onUpdateStyle(preset.patch)}
                  className="px-2 py-0.5 rounded bg-white border border-antique-gold-300 text-[10px] font-medium text-burgundy-950 hover:bg-champagne-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {customElement?.kind === 'image' && customElement.content && (
              <button
                type="button"
                onClick={handleOpenCropEditor}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rv-primary-burgundy text-white text-[10px] font-semibold hover:bg-rv-deep-wine transition-colors"
                title="Open Crop Editor"
              >
                <Scissors className="w-3 h-3" />
                Crop
              </button>
            )}
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Frame &amp; Mask Shape</label>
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
              <option value="palace-window">Palace Window</option>
              <option value="heart">Heart Mask</option>
              <option value="polaroid">Polaroid Frame</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onUpdateStyle({ flipX: !style.flipX })}
              className={`py-1 rounded-lg border text-[10px] font-semibold ${
                style.flipX ? 'bg-rv-antique-gold text-rv-deep-wine border-rv-antique-gold' : 'bg-white text-rv-primary-burgundy border-rv-border'
              }`}
            >
              Flip Horizontal
            </button>
            <button
              type="button"
              onClick={() => onUpdateStyle({ flipY: !style.flipY })}
              className={`py-1 rounded-lg border text-[10px] font-semibold ${
                style.flipY ? 'bg-rv-antique-gold text-rv-deep-wine border-rv-antique-gold' : 'bg-white text-rv-primary-burgundy border-rv-border'
              }`}
            >
              Flip Vertical
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block text-[10px] text-burgundy-900">
              Pan X ({style.objectPosX ?? 50}%)
              <input
                type="range"
                min="0"
                max="100"
                value={style.objectPosX ?? 50}
                onChange={(e) => onUpdateStyle({ objectPosX: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
            <label className="block text-[10px] text-burgundy-900">
              Pan Y ({style.objectPosY ?? 50}%)
              <input
                type="range"
                min="0"
                max="100"
                value={style.objectPosY ?? 50}
                onChange={(e) => onUpdateStyle({ objectPosY: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block text-[10px] text-burgundy-900">
              Border Radius ({style.borderRadius ?? 0}px)
              <input
                type="range"
                min="0"
                max="9999"
                value={style.borderRadius ?? 0}
                onChange={(e) => onUpdateStyle({ borderRadius: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
            <label className="block text-[10px] text-burgundy-900">
              Object Fit
              <select
                className="input-field py-1 text-xs bg-white"
                value={style.objectFit || 'cover'}
                onChange={(e) => onUpdateStyle({ objectFit: e.target.value as 'cover' | 'contain' })}
              >
                <option value="cover">Cover (Fill)</option>
                <option value="contain">Contain (Fit)</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block text-[10px] text-burgundy-900">
              Temperature ({style.filterHueRotate ?? 0}°)
              <input
                type="range"
                min="-30"
                max="30"
                value={style.filterHueRotate ?? 0}
                onChange={(e) => onUpdateStyle({ filterHueRotate: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
            <label className="block text-[10px] text-burgundy-900">
              Warmth / Sepia ({style.filterSepia ?? 0}%)
              <input
                type="range"
                min="0"
                max="100"
                value={style.filterSepia ?? 0}
                onChange={(e) => onUpdateStyle({ filterSepia: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <label className="block text-[10px] text-burgundy-900">
              Brightness ({style.filterBrightness ?? 100}%)
              <input
                type="range"
                min="60"
                max="140"
                value={style.filterBrightness ?? 100}
                onChange={(e) => onUpdateStyle({ filterBrightness: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
            <label className="block text-[10px] text-burgundy-900">
              Contrast ({style.filterContrast ?? 100}%)
              <input
                type="range"
                min="60"
                max="140"
                value={style.filterContrast ?? 100}
                onChange={(e) => onUpdateStyle({ filterContrast: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
            <label className="block text-[10px] text-burgundy-900">
              Saturation ({style.filterSaturate ?? 100}%)
              <input
                type="range"
                min="0"
                max="160"
                value={style.filterSaturate ?? 100}
                onChange={(e) => onUpdateStyle({ filterSaturate: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
            <label className="block text-[10px] text-burgundy-900">
              Blur ({style.filterBlur ?? 0}px)
              <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={style.filterBlur ?? 0}
                onChange={(e) => onUpdateStyle({ filterBlur: Number(e.target.value) })}
                className="w-full accent-rv-antique-gold"
              />
            </label>
          </div>
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Drop Shadow</label>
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
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Background Fill</label>
            <input
              type="color"
              className="w-full h-8 rounded border cursor-pointer"
              value={style.bgColor || '#ffffff'}
              onChange={(e) => onUpdateStyle({ bgColor: e.target.value })}
            />
          </div>
        </CollapsibleSection>
      )}

      {/* Effects */}
      <CollapsibleSection title="Effects" icon={<SlidersHorizontal className="w-3.5 h-3.5" />}>
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Element Entrance</label>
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
            <label className="block text-[10px] text-burgundy-900 mb-0.5">Delay (s)</label>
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
      </CollapsibleSection>

      <p className="text-[10px] text-burgundy-800/80 border-t border-champagne-200 pt-2">
        Tip: Double-click any text on the canvas to edit inline. Drag or use Arrow keys (Shift = 10px) to nudge.
      </p>

      {/* Photo Crop Editor Modal */}
      {showCropEditor && customElement?.kind === 'image' && customElement.content && (
        <PhotoCropEditor
          imageDataUrl={customElement.content}
          onSave={handleCropSave}
          onCancel={() => setShowCropEditor(false)}
          aspectRatio={style.frameShape === 'circle' ? 1 : style.frameShape === 'oval' ? 4/5 : 3/4}
          initialScale={style.scale}
          initialRotation={style.rotate}
          initialFlipX={style.flipX}
          initialFlipY={style.flipY}
        />
      )}
    </div>
  );
}