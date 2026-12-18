import { useState } from 'react';
import {
  Plus,
  Type,
  Image as ImageIcon,
  Sparkles,
  CalendarHeart,
  Minus,
  Search,
  Upload,
} from 'lucide-react';
import type {
  CanvasOverlayElement,
  WebsiteSectionId,
  WebsiteSectionMeta,
  WebsiteThemeConfig,
} from '@/types';
import { WEDDING_ASSET_CATEGORIES, WEDDING_SVG_ASSETS } from './weddingAssets';

type ElementCategory = 'all' | 'text' | 'media' | 'wedding' | 'decor';

interface ElementPreset {
  category: Exclude<ElementCategory, 'all'>;
  title: string;
  subtitle: string;
  body: string;
  componentKind: NonNullable<WebsiteSectionMeta['componentKind']>;
  badgeText?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  background?: string;
  textColor?: string;
  borderStyle?: WebsiteSectionMeta['borderStyle'];
}

interface StudioElementsDrawerProps {
  theme: WebsiteThemeConfig;
  mapUrl?: string;
  selectedSection: WebsiteSectionId | null;
  onInsertComponent: (section: WebsiteSectionMeta) => void;
  onInsertCanvasElement: (el: CanvasOverlayElement) => void;
  optimizeImage: (file: File, maxDim?: number) => Promise<string>;
}

export function StudioElementsDrawer({
  theme,
  mapUrl,
  selectedSection,
  onInsertComponent,
  onInsertCanvasElement,
  optimizeImage,
}: StudioElementsDrawerProps) {
  const [mode, setMode] = useState<'assets' | 'blocks'>('assets');
  const [category, setCategory] = useState<ElementCategory>('all');
  const [assetCategory, setAssetCategory] = useState<string>('all');
  const [search, setSearch] = useState('');
  const isUdaipur = theme.templateId === 'udaipur-blue-city';
  const defaultPhoto = isUdaipur
    ? '/assets/templates/udaipur-mandap-bg.jpg'
    : 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80';
  const targetSection = selectedSection || 'hero';

  const presets: ElementPreset[] = [
    {
      category: 'text',
      title: 'Blessing Quote Card',
      subtitle: 'With Infinite Love',
      badgeText: 'QUOTE',
      body: '“Two souls with but a single thought, two hearts that beat as one.”',
      componentKind: 'quote',
      borderStyle: 'gold-double',
    },
    {
      category: 'text',
      title: 'Editorial Story Block',
      subtitle: 'Our Royal Chapter',
      body: 'Your presence at our wedding celebrations in the City of Lakes is the greatest blessing we could ask for.',
      componentKind: 'card',
      borderStyle: 'subtle',
    },
    {
      category: 'text',
      title: 'Highlight Announcement',
      subtitle: 'Save The Evening',
      badgeText: 'HIGHLIGHT',
      body: 'Join us under the starlit courtyard for music, laughter, and timeless memories.',
      componentKind: 'highlight',
      background: isUdaipur
        ? 'linear-gradient(135deg, #0f1c30 0%, #1e3a6e 100%)'
        : 'linear-gradient(135deg, #4f0e1c 0%, #7a1b30 100%)',
      textColor: '#faf6ef',
    },
    {
      category: 'media',
      title: 'Photo Story Card',
      subtitle: 'Our Journey Together',
      body: 'From our very first meeting to forever, every step has led us to this celebration.',
      componentKind: 'card',
      imageUrl: defaultPhoto,
      borderStyle: 'gold-double',
    },
    {
      category: 'media',
      title: 'Courtyard Memory Frame',
      subtitle: 'Captured Moments',
      badgeText: 'GALLERY',
      body: 'A glimpse of the palace courtyard where we will exchange our vows.',
      componentKind: 'card',
      imageUrl: isUdaipur
        ? '/assets/templates/udaipur-courtyard-bg.jpg'
        : 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=900&q=80',
      borderStyle: 'gold-double',
    },
    {
      category: 'wedding',
      title: 'Love Timeline Milestone',
      subtitle: 'How We Met · 2022',
      badgeText: 'MILESTONE',
      body: 'A chance coffee in Jaipur turned into endless conversations and a lifelong promise.',
      componentKind: 'timeline',
      borderStyle: 'subtle',
    },
    {
      category: 'wedding',
      title: 'Dress Code & Attire',
      subtitle: 'Royal Festive Elegance',
      badgeText: 'ATTIRE',
      body: 'Haldi: Marigold & Ivory · Sangeet: Indo-Western Glam · Wedding: Traditional Royal Attire',
      componentKind: 'card',
      borderStyle: 'gold-double',
    },
    {
      category: 'wedding',
      title: 'Travel & Hospitality',
      subtitle: 'Arrivals & Stay',
      badgeText: 'CONCIERGE',
      body: 'Airport transfers and palace check-in details will be shared with confirmed guests.',
      componentKind: 'card',
      ctaLabel: 'View Venue Map',
      ctaUrl: mapUrl || 'https://maps.google.com',
      borderStyle: 'subtle',
    },
    {
      category: 'decor',
      title: 'Royal Gold Crest Divider',
      subtitle: 'ॐ श्री गणेशाय नमः',
      body: 'Blessed beginnings & eternal togetherness',
      componentKind: 'divider',
      borderStyle: 'gold-double',
    },
  ];

  const tabs: { id: ElementCategory; label: string; icon: typeof Sparkles }[] = [
    { id: 'all', label: 'All', icon: Sparkles },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'media', label: 'Media', icon: ImageIcon },
    { id: 'wedding', label: 'Wedding', icon: CalendarHeart },
    { id: 'decor', label: 'Decor', icon: Minus },
  ];

  const filteredBlocks = category === 'all' ? presets : presets.filter((p) => p.category === category);
  const filteredAssets = WEDDING_SVG_ASSETS.filter((a) => {
    const catOk = assetCategory === 'all' || a.category === assetCategory;
    const q = search.trim().toLowerCase();
    const qOk = !q || a.label.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    return catOk && qOk;
  });

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-champagne-100">
        <button
          type="button"
          onClick={() => setMode('assets')}
          className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
            mode === 'assets' ? 'bg-white text-burgundy-950 shadow-sm' : 'text-dark-brown-700'
          }`}
        >
          Wedding Assets &amp; Text
        </button>
        <button
          type="button"
          onClick={() => setMode('blocks')}
          className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
            mode === 'blocks' ? 'bg-white text-burgundy-950 shadow-sm' : 'text-dark-brown-700'
          }`}
        >
          Page Blocks
        </button>
      </div>

      {mode === 'assets' ? (
        <div className="space-y-3">
          {/* Quick Add Text / Upload Sticker */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                onInsertCanvasElement({
                  id: `el-text-${Date.now()}`,
                  sectionId: targetSection,
                  kind: 'text',
                  label: 'Custom Heading',
                  content: 'With Blessings & Love',
                  x: 0,
                  y: 0,
                })
              }
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-champagne-300 bg-white hover:border-burgundy-950 text-xs font-semibold text-burgundy-950"
            >
              <Type className="w-3.5 h-3.5" />
              Add Text Box
            </button>
            <label className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-champagne-300 bg-white hover:border-burgundy-950 text-xs font-semibold text-burgundy-950 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Upload Photo
              <input
                type="file"
                accept="image/*,.svg"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const dataUrl = await optimizeImage(file, 900);
                  onInsertCanvasElement({
                    id: `el-img-${Date.now()}`,
                    sectionId: targetSection,
                    kind: 'image',
                    label: file.name.replace(/\.[^.]+$/, ''),
                    content: dataUrl,
                    x: 0,
                    y: 0,
                    width: 180,
                  });
                }}
              />
            </label>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-champagne-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className="input-field pl-8 py-1.5 text-xs"
              placeholder="Search Ganesh, mandala, wax seal, arch..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap gap-1">
            {WEDDING_ASSET_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setAssetCategory(c.id)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors ${
                  assetCategory === c.id
                    ? 'bg-burgundy-950 text-white'
                    : 'bg-champagne-100 text-dark-brown-700 hover:bg-champagne-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Asset Grid */}
          <div className="grid grid-cols-3 gap-2">
            {filteredAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData(
                    'application/x-rv-asset',
                    JSON.stringify({ id: asset.id, label: asset.label, svg: asset.svg })
                  );
                }}
                onClick={() =>
                  onInsertCanvasElement({
                    id: `el-svg-${asset.id}-${Date.now()}`,
                    sectionId: targetSection,
                    kind: 'svg',
                    label: asset.label,
                    content: asset.svg,
                    x: 0,
                    y: 0,
                    width: 96,
                    height: 96,
                  })
                }
                title={`Add ${asset.label} to ${targetSection}`}
                className="p-2 rounded-xl border border-champagne-200 bg-white hover:border-burgundy-950 hover:bg-burgundy-50/30 flex flex-col items-center gap-1 transition-all"
              >
                <div
                  className="w-11 h-11 flex items-center justify-center text-antique-gold-950"
                  dangerouslySetInnerHTML={{ __html: asset.svg }}
                />
                <span className="text-[10px] text-dark-brown-800 truncate w-full text-center">
                  {asset.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = category === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCategory(t.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-burgundy-950 text-white'
                      : 'bg-champagne-100 text-dark-brown-700 hover:bg-champagne-200'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {filteredBlocks.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => {
                  const newId = `custom-${Date.now()}`;
                  onInsertComponent({
                    id: newId,
                    label: preset.title,
                    enabled: true,
                    subtitle: preset.subtitle,
                    body: preset.body,
                    componentKind: preset.componentKind,
                    badgeText: preset.badgeText,
                    imageUrl: preset.imageUrl,
                    ctaLabel: preset.ctaLabel,
                    ctaUrl: preset.ctaUrl,
                    background: preset.background,
                    textColor: preset.textColor,
                    borderStyle: preset.borderStyle,
                  });
                }}
                className="p-3 rounded-xl border border-champagne-200 bg-white hover:border-burgundy-950 hover:bg-burgundy-50/40 text-left transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-semibold text-burgundy-950 truncate">{preset.title}</span>
                    {preset.badgeText && (
                      <span className="px-1.5 py-0.5 rounded bg-antique-gold-100 text-[9px] font-bold tracking-wider text-antique-gold-950">
                        {preset.badgeText}
                      </span>
                    )}
                  </div>
                  <Plus className="w-3.5 h-3.5 text-antique-gold-950 shrink-0 group-hover:scale-110 transition-transform" />
                </div>
                <p className="text-[11px] text-champagne-600 mt-0.5 truncate">{preset.subtitle}</p>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
