import { useState } from 'react';
import { Plus, Type, Image as ImageIcon, Sparkles, CalendarHeart, Minus } from 'lucide-react';
import type { WebsiteSectionMeta, WebsiteThemeConfig } from '@/types';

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
  onInsertComponent: (section: WebsiteSectionMeta) => void;
}

export function StudioElementsDrawer({
  theme,
  mapUrl,
  onInsertComponent,
}: StudioElementsDrawerProps) {
  const [category, setCategory] = useState<ElementCategory>('all');
  const isUdaipur = theme.templateId === 'udaipur-blue-city';
  const defaultPhoto = isUdaipur
    ? '/assets/templates/udaipur-mandap-bg.jpg'
    : 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80';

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

  const filtered = category === 'all' ? presets : presets.filter((p) => p.category === category);

  return (
    <div className="space-y-3">
      <p className="text-xs text-champagne-600">
        Add Canva-style components to your invitation canvas, then drag, resize, rotate, recolor, or edit any block live.
      </p>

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
        {filtered.map((preset) => (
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
    </div>
  );
}
