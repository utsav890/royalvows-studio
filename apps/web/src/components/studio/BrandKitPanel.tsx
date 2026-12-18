import { useState, useMemo } from 'react';
import {
  Palette,
  Type,
  Text,
  Sparkles,
  Plus,
  Trash2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Image,
  Link2,
} from 'lucide-react';
import type {
  BrandKitConfig,
  ColorPalette,
  FontPair,
  TextStylePreset,
  BrandDecoration,
  ColorRole,
  MonogramDesign,
} from '@/types';
import { DEFAULT_BRAND_DECORATIONS, createDefaultBrandKit, DEFAULT_COLOR_ROLES } from '@/website/defaults';

interface BrandKitPanelProps {
  brandKit: BrandKitConfig | undefined;
  project: { bride_name: string; groom_name: string };
  onUpdateBrandKit: (kit: BrandKitConfig) => void;
  onApplyPalette: (palette: ColorPalette) => void;
  onApplyFontPair: (fontPair: FontPair) => void;
  onApplyTextStyle?: (style: TextStylePreset, target: 'heading' | 'body' | 'accent' | 'caption') => void;
  onAddDecoration: (decoration: BrandDecoration) => void;
}

const CATEGORY_LABELS: Record<ColorRole['usage'], string> = {
  primary: 'Primary',
  secondary: 'Secondary',
  accent: 'Accent',
  background: 'Background',
  text: 'Text',
  border: 'Border',
  highlight: 'Highlight',
  custom: 'Custom',
};

const FONT_CATEGORIES = ['royal', 'modern', 'traditional', 'minimal', 'floral', 'custom'] as const;

export function BrandKitPanel({
  brandKit,
  project,
  onUpdateBrandKit,
  onApplyPalette,
  onApplyFontPair,
  onAddDecoration,
}: BrandKitPanelProps) {
  const [activeSection, setActiveSection] = useState<'palettes' | 'fonts' | 'text-styles' | 'decorations' | 'monograms'>('palettes');
  const [editingTextStyle, setEditingTextStyle] = useState<TextStylePreset | null>(null);
  const [showCustomPalette, setShowCustomPalette] = useState(false);
  const [showCustomFontPair, setShowCustomFontPair] = useState(false);
  const [showCustomTextStyle, setShowCustomTextStyle] = useState(false);

  const kit = brandKit || createDefaultBrandKit(project.bride_name, project.groom_name);
  const activePalette = useMemo(() => kit.colorPalettes.find((p: ColorPalette) => p.id === kit.activePaletteId) || kit.colorPalettes[0], [kit]);

  const updateKit = (updates: Partial<BrandKitConfig>) => {
    onUpdateBrandKit({ ...kit, ...updates });
  };

  const handleColorChange = (paletteId: string, role: ColorRole['usage'], hex: string) => {
    const palette = kit.colorPalettes.find((p: ColorPalette) => p.id === paletteId);
    if (!palette) return;
    const colorIndex = palette.colors.findIndex((c: ColorRole) => c.usage === role);
    if (colorIndex === -1) return;
    const newColors = [...palette.colors];
    newColors[colorIndex] = { ...newColors[colorIndex], hex };
    const newPalettes = kit.colorPalettes.map((p: ColorPalette) => p.id === paletteId ? { ...p, colors: newColors } : p);
    updateKit({ colorPalettes: newPalettes });
    if (paletteId === kit.activePaletteId) {
      onApplyPalette({ ...palette, colors: newColors });
    }
  };

  const handleAddCustomPalette = () => {
    const newPalette: ColorPalette = {
      id: `palette-${Date.now()}`,
      name: 'Custom Palette',
      colors: DEFAULT_COLOR_ROLES.map((c: ColorRole) => ({ ...c, hex: c.hex })),
      isCustom: true,
    };
    updateKit({ colorPalettes: [...kit.colorPalettes, newPalette], activePaletteId: newPalette.id });
    onApplyPalette(newPalette);
    setShowCustomPalette(false);
  };

  const handleAddCustomFontPair = () => {
    const newFontPair: FontPair = {
      id: `font-${Date.now()}`,
      name: 'Custom Font Pair',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      category: 'custom',
      isCustom: true,
    };
    updateKit({ fontPairs: [...kit.fontPairs, newFontPair], activeFontPairId: newFontPair.id });
    onApplyFontPair(newFontPair);
    setShowCustomFontPair(false);
  };

  const handleAddCustomTextStyle = () => {
    const newStyle: TextStylePreset = {
      id: `text-${Date.now()}`,
      name: 'Custom Style',
      fontSize: 18,
      fontWeight: 'normal',
      letterSpacing: 0,
      lineHeight: 1.6,
      textTransform: 'none',
      textColor: '#291711',
      textShadow: 'none',
      usage: 'body',
    };
    updateKit({ textStyles: [...kit.textStyles, newStyle] });
    setShowCustomTextStyle(false);
  };

  const handleDeletePalette = (id: string) => {
    if (kit.colorPalettes.length <= 1) return;
    const newPalettes = kit.colorPalettes.filter((p: ColorPalette) => p.id !== id);
    const newActive = newPalettes[0]?.id || '';
    updateKit({ colorPalettes: newPalettes, activePaletteId: newActive });
    const activeP = newPalettes.find((p: ColorPalette) => p.id === newActive);
    if (activeP) onApplyPalette(activeP);
  };

  const handleDeleteFontPair = (id: string) => {
    if (kit.fontPairs.length <= 1) return;
    const newPairs = kit.fontPairs.filter((f: FontPair) => f.id !== id);
    const newActive = newPairs[0]?.id || '';
    updateKit({ fontPairs: newPairs, activeFontPairId: newActive });
    const activeF = newPairs.find((f: FontPair) => f.id === newActive);
    if (activeF) onApplyFontPair(activeF);
  };

  const handleDeleteTextStyle = (id: string) => {
    updateKit({ textStyles: kit.textStyles.filter(t => t.id !== id) });
  };

  const handleDuplicatePalette = (palette: ColorPalette) => {
    const duplicated: ColorPalette = {
      ...palette,
      id: `palette-${Date.now()}`,
      name: `${palette.name} Copy`,
      isCustom: true,
    };
    updateKit({ colorPalettes: [...kit.colorPalettes, duplicated] });
  };

  const handleDuplicateFontPair = (fontPair: FontPair) => {
    const duplicated: FontPair = {
      ...fontPair,
      id: `font-${Date.now()}`,
      name: `${fontPair.name} Copy`,
      isCustom: true,
    };
    updateKit({ fontPairs: [...kit.fontPairs, duplicated] });
  };

  const handleDuplicateTextStyle = (style: TextStylePreset) => {
    const duplicated: TextStylePreset = {
      ...style,
      id: `text-${Date.now()}`,
      name: `${style.name} Copy`,
    };
    updateKit({ textStyles: [...kit.textStyles, duplicated] });
  };

  const sections = [
    { id: 'palettes', label: 'Color Palettes', icon: Palette, count: kit.colorPalettes.length },
    { id: 'fonts', label: 'Font Pairings', icon: Type, count: kit.fontPairs.length },
    { id: 'text-styles', label: 'Text Styles', icon: Text, count: kit.textStyles.length },
    { id: 'decorations', label: 'Decorations', icon: Sparkles, count: kit.decorations.length },
    { id: 'monograms', label: 'Monograms', icon: Link2, count: kit.monograms.length },
  ];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Section Navigation */}
      <div className="border-b border-champagne-200 bg-champagne-50/50 px-3 py-2">
        <div className="flex flex-wrap gap-1" role="tablist">
          {sections.map((section) => (
            <button
              key={section.id}
              role="tab"
              aria-selected={activeSection === section.id}
              onClick={() => setActiveSection(section.id as typeof activeSection)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeSection === section.id
                  ? 'bg-white text-burgundy-950 shadow-sm border border-champagne-200'
                  : 'text-dark-brown-600 hover:text-burgundy-950 hover:bg-champagne-100'
              }`}
            >
              <section.icon className="w-3.5 h-3.5" />
              <span>{section.label}</span>
              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-champagne-100 text-champagne-700">
                {section.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Content Panels */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* COLOR PALETTES */}
        {activeSection === 'palettes' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Color Palettes</h3>
              <button
                onClick={() => setShowCustomPalette(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
              >
                <Plus className="w-3.5 h-3.5" />
                New Palette
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {kit.colorPalettes.map((palette: ColorPalette) => (
                <div
                  key={palette.id}
                  className={`relative p-3 rounded-xl border-2 transition-all ${
                    palette.id === kit.activePaletteId
                      ? 'border-burgundy-950 bg-burgundy-50/50 shadow-sm'
                      : 'border-champagne-200 hover:border-antique-gold-300 bg-white'
                  }`}
                >
                  {palette.id === kit.activePaletteId && (
                    <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-burgundy-950 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={palette.name}
                        onChange={(e) => {
                          const newPalettes = kit.colorPalettes.map(p =>
                            p.id === palette.id ? { ...p, name: e.target.value } : p
                          );
                          updateKit({ colorPalettes: newPalettes });
                        }}
                        className={`text-xs font-semibold bg-transparent border-none outline-none w-auto max-w-[120px] ${
                          palette.isCustom ? 'text-burgundy-950' : 'text-champagne-600'
                        }`}
                      />
                      {palette.isCustom && (
                        <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-emerald-50 text-emerald-700">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          updateKit({ activePaletteId: palette.id });
                          onApplyPalette(palette);
                        }}
                        className="p-1 rounded hover:bg-champagne-100 text-champagne-600"
                        title="Apply Palette"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDuplicatePalette(palette)}
                        className="p-1 rounded hover:bg-champagne-100 text-champagne-600"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {palette.isCustom && (
                        <button
                          onClick={() => handleDeletePalette(palette.id)}
                          className="p-1 rounded hover:bg-red-50 text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 mb-3">
                    {palette.colors.map((color: ColorRole) => (
                      <div key={color.usage} className="space-y-1">
                        <div className="relative">
                          <input
                            type="color"
                            value={color.hex}
                            onChange={(e) => handleColorChange(palette.id, color.usage, e.target.value)}
                            className="w-full h-10 rounded-lg border border-champagne-200 cursor-pointer appearance-none"
                          />
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            {color.hex === '#000000' || color.hex === '#ffffff' ? (
                              <span className="text-[10px] font-bold text-white/80 mix-blend-difference">#{color.usage.slice(0,3)}</span>
                            ) : (
                              <span className="text-[10px] font-bold text-white/90 drop-shadow">{color.usage.slice(0,3)}</span>
                            )}
                          </div>
                        </div>
                        <span className="text-[10px] text-champagne-600 truncate block">{CATEGORY_LABELS[color.usage]}</span>
                        <input
                          type="text"
                          value={color.hex}
                          onChange={(e) => handleColorChange(palette.id, color.usage, e.target.value)}
                          className="text-[10px] font-mono text-center bg-champagne-50 border border-champagne-200 rounded px-1 py-0.5"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-champagne-200">
                    <button
                      onClick={() => onApplyPalette(palette)}
                      className="w-full py-1.5 text-xs font-medium rounded-lg bg-antique-gold-500 text-burgundy-950 hover:bg-antique-gold-400"
                    >
                      Apply to Invitation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FONT PAIRINGS */}
        {activeSection === 'fonts' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Font Pairings</h3>
              <button
                onClick={() => setShowCustomFontPair(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
              >
                <Plus className="w-3.5 h-3.5" />
                New Pairing
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {kit.fontPairs.map((fontPair: FontPair) => (
                <div
                  key={fontPair.id}
                  className={`relative p-4 rounded-xl border-2 transition-all ${
                    fontPair.id === kit.activeFontPairId
                      ? 'border-burgundy-950 bg-burgundy-50/50 shadow-sm'
                      : 'border-champagne-200 hover:border-antique-gold-300 bg-white'
                  }`}
                >
                  {fontPair.id === kit.activeFontPairId && (
                    <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-burgundy-950 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}

                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 pr-3">
                      <input
                        type="text"
                        value={fontPair.name}
                        onChange={(e) => {
                          const newPairs = kit.fontPairs.map(f =>
                            f.id === fontPair.id ? { ...f, name: e.target.value } : f
                          );
                          updateKit({ fontPairs: newPairs });
                        }}
                        className={`text-sm font-semibold bg-transparent border-none outline-none w-full ${
                          fontPair.isCustom ? 'text-burgundy-950' : 'text-champagne-600'
                        }`}
                      />
                      <div className="flex items-center gap-1.5 mt-1">
                        {FONT_CATEGORIES.map(cat => (
                          <span
                            key={cat}
                            className={`px-1.5 py-0.5 text-[10px] font-medium rounded-full ${
                              fontPair.category === cat
                                ? 'bg-burgundy-950 text-white'
                                : 'bg-champagne-100 text-champagne-700'
                            }`}
                          >
                            {cat.charAt(0).toUpperCase() + cat.slice(1)}
                          </span>
                        ))}
                        {fontPair.isCustom && (
                          <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-emerald-50 text-emerald-700">
                            Custom
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          updateKit({ activeFontPairId: fontPair.id });
                          onApplyFontPair(fontPair);
                        }}
                        className="p-1.5 rounded hover:bg-champagne-100 text-champagne-600"
                        title="Apply"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDuplicateFontPair(fontPair)}
                        className="p-1.5 rounded hover:bg-champagne-100 text-champagne-600"
                        title="Duplicate"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      {fontPair.isCustom && (
                        <button
                          onClick={() => handleDeleteFontPair(fontPair.id)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[10px] font-medium text-champagne-600 mb-1">Heading Font</label>
                      <select
                        value={fontPair.headingFont}
                        onChange={(e) => {
                          const newPairs = kit.fontPairs.map(f =>
                            f.id === fontPair.id ? { ...f, headingFont: e.target.value } : f
                          );
                          updateKit({ fontPairs: newPairs });
                          if (fontPair.id === kit.activeFontPairId) onApplyFontPair({ ...fontPair, headingFont: e.target.value });
                        }}
                        className="w-full input-field py-1.5 text-xs"
                      >
                        <option value="Cormorant Garamond">Cormorant Garamond</option>
                        <option value="Playfair Display">Playfair Display</option>
                        <option value="Cinzel">Cinzel</option>
                        <option value="Great Vibes">Great Vibes</option>
                        <option value="Dancing Script">Dancing Script</option>
                        <option value="Rozha One">Rozha One</option>
                        <option value="Noto Serif Tamil">Noto Serif Tamil</option>
                        <option value="Noto Serif Bengali">Noto Serif Bengali</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-champagne-600 mb-1">Body Font</label>
                      <select
                        value={fontPair.bodyFont}
                        onChange={(e) => {
                          const newPairs = kit.fontPairs.map(f =>
                            f.id === fontPair.id ? { ...f, bodyFont: e.target.value } : f
                          );
                          updateKit({ fontPairs: newPairs });
                          if (fontPair.id === kit.activeFontPairId) onApplyFontPair({ ...fontPair, bodyFont: e.target.value });
                        }}
                        className="w-full input-field py-1.5 text-xs"
                      >
                        <option value="DM Sans">DM Sans</option>
                        <option value="Poppins">Poppins</option>
                        <option value="Inter">Inter</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium text-champagne-600 mb-1">Blessing Font (Optional)</label>
                      <select
                        value={fontPair.blessingFont || ''}
                        onChange={(e) => {
                          const newPairs = kit.fontPairs.map(f =>
                            f.id === fontPair.id ? { ...f, blessingFont: e.target.value || undefined } : f
                          );
                          updateKit({ fontPairs: newPairs });
                        }}
                        className="w-full input-field py-1.5 text-xs"
                      >
                        <option value="">None</option>
                        <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi</option>
                        <option value="Noto Serif Tamil">Noto Serif Tamil</option>
                        <option value="Noto Serif Bengali">Noto Serif Bengali</option>
                        <option value="Noto Sans Gurmukhi">Noto Sans Gurmukhi</option>
                      </select>
                    </div>

                    {/* Live Preview */}
                    <div className="pt-2 border-t border-champagne-200 space-y-1">
                      <p style={{ fontFamily: `'${fontPair.headingFont}', Georgia, serif`, fontSize: '20px', fontWeight: 600, color: activePalette.colors.find(c => c.usage === 'primary')?.hex }}>
                        {project.groom_name} &amp; {project.bride_name}
                      </p>
                      <p style={{ fontFamily: `'${fontPair.bodyFont}', sans-serif`, fontSize: '13px', lineHeight: 1.6, color: activePalette.colors.find(c => c.usage === 'text')?.hex }}>
                        Together with their families, joyfully invite you to celebrate their union.
                      </p>
                      {fontPair.blessingFont && (
                        <p style={{ fontFamily: `'${fontPair.blessingFont}', serif`, fontSize: '16px', color: activePalette.colors.find(c => c.usage === 'accent')?.hex }}>
                          श्री गणेशाय नमः
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-champagne-200">
                    <button
                      onClick={() => {
                        updateKit({ activeFontPairId: fontPair.id });
                        onApplyFontPair(fontPair);
                      }}
                      className="w-full py-1.5 text-xs font-medium rounded-lg bg-antique-gold-500 text-burgundy-950 hover:bg-antique-gold-400"
                    >
                      Apply to Invitation
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TEXT STYLES */}
        {activeSection === 'text-styles' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Text Styles</h3>
              <button
                onClick={() => setShowCustomTextStyle(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
              >
                <Plus className="w-3.5 h-3.5" />
                New Style
              </button>
            </div>

            <div className="space-y-2">
              {kit.textStyles.map((style) => (
                <div
                  key={style.id}
                  className={`p-3 rounded-xl border transition-all ${
                    style.id === editingTextStyle?.id
                      ? 'border-burgundy-950 bg-burgundy-50/50'
                      : 'border-champagne-200 hover:border-antique-gold-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1">
                      <button
                        onClick={() => setEditingTextStyle(editingTextStyle?.id === style.id ? null : style)}
                        className="p-1 rounded hover:bg-champagne-100"
                      >
                        {editingTextStyle?.id === style.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          value={style.name}
                          onChange={(e) => {
                            const newStyles = kit.textStyles.map(s =>
                              s.id === style.id ? { ...s, name: e.target.value } : s
                            );
                            updateKit({ textStyles: newStyles });
                          }}
                          className="text-sm font-semibold bg-transparent border-none outline-none w-full"
                        />
                        <div className="flex items-center gap-1.5 mt-1 text-[10px] text-champagne-600">
                          <span className="px-1.5 py-0.5 rounded-full bg-champagne-100 text-champagne-700">
                            {style.usage.charAt(0).toUpperCase() + style.usage.slice(1)}
                          </span>
                          <span>{style.fontSize}px</span>
                          <span>{style.fontWeight}</span>
                          <span className="font-mono">{style.lineHeight}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDuplicateTextStyle(style)}
                        className="p-1.5 rounded hover:bg-champagne-100 text-champagne-600"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteTextStyle(style.id)}
                        className="p-1.5 rounded hover:bg-red-50 text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingTextStyle?.id === style.id && (
                    <div className="mt-3 pt-3 border-t border-champagne-200 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Font Size</label>
                          <input
                            type="number"
                            value={style.fontSize}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, fontSize: Number(e.target.value) } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                            min="8"
                            max="96"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Line Height</label>
                          <input
                            type="number"
                            step="0.1"
                            value={style.lineHeight}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, lineHeight: Number(e.target.value) } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                            min="1"
                            max="3"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Letter Spacing</label>
                          <input
                            type="number"
                            step="0.01"
                            value={style.letterSpacing}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, letterSpacing: Number(e.target.value) } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                            min="-0.1"
                            max="1"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Font Weight</label>
                          <select
                            value={style.fontWeight}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, fontWeight: e.target.value as TextStylePreset['fontWeight'] } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                          >
                            <option value="light">Light</option>
                            <option value="normal">Normal</option>
                            <option value="bold">Bold</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Text Transform</label>
                          <select
                            value={style.textTransform}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, textTransform: e.target.value as TextStylePreset['textTransform'] } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                          >
                            <option value="none">None</option>
                            <option value="uppercase">Uppercase</option>
                            <option value="capitalize">Capitalize</option>
                            <option value="lowercase">Lowercase</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Usage</label>
                          <select
                            value={style.usage}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, usage: e.target.value as TextStylePreset['usage'] } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                          >
                            <option value="heading">Heading</option>
                            <option value="body">Body</option>
                            <option value="caption">Caption</option>
                            <option value="accent">Accent</option>
                            <option value="custom">Custom</option>
                          </select>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Text Color</label>
                          <input
                            type="color"
                            value={style.textColor}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, textColor: e.target.value } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full h-10 rounded-lg border border-champagne-200 cursor-pointer appearance-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Text Shadow</label>
                          <select
                            value={style.textShadow}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, textShadow: e.target.value as TextStylePreset['textShadow'] } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            className="w-full input-field py-1.5 text-xs"
                          >
                            <option value="none">None</option>
                            <option value="soft">Soft</option>
                            <option value="gold">Gold Glow</option>
                            <option value="strong">Strong</option>
                          </select>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] font-medium text-champagne-600 mb-1">Text Gradient (Optional)</label>
                          <input
                            type="text"
                            value={style.textGradient || ''}
                            onChange={(e) => {
                              const newStyles = kit.textStyles.map(s =>
                                s.id === style.id ? { ...s, textGradient: e.target.value || undefined } : s
                              );
                              updateKit({ textStyles: newStyles });
                            }}
                            placeholder="linear-gradient(90deg, #C5A059, #F5D061, #C5A059)"
                            className="w-full input-field py-1.5 text-xs font-mono"
                          />
                        </div>
                      </div>

                      {/* Live Preview */}
                      <div className="pt-2 border-t border-champagne-200">
                        <p
                          style={{
                            fontSize: `${style.fontSize}px`,
                            fontWeight: style.fontWeight,
                            letterSpacing: `${style.letterSpacing}em`,
                            lineHeight: style.lineHeight,
                            textTransform: style.textTransform,
                            color: style.textColor,
                            textShadow: style.textShadow === 'soft' ? '0 1px 2px rgba(0,0,0,0.1)' :
                                       style.textShadow === 'gold' ? '0 0 10px currentColor, 0 0 20px currentColor' :
                                       style.textShadow === 'strong' ? '0 2px 4px rgba(0,0,0,0.2)' : 'none',
                            background: style.textGradient || 'none',
                            WebkitBackgroundClip: style.textGradient ? 'text' : 'none',
                            WebkitTextFillColor: style.textGradient ? 'transparent' : 'inherit',
                          }}
                        >
                          {style.usage === 'heading' ? `${project.groom_name} &amp; ${project.bride_name}` :
                           style.usage === 'body' ? 'Together with their families, we joyfully invite you to celebrate our union in love and happiness.' :
                           style.usage === 'accent' ? 'SAVE THE DATE' :
                           'Delicate caption text for subtle details'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DECORATIONS */}
        {activeSection === 'decorations' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Decorative Elements</h3>
              <button
                onClick={() => {
                  const newDecoration: BrandDecoration = {
                    id: `dec-${Date.now()}`,
                    name: 'Custom Decoration',
                    svg: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
                    category: 'custom',
                    defaultColor: '#C5A059',
                  };
                  updateKit({ decorations: [...kit.decorations, newDecoration] });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Decoration
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {kit.decorations.map((decoration) => (
                <div
                  key={decoration.id}
                  className="p-3 rounded-xl border border-champagne-200 bg-white hover:border-antique-gold-300 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <input
                      type="text"
                      value={decoration.name}
                      onChange={(e) => {
                        const newDecs = kit.decorations.map(d =>
                          d.id === decoration.id ? { ...d, name: e.target.value } : d
                        );
                        updateKit({ decorations: newDecs });
                      }}
                      className="text-xs font-medium bg-transparent border-none outline-none flex-1"
                    />
                    <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-champagne-100 text-champagne-700 capitalize">
                      {decoration.category}
                    </span>
                  </div>
                  <div className="w-full aspect-square rounded-lg border border-champagne-200 bg-champagne-50 flex items-center justify-center overflow-hidden" style={{ color: decoration.defaultColor }}>
                    <div dangerouslySetInnerHTML={{ __html: decoration.svg }} />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="color"
                      value={decoration.defaultColor}
                      onChange={(e) => {
                        const newDecs = kit.decorations.map(d =>
                          d.id === decoration.id ? { ...d, defaultColor: e.target.value } : d
                        );
                        updateKit({ decorations: newDecs });
                      }}
                      className="w-7 h-7 rounded border cursor-pointer appearance-none"
                    />
                    <span className="text-[10px] font-mono text-champagne-600 flex-1">{decoration.defaultColor}</span>
                    <button
                      onClick={() => onAddDecoration(decoration)}
                      className="px-2 py-1 text-[10px] font-medium rounded bg-antique-gold-500 text-burgundy-950 hover:bg-antique-gold-400"
                    >
                      Add to Canvas
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MONOGRAMS */}
        {activeSection === 'monograms' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Monogram Designer</h3>
              <p className="text-xs text-champagne-600">Create interlocking initials for the couple</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {kit.monograms.map((monogram) => (
                <div
                  key={monogram.id}
                  className={`relative p-4 rounded-xl border-2 transition-all ${
                    monogram.id === kit.activeMonogramId
                      ? 'border-burgundy-950 bg-burgundy-50/50 shadow-sm'
                      : 'border-champagne-200 hover:border-antique-gold-300 bg-white'
                  }`}
                >
                  {monogram.id === kit.activeMonogramId && (
                    <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-burgundy-950 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}

                  {/* Monogram Preview */}
                  <div className="mb-4">
                    <MonogramPreview
                      monogram={monogram}
                      size={120}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-champagne-600 capitalize">{monogram.style}</span>
                      <select
                        value={monogram.style}
                        onChange={(e) => {
                          const newMonograms = kit.monograms.map(m =>
                            m.id === monogram.id ? { ...m, style: e.target.value as MonogramDesign['style'] } : m
                          );
                          updateKit({ monograms: newMonograms });
                        }}
                        className="input-field py-1 text-xs w-auto"
                      >
                        <option value="royal">Royal</option>
                        <option value="floral">Floral</option>
                        <option value="traditional">Traditional</option>
                        <option value="minimal">Minimal</option>
                        <option value="custom">Custom</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-xs text-champagne-600">
                        <input
                          type="checkbox"
                          checked={monogram.interlocking}
                          onChange={(e) => {
                            const newMonograms = kit.monograms.map(m =>
                              m.id === monogram.id ? { ...m, interlocking: e.target.checked } : m
                            );
                            updateKit({ monograms: newMonograms });
                          }}
                          className="w-3.5 h-3.5 rounded border-champagne-300 text-burgundy-950 focus:ring-burgundy-950"
                        />
                        <span>Interlocking</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-champagne-600 mb-1">Color</label>
                      <input
                        type="color"
                        value={monogram.color}
                        onChange={(e) => {
                          const newMonograms = kit.monograms.map(m =>
                            m.id === monogram.id ? { ...m, color: e.target.value } : m
                          );
                          updateKit({ monograms: newMonograms });
                        }}
                        className="w-full h-8 rounded-lg border border-champagne-200 cursor-pointer appearance-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-champagne-600 mb-1">Background</label>
                      <input
                        type="color"
                        value={monogram.backgroundColor || '#FFFFFF'}
                        onChange={(e) => {
                          const newMonograms = kit.monograms.map(m =>
                            m.id === monogram.id ? { ...m, backgroundColor: e.target.value } : m
                          );
                          updateKit({ monograms: newMonograms });
                        }}
                        className="w-full h-8 rounded-lg border border-champagne-200 cursor-pointer appearance-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          updateKit({ activeMonogramId: monogram.id });
                        }}
                        className="col-span-2 py-1.5 text-xs font-medium rounded-lg bg-antique-gold-500 text-burgundy-950 hover:bg-antique-gold-400"
                      >
                        Set as Active
                      </button>
                      <button
                        onClick={() => {
                          // Export as SVG
                          const svg = generateMonogramSVG(monogram);
                          const blob = new Blob([svg], { type: 'image/svg+xml' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `monogram-${monogram.style}.svg`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-2 py-1.5 text-xs font-medium rounded-lg bg-champagne-100 text-burgundy-950 border border-champagne-200 hover:bg-champagne-200"
                      >
                        <Download className="w-3.5 h-3.5 inline mr-1" />
                        Export SVG
                      </button>
                      <button
                        onClick={() => {
                          // Export as PNG (would need canvas rendering)
                          alert('PNG export requires canvas rendering - SVG exported instead');
                        }}
                        className="px-2 py-1.5 text-xs font-medium rounded-lg bg-champagne-100 text-burgundy-950 border border-champagne-200 hover:bg-champagne-200"
                      >
                        <Image className="w-3.5 h-3.5 inline mr-1" />
                        Export PNG
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Add New Monogram */}
              <div className="p-4 rounded-xl border-2 border-dashed border-champagne-200 bg-champagne-50/50 text-center">
                <Plus className="w-8 h-8 mx-auto mb-2 text-champagne-400" />
                <p className="text-sm text-champagne-600 mb-3">Create a new monogram design</p>
                <button
                  onClick={() => {
                    const brideInitial = project.bride_name?.charAt(0).toUpperCase() || 'B';
                    const groomInitial = project.groom_name?.charAt(0).toUpperCase() || 'G';
                    const newMonogram: MonogramDesign = {
                      id: `monogram-${Date.now()}`,
                      brideInitial,
                      groomInitial,
                      style: 'royal',
                      interlocking: true,
                      ornamentId: 'flourish-swirl',
                      color: '#C5A059',
                      backgroundColor: '#FBF7F0',
                      padding: 24,
                    };
                    updateKit({ monograms: [...kit.monograms, newMonogram], activeMonogramId: newMonogram.id });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
                >
                  <Plus className="w-4 h-4" />
                  New Monogram
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Custom Palette Modal */}
      {showCustomPalette && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-antique-gold-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">Create Custom Palette</h3>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Palette Name"
                defaultValue="Custom Palette"
                className="input-field py-2 text-sm"
                ref={(el) => el?.focus()}
              />
              <div className="grid grid-cols-4 gap-2">
                {DEFAULT_COLOR_ROLES.map((role) => (
                  <div key={role.usage} className="space-y-1">
                    <label className="block text-[10px] font-medium text-champagne-600">{CATEGORY_LABELS[role.usage]}</label>
                    <input type="color" defaultValue={role.hex} className="w-full h-8 rounded-lg border cursor-pointer appearance-none" />
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowCustomPalette(false)} className="flex-1 btn-secondary py-2 text-sm">Cancel</button>
              <button onClick={() => { handleAddCustomPalette(); setShowCustomPalette(false); }} className="flex-1 btn-primary py-2 text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Font Pair Modal */}
      {showCustomFontPair && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-antique-gold-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">Create Custom Font Pair</h3>
            <div className="space-y-3">
              <input type="text" placeholder="Font Pair Name" defaultValue="Custom Font Pair" className="input-field py-2 text-sm" ref={(el) => el?.focus()} />
              <select defaultValue="Cormorant Garamond" className="input-field py-2 text-sm">
                <option value="Cormorant Garamond">Cormorant Garamond</option>
                <option value="Playfair Display">Playfair Display</option>
                <option value="Cinzel">Cinzel</option>
                <option value="Great Vibes">Great Vibes</option>
                <option value="Dancing Script">Dancing Script</option>
                <option value="Rozha One">Rozha One</option>
                <option value="Noto Serif Tamil">Noto Serif Tamil</option>
                <option value="Noto Serif Bengali">Noto Serif Bengali</option>
              </select>
              <select defaultValue="DM Sans" className="input-field py-2 text-sm">
                <option value="DM Sans">DM Sans</option>
                <option value="Poppins">Poppins</option>
                <option value="Inter">Inter</option>
              </select>
              <select defaultValue="Tiro Devanagari Hindi" className="input-field py-2 text-sm">
                <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi</option>
                <option value="Noto Serif Tamil">Noto Serif Tamil</option>
                <option value="Noto Serif Bengali">Noto Serif Bengali</option>
                <option value="Noto Sans Gurmukhi">Noto Sans Gurmukhi</option>
              </select>
              <select defaultValue="custom" className="input-field py-2 text-sm">
                <option value="royal">Royal</option>
                <option value="modern">Modern</option>
                <option value="traditional">Traditional</option>
                <option value="minimal">Minimal</option>
                <option value="floral">Floral</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowCustomFontPair(false)} className="flex-1 btn-secondary py-2 text-sm">Cancel</button>
              <button onClick={() => { handleAddCustomFontPair(); setShowCustomFontPair(false); }} className="flex-1 btn-primary py-2 text-sm">Create</button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Text Style Modal */}
      {showCustomTextStyle && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-antique-gold-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">Create Custom Text Style</h3>
            <div className="space-y-3">
              <input type="text" placeholder="Style Name" defaultValue="Custom Style" className="input-field py-2 text-sm" ref={(el) => el?.focus()} />
              <select defaultValue="body" className="input-field py-2 text-sm">
                <option value="heading">Heading</option>
                <option value="body">Body</option>
                <option value="caption">Caption</option>
                <option value="accent">Accent</option>
                <option value="custom">Custom</option>
              </select>
              <input type="number" defaultValue="18" min="8" max="96" className="input-field py-2 text-sm" placeholder="Font Size" />
              <select defaultValue="normal" className="input-field py-2 text-sm">
                <option value="light">Light</option>
                <option value="normal">Normal</option>
                <option value="bold">Bold</option>
              </select>
              <input type="color" defaultValue="#291711" className="w-full h-10 rounded-lg border cursor-pointer appearance-none" />
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowCustomTextStyle(false)} className="flex-1 btn-secondary py-2 text-sm">Cancel</button>
              <button onClick={() => { handleAddCustomTextStyle(); setShowCustomTextStyle(false); }} className="flex-1 btn-primary py-2 text-sm">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MonogramPreview({ monogram, size = 120 }: { monogram: MonogramDesign; size?: number }) {
  const svg = generateMonogramSVG(monogram, size);
  return (
    <div
      className="flex items-center justify-center rounded-xl border-2"
      style={{
        width: size,
        height: size,
        borderColor: monogram.color,
        backgroundColor: monogram.backgroundColor,
      }}
    >
      <div
        dangerouslySetInnerHTML={{ __html: svg }}
        style={{ width: size * 0.8, height: size * 0.8, color: monogram.color }}
      />
    </div>
  );
}

function generateMonogramSVG(monogram: MonogramDesign, size = 120): string {
  const { brideInitial, groomInitial, style, interlocking, ornamentId, color } = monogram;
  const ornamentSvg = DEFAULT_BRAND_DECORATIONS.find((d: BrandDecoration) => d.id === ornamentId)?.svg || '';

  if (style === 'minimal') {
    return `
      <svg viewBox="0 0 200 200" width="${size * 0.8}" height="${size * 0.8}">
        <text x="100" y="115" font-family="Georgia, serif" font-size="80" font-weight="normal" fill="${color}" text-anchor="middle" dominant-baseline="middle">${brideInitial}&amp;${groomInitial}</text>
      </svg>
    `;
  }

  if (style === 'floral') {
    return `
      <svg viewBox="0 0 200 200" width="${size * 0.8}" height="${size * 0.8}">
        <g transform="translate(100, 100)">
          ${ornamentSvg.replace(/currentColor/g, color)}
          <text x="0" y="15" font-family="Georgia, serif" font-size="48" font-weight="normal" fill="${color}" text-anchor="middle" dominant-baseline="middle">${brideInitial}</text>
          <text x="0" y="65" font-family="Georgia, serif" font-size="48" font-weight="normal" fill="${color}" text-anchor="middle" dominant-baseline="middle">${groomInitial}</text>
        </g>
      </svg>
    `;
  }

  if (style === 'traditional') {
    return `
      <svg viewBox="0 0 200 200" width="${size * 0.8}" height="${size * 0.8}">
        <g transform="translate(100, 100)">
          ${ornamentSvg.replace(/currentColor/g, color)}
          <text x="0" y="10" font-family="Georgia, serif" font-size="52" font-weight="bold" fill="${color}" text-anchor="middle" dominant-baseline="middle">${interlocking ? `${brideInitial}${groomInitial}` : `${brideInitial} &amp; ${groomInitial}`}</text>
        </g>
      </svg>
    `;
  }

  // Royal style (default)
  return `
    <svg viewBox="0 0 200 200" width="${size * 0.8}" height="${size * 0.8}">
      <g transform="translate(100, 100)">
        ${ornamentSvg.replace(/currentColor/g, color)}
        <text x="0" y="10" font-family="Cinzel, Georgia, serif" font-size="${interlocking ? '56' : '48'}" font-weight="bold" fill="${color}" text-anchor="middle" dominant-baseline="middle">${interlocking ? `${brideInitial}${groomInitial}` : `${brideInitial} &amp; ${groomInitial}`}</text>
      </g>
    </svg>
  `;
}