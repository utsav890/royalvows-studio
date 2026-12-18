import { useState } from 'react';
import { Palette, Sparkles, Image as ImageIcon, RotateCcw } from 'lucide-react';
import type { WebsiteSectionMeta, WebsiteThemeConfig } from '@/types';

interface StudioBackgroundsDrawerProps {
  activeSection: WebsiteSectionMeta | null;
  theme: WebsiteThemeConfig;
  heroBgUrl?: string;
  onApplySectionBackground: (patch: Partial<WebsiteSectionMeta>) => void;
  onApplyThemeBackground: (color: string) => void;
  onApplyHeroBgImage: (url: string) => void;
  optimizeImage: (file: File, maxDim?: number) => Promise<string>;
}

const SOLID_SWATCHES = [
  { label: 'Warm Parchment', value: '#FAF6EF' },
  { label: 'Udaipur Periwinkle', value: '#9BB7E8' },
  { label: 'Royal Ivory', value: '#FFFDF8' },
  { label: 'Blush Champagne', value: '#F7ECE6' },
  { label: 'Royal Burgundy', value: '#4F0E1C' },
  { label: 'Midnight Navy', value: '#0F1C30' },
  { label: 'Emerald Palace', value: '#0D3B36' },
  { label: 'Sage Courtyard', value: '#EBF2EC' },
];

const GRADIENT_PRESETS = [
  {
    label: 'Lake Pichola Dusk',
    value: 'linear-gradient(135deg, #9bb7e8 0%, #faf6ef 52%, #f4e6c8 100%)',
    textColor: '#0f1c30',
  },
  {
    label: 'Marigold & Silk',
    value: 'linear-gradient(135deg, #fff5e1 0%, #fde2b8 55%, #f9c87c 100%)',
    textColor: '#3a220b',
  },
  {
    label: 'Royal Velvet',
    value: 'linear-gradient(135deg, #3b0814 0%, #5c1224 55%, #2a060f 100%)',
    textColor: '#faf6ef',
  },
  {
    label: 'Midnight Gold',
    value: 'linear-gradient(135deg, #0b1424 0%, #16294a 60%, #0f1c30 100%)',
    textColor: '#faf6ef',
  },
  {
    label: 'Rose Quartz Glow',
    value: 'linear-gradient(135deg, #fdf2f4 0%, #f9e0e6 50%, #f4d3b8 100%)',
    textColor: '#421622',
  },
  {
    label: 'Emerald Heritage',
    value: 'linear-gradient(135deg, #0b332e 0%, #145249 55%, #092622 100%)',
    textColor: '#f7f4ec',
  },
];

const PATTERN_BACKGROUNDS = [
  {
    label: 'Udaipur Courtyard Watercolor',
    value: '/assets/templates/udaipur-courtyard-bg.jpg',
    preview: '/assets/templates/udaipur-courtyard-bg.jpg',
  },
  {
    label: 'Udaipur Mandap Watercolor',
    value: '/assets/templates/udaipur-mandap-bg.jpg',
    preview: '/assets/templates/udaipur-mandap-bg.jpg',
  },
  {
    label: 'Royal Gold Jali Pattern',
    value: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23faf6ef'/%3E%3Cpath d='M32 4 L60 32 L32 60 L4 32 Z' fill='none' stroke='%23d4af37' stroke-opacity='0.22' stroke-width='1.2'/%3E%3Ccircle cx='32' cy='32' r='10' fill='none' stroke='%23d4af37' stroke-opacity='0.18' stroke-width='1'/%3E%3C/svg%3E")`,
  },
  {
    label: 'Subtle Blue Damask',
    value: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'%3E%3Crect width='56' height='56' fill='%23edf3fc'/%3E%3Ccircle cx='28' cy='28' r='18' fill='none' stroke='%23286fd1' stroke-opacity='0.14' stroke-width='1'/%3E%3Ccircle cx='28' cy='28' r='6' fill='%23d4af37' fill-opacity='0.14'/%3E%3C/svg%3E")`,
  },
];

export function StudioBackgroundsDrawer({
  activeSection,
  theme,
  heroBgUrl,
  onApplySectionBackground,
  onApplyThemeBackground,
  onApplyHeroBgImage,
  optimizeImage,
}: StudioBackgroundsDrawerProps) {
  const [target, setTarget] = useState<'section' | 'canvas'>(activeSection ? 'section' : 'canvas');
  const effectiveTarget = activeSection && target === 'section' ? 'section' : 'canvas';

  const applyColorOrGradient = (value: string, suggestedText?: string) => {
    if (effectiveTarget === 'section' && activeSection) {
      onApplySectionBackground({
        background: value,
        ...(suggestedText ? { textColor: suggestedText } : {}),
      });
    } else if (value.startsWith('#')) {
      onApplyThemeBackground(value);
    } else {
      // Gradients apply cleanly to the currently selected section or hero if none
      onApplySectionBackground({
        background: value,
        ...(suggestedText ? { textColor: suggestedText } : {}),
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-2.5 rounded-xl bg-champagne-50 border border-champagne-200 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-burgundy-950">Apply Background To</span>
          {activeSection && (
            <button
              type="button"
              onClick={() => onApplySectionBackground({ background: undefined, overlayOpacity: undefined })}
              className="inline-flex items-center gap-1 text-[10px] font-medium text-burgundy-700 hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Page BG
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!activeSection}
            onClick={() => setTarget('section')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
              effectiveTarget === 'section'
                ? 'bg-burgundy-950 text-white border-burgundy-950'
                : 'bg-white text-dark-brown-700 border-champagne-200 disabled:opacity-40'
            }`}
          >
            {activeSection ? `Page: ${activeSection.label}` : 'Select a Page'}
          </button>
          <button
            type="button"
            onClick={() => setTarget('canvas')}
            className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
              effectiveTarget === 'canvas'
                ? 'bg-burgundy-950 text-white border-burgundy-950'
                : 'bg-white text-dark-brown-700 border-champagne-200'
            }`}
          >
            Global Canvas
          </button>
        </div>
      </div>

      {/* Solid Palettes */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy-900">
          <Palette className="w-3.5 h-3.5" />
          Royal Solids
        </p>
        <div className="grid grid-cols-4 gap-2">
          {SOLID_SWATCHES.map((swatch) => {
            const isDark = ['#4F0E1C', '#0F1C30', '#0D3B36'].includes(swatch.value);
            return (
              <button
                key={swatch.value}
                type="button"
                title={swatch.label}
                onClick={() => applyColorOrGradient(swatch.value, isDark ? '#FAF6EF' : undefined)}
                className="group flex flex-col items-center gap-1"
              >
                <span
                  className="w-full h-9 rounded-lg border border-champagne-300 shadow-sm group-hover:scale-105 transition-transform"
                  style={{ backgroundColor: swatch.value }}
                />
                <span className="text-[10px] text-dark-brown-600 truncate w-full text-center">
                  {swatch.label.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <span className="text-[11px] text-dark-brown-700">Custom Color</span>
          <input
            type="color"
            value={
              effectiveTarget === 'section' && activeSection?.background?.startsWith('#')
                ? activeSection.background
                : theme.backgroundColor
            }
            onChange={(e) => applyColorOrGradient(e.target.value)}
            className="w-8 h-7 rounded border cursor-pointer"
          />
        </div>
      </div>

      {/* Luxury Gradients */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy-900">
          <Sparkles className="w-3.5 h-3.5" />
          Luxury Gradients
        </p>
        <div className="grid grid-cols-2 gap-2">
          {GRADIENT_PRESETS.map((grad) => (
            <button
              key={grad.label}
              type="button"
              onClick={() =>
                onApplySectionBackground({
                  background: grad.value,
                  textColor: grad.textColor,
                })
              }
              className="rounded-xl overflow-hidden border border-champagne-200 hover:border-burgundy-950 text-left transition-all"
            >
              <div className="h-10 w-full" style={{ background: grad.value }} />
              <div className="px-2 py-1 bg-white text-[10px] font-medium text-burgundy-950 truncate">
                {grad.label}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Watercolor & Patterns */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy-900">
          <ImageIcon className="w-3.5 h-3.5" />
          Watercolor &amp; Patterns
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PATTERN_BACKGROUNDS.map((pat) => (
            <button
              key={pat.label}
              type="button"
              onClick={() => {
                if (effectiveTarget === 'canvas' && pat.preview) {
                  onApplyHeroBgImage(pat.preview);
                } else {
                  onApplySectionBackground({
                    background: pat.value.startsWith('url(') ? pat.value : `url('${pat.value}')`,
                  });
                }
              }}
              className="rounded-xl overflow-hidden border border-champagne-200 hover:border-burgundy-950 text-left transition-all"
            >
              <div
                className="h-12 w-full bg-cover bg-center"
                style={{
                  backgroundImage: pat.preview ? `url('${pat.preview}')` : pat.value,
                }}
              />
              <div className="px-2 py-1 bg-white text-[10px] font-medium text-burgundy-950 truncate">
                {pat.label}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Upload / Overlay */}
      <div className="p-3 rounded-xl bg-champagne-50/70 border border-champagne-200 space-y-2">
        <p className="text-[11px] font-semibold text-burgundy-950">
          Upload Background Image
        </p>
        <input
          type="file"
          accept="image/*"
          className="block w-full text-[11px] text-champagne-700"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const dataUrl = await optimizeImage(file, 1400);
            if (effectiveTarget === 'section' && activeSection) {
              onApplySectionBackground({ background: `url('${dataUrl}')` });
            } else {
              onApplyHeroBgImage(dataUrl);
            }
          }}
        />
        {activeSection && (
          <label className="block space-y-1 pt-1">
            <div className="flex items-center justify-between text-[11px] text-dark-brown-700">
              <span>Background Overlay Dim</span>
              <span>{Math.round((activeSection.overlayOpacity ?? 0) * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="0.75"
              step="0.05"
              value={activeSection.overlayOpacity ?? 0}
              onChange={(e) =>
                onApplySectionBackground({ overlayOpacity: Number(e.target.value) })
              }
              className="w-full accent-burgundy-950"
            />
          </label>
        )}
        {heroBgUrl && effectiveTarget === 'canvas' && (
          <button
            type="button"
            onClick={() => onApplyHeroBgImage('')}
            className="text-[11px] text-red-600 hover:underline"
          >
            Remove Hero Background Image
          </button>
        )}
      </div>
    </div>
  );
}
