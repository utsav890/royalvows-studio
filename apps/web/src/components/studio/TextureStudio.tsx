import { useState, useMemo } from 'react';
import {
  Palette,
  Layers,
  Plus,
  Trash2,
  Copy,
  Check,
  Brush,
  Contrast,
  Blend,
  Download,
  Upload,
  FolderPlus,
  RotateCcw,
} from 'lucide-react';
import type { TextureConfig, TexturePreset, MaterialType } from '@/types';
import { DEFAULT_TEXTURE_PRESETS, createDefaultTextureConfig } from '@/website/defaults';

interface TextureStudioProps {
  textureConfig: TextureConfig | undefined;
  onUpdateTextureConfig: (config: TextureConfig) => void;
}

const MATERIAL_CATEGORIES = ['metallic', 'paper', 'fabric', 'organic', 'mineral', 'custom'] as const;

export function TextureStudio({
  textureConfig,
  onUpdateTextureConfig,
}: TextureStudioProps) {
  const [activeView, setActiveView] = useState<'presets' | 'custom' | 'advanced'>('presets');
  const [showCustomPreset, setShowCustomPreset] = useState(false);
  const [activeMaterial, setActiveMaterial] = useState<MaterialType>('paper');
  const [globalIntensity, setGlobalIntensity] = useState(0.5);
  const [blendMode, setBlendMode] = useState<'overlay' | 'multiply' | 'screen' | 'soft-light' | 'hard-light'>('overlay');

  const config = textureConfig || createDefaultTextureConfig();
  const presets = useMemo(() => [...DEFAULT_TEXTURE_PRESETS, ...config.customPresets], [config.customPresets]);
  const filteredPresets = useMemo(() => presets.filter(p => p.material === activeMaterial), [presets, activeMaterial]);

  const updateConfig = (updates: Partial<TextureConfig>) => {
    onUpdateTextureConfig({ ...config, ...updates });
  };

  const handleIntensityChange = (presetId: string, intensity: number) => {
    const newPresets = config.customPresets.map(p =>
      p.id === presetId ? { ...p, intensity } : p
    );
    updateConfig({ customPresets: newPresets });
  };

  const handleAddCustomPreset = () => {
    const newPreset: TexturePreset = {
      id: `texture-${Date.now()}`,
      name: 'Custom Texture',
      material: activeMaterial,
      pattern: 'noise',
      intensity: 0.5,
      scale: 1,
      rotation: 0,
      color: '#000000',
      opacity: 0.3,
      blendMode: 'overlay',
      isCustom: true,
    };
    updateConfig({ customPresets: [...config.customPresets, newPreset] });
    setShowCustomPreset(false);
  };

  const handleDeletePreset = (id: string) => {
    updateConfig({ customPresets: config.customPresets.filter(p => p.id !== id) });
  };

  const handleDuplicatePreset = (preset: TexturePreset) => {
    const duplicated: TexturePreset = {
      ...preset,
      id: `texture-${Date.now()}`,
      name: `${preset.name} Copy`,
      isCustom: true,
    };
    updateConfig({ customPresets: [...config.customPresets, duplicated] });
  };

  const views = [
    { id: 'presets', label: 'Material Presets', icon: Palette },
    { id: 'custom', label: 'Custom Materials', icon: Brush },
    { id: 'advanced', label: 'Advanced Settings', icon: Blend },
  ];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* View Navigation */}
      <div className="border-b border-champagne-200 bg-champagne-50/50 px-3 py-2">
        <div className="flex flex-wrap gap-1" role="tablist">
          {views.map((view) => (
            <button
              key={view.id}
              role="tab"
              aria-selected={activeView === view.id}
              onClick={() => setActiveView(view.id as typeof activeView)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeView === view.id
                  ? 'bg-white text-burgundy-950 shadow-sm border border-champagne-200'
                  : 'text-dark-brown-600 hover:text-burgundy-950 hover:bg-champagne-100'
              }`}
            >
              <view.icon className="w-3.5 h-3.5" />
              <span>{view.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content Panels */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* MATERIAL PRESETS */}
        {activeView === 'presets' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Material Presets</h3>
              <button
                onClick={() => { setActiveView('custom'); setShowCustomPreset(true); }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Custom
              </button>
            </div>

            {/* Material Category Filter */}
            <div className="flex flex-wrap gap-1.5">
              {MATERIAL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveMaterial(cat as MaterialType)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    activeMaterial === cat
                      ? 'bg-burgundy-950 text-white shadow-sm'
                      : 'bg-white text-dark-brown-600 hover:bg-champagne-100 border border-champagne-200'
                  }`}
                >
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </button>
              ))}
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredPresets.map((preset) => (
                <div
                  key={preset.id}
                  className={`relative p-3 rounded-xl border-2 transition-all ${
                    preset.id === config.activePresetId
                      ? 'border-burgundy-950 bg-burgundy-50/50 shadow-sm'
                      : 'border-champagne-200 hover:border-antique-gold-300 bg-white'
                  }`}
                >
                  {preset.id === config.activePresetId && (
                    <div className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-burgundy-950 text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}

                  {/* Texture Preview */}
                  <div className="mb-3 aspect-square rounded-lg border border-champagne-200 bg-champagne-50 relative overflow-hidden">
                    <TexturePreview preset={preset} />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 hover:opacity-100 transition-opacity" />
                  </div>

                  <div className="flex items-center justify-between mb-2">
                    <input
                      type="text"
                      value={preset.name}
                      onChange={(e) => {
                        const newPresets = config.customPresets.map(p =>
                          p.id === preset.id ? { ...p, name: e.target.value } : p
                        );
                        updateConfig({ customPresets: newPresets });
                      }}
                      className={`text-xs font-semibold bg-transparent border-none outline-none w-auto max-w-[120px] ${
                        preset.isCustom ? 'text-burgundy-950' : 'text-champagne-600'
                      }`}
                    />
                    <span className="px-1.5 py-0.5 text-[10px] font-medium rounded-full bg-champagne-100 text-champagne-700 capitalize">
                      {preset.material}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] font-medium text-champagne-600 w-16">Intensity</label>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={preset.intensity}
                        onChange={(e) => handleIntensityChange(preset.id, Number(e.target.value))}
                        className="flex-1 accent-burgundy-950"
                      />
                      <span className="text-[10px] font-mono text-champagne-600 w-8">{Math.round(preset.intensity * 100)}%</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[10px] text-champagne-600">
                      <span>Scale: {preset.scale}x</span>
                      <span>Rotation: {preset.rotation}°</span>
                      <span>Opacity: {Math.round(preset.opacity * 100)}%</span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-champagne-200">
                      <button
                        onClick={() => {
                          updateConfig({ activePresetId: preset.id });
                        }}
                        className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-antique-gold-500 text-burgundy-950 hover:bg-antique-gold-400"
                      >
                        Set Active
                      </button>
                      <button
                        onClick={() => handleDuplicatePreset(preset)}
                        className="p-1.5 rounded hover:bg-champagne-100 text-champagne-600"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {preset.isCustom && (
                        <button
                          onClick={() => handleDeletePreset(preset.id)}
                          className="p-1.5 rounded hover:bg-red-50 text-red-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOM MATERIALS */}
        {activeView === 'custom' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Custom Material Builder</h3>
              <button
                onClick={() => setShowCustomPreset(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-burgundy-950 text-white hover:bg-burgundy-900"
              >
                <Plus className="w-3.5 h-3.5" />
                New Material
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Builder Panel */}
              <div className="space-y-4 p-4 rounded-xl border border-champagne-200 bg-white">
                <h4 className="font-medium text-burgundy-950">Material Properties</h4>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Material Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Vintage Gold Foil"
                    className="input-field py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Material Type</label>
                  <select className="input-field py-2 text-sm">
                    {MATERIAL_CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Pattern</label>
                  <select className="input-field py-2 text-sm">
                    <option value="noise">Procedural Noise</option>
                    <option value="paper">Paper Grain</option>
                    <option value="linen">Linen Weave</option>
                    <option value="canvas">Canvas Texture</option>
                    <option value="marble">Marble Veins</option>
                    <option value="watercolor">Watercolor Wash</option>
                    <option value="gold-foil">Gold Foil Cracks</option>
                    <option value="embossed">Embossed Pattern</option>
                    <option value="velvet">Velvet Pile</option>
                    <option value="silk">Silk Threads</option>
                    <option value="custom-svg">Custom SVG</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Base Color</label>
                  <input type="color" className="w-full h-10 rounded-lg border cursor-pointer appearance-none" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-medium text-champagne-600 mb-1">Intensity</label>
                    <input type="range" min="0" max="1" step="0.05" value="0.5" className="w-full accent-burgundy-950" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-champagne-600 mb-1">Opacity</label>
                    <input type="range" min="0" max="1" step="0.05" value="0.3" className="w-full accent-burgundy-950" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-champagne-600 mb-1">Scale</label>
                    <input type="number" min="0.1" max="10" step="0.1" value="1" className="input-field py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-champagne-600 mb-1">Rotation</label>
                    <input type="number" min="0" max="360" step="1" value="0" className="input-field py-2 text-sm" />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Blend Mode</label>
                  <select className="input-field py-2 text-sm">
                    <option value="overlay">Overlay</option>
                    <option value="multiply">Multiply</option>
                    <option value="screen">Screen</option>
                    <option value="soft-light">Soft Light</option>
                    <option value="hard-light">Hard Light</option>
                    <option value="color-dodge">Color Dodge</option>
                    <option value="color-burn">Color Burn</option>
                  </select>
                </div>

                <button className="w-full py-2 text-xs font-medium rounded-lg bg-burgundy-950 text-white hover:bg-burgundy-900">
                  Save as Custom Preset
                </button>
              </div>

              {/* Live Preview */}
              <div className="p-4 rounded-xl border border-champagne-200 bg-champagne-50">
                <h4 className="font-medium text-burgundy-950 mb-3">Live Preview</h4>
                <div className="aspect-square rounded-lg border border-champagne-200 bg-white relative overflow-hidden">
                  <TexturePreview preset={{
                    id: 'preview',
                    name: 'Preview',
                    material: 'paper',
                    pattern: 'paper',
                    intensity: 0.5,
                    scale: 1,
                    rotation: 0,
                    color: '#000000',
                    opacity: 0.3,
                    blendMode: 'overlay',
                    isCustom: true,
                  }} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ADVANCED SETTINGS */}
        {activeView === 'advanced' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-burgundy-950">Advanced Texture Settings</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Global Settings */}
              <div className="space-y-4 p-4 rounded-xl border border-champagne-200 bg-white">
                <h4 className="font-medium text-burgundy-950 flex items-center gap-2">
                  <Layers className="w-4 h-4" />
                  Global Texture Settings
                </h4>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Global Intensity</label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={globalIntensity}
                    onChange={(e) => setGlobalIntensity(Number(e.target.value))}
                    className="w-full accent-burgundy-950"
                  />
                  <div className="flex justify-between text-[10px] text-champagne-600 mt-1">
                    <span>Subtle</span>
                    <span className="font-mono">{Math.round(globalIntensity * 100)}%</span>
                    <span>Strong</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-champagne-600 mb-1">Default Blend Mode</label>
                  <select
                    value={blendMode}
                    onChange={(e) => setBlendMode(e.target.value as typeof blendMode)}
                    className="input-field py-2 text-sm"
                  >
                    <option value="overlay">Overlay</option>
                    <option value="multiply">Multiply</option>
                    <option value="screen">Screen</option>
                    <option value="soft-light">Soft Light</option>
                    <option value="hard-light">Hard Light</option>
                    <option value="color-dodge">Color Dodge</option>
                    <option value="color-burn">Color Burn</option>
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs text-champagne-600">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded border-champagne-300 text-burgundy-950" />
                    Enable texture on mobile (performance)
                  </label>
                </div>

                <div>
                  <label className="flex items-center gap-2 text-xs text-champagne-600">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded border-champagne-300 text-burgundy-950" />
                    Respect prefers-reduced-motion
                  </label>
                </div>
              </div>

              {/* Section/Element Overrides */}
              <div className="space-y-4 p-4 rounded-xl border border-champagne-200 bg-white">
                <h4 className="font-medium text-burgundy-950 flex items-center gap-2">
                  <Contrast className="w-4 h-4" />
                  Per-Section Overrides
                </h4>

                <p className="text-xs text-champagne-600">Configure texture overrides for specific sections or elements.</p>

                <div className="space-y-2">
                  <div className="p-3 rounded-lg border border-champagne-200 bg-champagne-50">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-burgundy-950">Hero Section</span>
                      <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-emerald-50 text-emerald-700">Active</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <span>Gold Foil</span>
                      <span>Intensity: 60%</span>
                      <span>Blend: Overlay</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-lg border border-champagne-200 bg-white">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-burgundy-950">Events Section</span>
                      <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-champagne-100 text-champagne-700">Default</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px] text-champagne-600">
                      <span>Paper Grain</span>
                      <span>Intensity: 30%</span>
                      <span>Blend: Multiply</span>
                    </div>
                  </div>
                  <button className="w-full text-xs text-burgundy-950 hover:text-burgundy-700 font-medium">
                    + Add Section Override
                  </button>
                </div>
              </div>
            </div>

            {/* Export/Import */}
            <div className="p-4 rounded-xl border border-champagne-200 bg-white">
              <h4 className="font-medium text-burgundy-950 flex items-center gap-2 mb-3">
                <FolderPlus className="w-4 h-4" />
                Texture Library
              </h4>
              <div className="flex flex-wrap gap-2">
                <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-champagne-100 text-burgundy-950 hover:bg-champagne-200 border border-champagne-200">
                  <Download className="w-3.5 h-3.5" />
                  Export Texture Pack
                </button>
                <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-champagne-100 text-burgundy-950 hover:bg-champagne-200 border border-champagne-200">
                  <Upload className="w-3.5 h-3.5" />
                  Import Texture Pack
                </button>
                <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-champagne-100 text-burgundy-950 hover:bg-champagne-200 border border-champagne-200">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset to Defaults
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Custom Preset Modal */}
      {showCustomPreset && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-antique-gold-200 max-w-md w-full p-6 space-y-4">
            <h3 className="font-heading text-xl font-semibold text-burgundy-950">Create Custom Material</h3>
            <div className="space-y-3">
              <input type="text" placeholder="Material Name" defaultValue="Custom Material" className="input-field py-2 text-sm" ref={(el) => el?.focus()} />
              <select defaultValue="paper" className="input-field py-2 text-sm">
                {MATERIAL_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                ))}
              </select>
              <select defaultValue="paper" className="input-field py-2 text-sm">
                <option value="paper">Paper Grain</option>
                <option value="linen">Linen Weave</option>
                <option value="canvas">Canvas Texture</option>
                <option value="marble">Marble Veins</option>
                <option value="watercolor">Watercolor Wash</option>
                <option value="gold-foil">Gold Foil Cracks</option>
                <option value="embossed">Embossed Pattern</option>
                <option value="velvet">Velvet Pile</option>
                <option value="silk">Silk Threads</option>
              </select>
              <input type="color" defaultValue="#000000" className="w-full h-10 rounded-lg border cursor-pointer appearance-none" />
            </div>
            <div className="flex gap-2 pt-2">
              <button onClick={() => setShowCustomPreset(false)} className="flex-1 btn-secondary py-2 text-sm">Cancel</button>
              <button onClick={() => { handleAddCustomPreset(); setShowCustomPreset(false); }} className="flex-1 btn-primary py-2 text-sm">Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TexturePreview({ preset }: { preset: TexturePreset }) {
  const { pattern, color, intensity, scale, rotation, opacity, blendMode } = preset;
  
  // Generate a simple procedural preview based on pattern type
  const getPatternStyle = () => {
    switch (pattern) {
      case 'noise':
        return `background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");`;
      case 'paper':
        return `background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='paper'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.05' numOctaves='3'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23paper)' opacity='0.15'/%3E%3C/svg%3E");`;
      case 'linen':
        return `background-image: repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px), repeating-linear-gradient(-45deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px);`;
      case 'canvas':
        return `background-image: repeating-linear-gradient(0deg, rgba(0,0,0,0.02), rgba(0,0,0,0.02) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.02), rgba(0,0,0,0.02) 1px, transparent 1px, transparent 3px);`;
      case 'marble':
        return `background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='marble'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.02' numOctaves='5'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23marble)' opacity='0.2'/%3E%3C/svg%3E");`;
      case 'watercolor':
        return `background-image: radial-gradient(ellipse at 30% 30%, rgba(0,0,0,0.1) 0%, transparent 50%), radial-gradient(ellipse at 70% 70%, rgba(0,0,0,0.08) 0%, transparent 50%), radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.05) 0%, transparent 70%);`;
      case 'gold-foil':
        return `background-image: linear-gradient(135deg, rgba(212,175,55,0.1) 0%, transparent 50%), radial-gradient(ellipse at 20% 20%, rgba(212,175,55,0.15) 0%, transparent 40%), radial-gradient(ellipse at 80% 80%, rgba(212,175,55,0.1) 0%, transparent 30%);`;
      case 'embossed':
        return `background-image: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 50%), linear-gradient(315deg, rgba(0,0,0,0.05) 0%, transparent 50%);`;
      case 'velvet':
        return `background-image: radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.08) 0%, transparent 70%); background-color: rgba(0,0,0,0.02);`;
      case 'silk':
        return `background-image: linear-gradient(90deg, rgba(255,255,255,0.05) 0%, transparent 20%, rgba(255,255,255,0.05) 40%, transparent 60%, rgba(255,255,255,0.05) 80%, transparent 100%); background-size: 200% 100%;`;
      default:
        return `background-color: ${color}; opacity: ${opacity * intensity};`;
    }
  };

  return (
    <div
      className="absolute inset-0"
      style={{
        transform: `scale(${scale}) rotate(${rotation}deg)`,
        opacity: opacity * intensity,
        mixBlendMode: blendMode,
        backgroundColor: color === '#000000' ? 'transparent' : color,
      }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: getPatternStyle().replace(/^background:\s*/i, ''),
          backgroundSize: `${100 / scale}% ${100 / scale}%`,
        }}
      />
    </div>
  );
}