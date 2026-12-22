import { useMemo, useState } from 'react';
import {
  Search,
  Heart,
  Eye,
  Check,
  Sparkles,
  ChevronDown,
  ChevronUp,
  FileInput,
  FileCode,
  Copy,
  Trash2,
  Edit3,
  Monitor,
  Smartphone,
  ArrowLeft,
  BookmarkPlus,
  X,
} from 'lucide-react';
import {
  TEMPLATE_REGISTRY,
  getTemplateCollections,
  getTemplateTags,
  type TemplateDefinition,
} from '@/website/templates/registry';
import { THEME_PRESETS } from '@/website/defaults';
import { getReadableTextColor } from '@/lib/utils';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import { buildInitialWebsiteState } from '@/website/defaults';
import type { Project, WebsiteContentConfig, WebsiteThemeConfig } from '@/types';

interface CustomSavedTemplate {
  id: string;
  name: string;
  createdAt: string;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
}

interface TemplateManagerDrawerProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  onApplyTemplate: (templateId: string) => void;
  onApplyJsonTemplate: (theme: WebsiteThemeConfig, content: WebsiteContentConfig, label: string) => void;
  onNotify: (title: string, message: string) => void;
}

const FILTER_CATEGORIES = [
  'All Templates',
  'Storybook Invitations',
  'Royal Indian',
  'Rajasthani',
  'Floral',
  'Traditional',
  'Minimal',
  'Modern',
  'Cinematic',
  'Luxury',
  'Favorites',
  'Recent',
] as const;

const COLLECTIONS = [
  'All Collections',
  'Storybook Wedding Collection',
  'Royal Rajasthan Collection',
  'Floral Romance Collection',
  'Minimal Luxury Collection',
  'Modern Indian Collection',
] as const;

// Human-readable names for the template palette colors (falls back to the hex code).
const HEX_COLOR_LABELS: Record<string, string> = {
  '#173f73': 'Royal Blue',
  '#1b365d': 'Palace Navy',
  '#291711': 'Espresso Brown',
  '#2d4f3e': 'Forest Green',
  '#520d20': 'Royal Burgundy',
  '#5a0f1e': 'Maharaja Wine',
  '#641c2d': 'Rajasthani Rose',
  '#7e3b4e': 'Pastel Mauve',
  '#8a1c1c': 'Sindoor Red',
  '#8b1a1a': 'Traditional Red',
  '#b84a39': 'Terracotta',
  '#a68a56': 'Antique Bronze',
  '#c6a15b': 'Soft Gold',
  '#c8a45d': 'Antique Gold',
  '#c99b52': 'Warm Gold',
  '#d4af37': 'Royal Gold',
  '#d99b26': 'Marigold Gold',
};

function readStorageArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : fallback;
  } catch {
    return fallback;
  }
}

export function TemplateManagerDrawer({
  project,
  theme,
  content,
  onApplyTemplate,
  onApplyJsonTemplate,
  onNotify,
}: TemplateManagerDrawerProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All Templates');
  const [collection, setCollection] = useState<string>('All Collections');
  const [layoutFilter, setLayoutFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'recent' | 'alpha'>('featured');
  const [colorFilter, setColorFilter] = useState<string>('');
  const [favorites, setFavorites] = useState<string[]>(() => readStorageArray('rv_fav_templates_gallery', []));
  const [recentIds, setRecentIds] = useState<string[]>(() => readStorageArray('rv_recent_templates_gallery', []));
  const [customTemplates, setCustomTemplates] = useState<CustomSavedTemplate[]>(() =>
    readStorageArray('rv_custom_templates', [])
  );
  const [previewTpl, setPreviewTpl] = useState<TemplateDefinition | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [showAdvancedJson, setShowAdvancedJson] = useState(false);
  const [jsonError, setJsonError] = useState<string | null>(null);

  const allTemplates = useMemo(() => Object.values(TEMPLATE_REGISTRY), []);

  // Sample project for template previews
  const sampleProject: Project = {
    id: 'template-preview',
    title: 'Ananya & Aarav Wedding',
    template_id: 'royal-burgundy',
    language: 'bilingual',
    bride_name: 'Ananya',
    groom_name: 'Aarav',
    wedding_date: '2027-02-14',
    wedding_time: '18:30',
    venue_name: 'Taj Lake Palace, Udaipur',
    venue_address: 'Lake Pichola, Udaipur, Rajasthan 313001',
    invitation_message: 'Together with our families, we joyfully invite you to bless our union.',
    project_type: 'website',
    status: 'ready',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  // Preview state for each template (using template's default content)
  const previewStates = useMemo(() => {
    const states: Record<string, { project: Project; theme: WebsiteThemeConfig; content: WebsiteContentConfig }> = {};
    allTemplates.forEach((tpl) => {
      const preset = THEME_PRESETS[tpl.id] || tpl.theme;
      const initial = buildInitialWebsiteState({ ...sampleProject, template_id: tpl.id }, []);
      states[tpl.id] = {
        project: { ...sampleProject, template_id: tpl.id },
        theme: preset,
        content: initial.content,
      };
    });
    return states;
  }, [allTemplates]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('rv_fav_templates', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const recordRecent = (id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
      try {
        localStorage.setItem('rv_recent_templates', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSafeApply = (tpl: TemplateDefinition) => {
    if (
      theme.templateId !== tpl.id &&
      !window.confirm(
        `Apply "${tpl.name}" template? Your couple names, photos, date, venue, events, gallery, and music will be preserved.`
      )
    ) {
      return;
    }
    recordRecent(tpl.id);
    onApplyTemplate(tpl.id);
    setPreviewTpl(null);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allTemplates.filter((t) => {
      const tags = getTemplateTags(t);
      const cols = getTemplateCollections(t);
      const matchSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        tags.some((tag) => tag.toLowerCase().includes(q));
      const matchCat =
        category === 'All Templates' ||
        (category === 'Favorites' && favorites.includes(t.id)) ||
        (category === 'Recent' && recentIds.includes(t.id)) ||
        tags.includes(category);
      const matchCol = collection === 'All Collections' || cols.includes(collection);
      const matchLayout = layoutFilter === 'all' || t.layoutVariant === layoutFilter;
      const matchColor = !colorFilter || t.theme.primaryColor === colorFilter || t.theme.secondaryColor === colorFilter;
      return matchSearch && matchCat && matchCol && matchLayout && matchColor;
    });

    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === 'recent') {
      return [...list].sort((a, b) => {
        const ia = recentIds.indexOf(a.id);
        const ib = recentIds.indexOf(b.id);
        return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
      });
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [allTemplates, search, category, collection, layoutFilter, sortBy, colorFilter, favorites, recentIds]);

  const uniqueColors = useMemo(() => {
    const byHex = new Map<string, string>();
    allTemplates.forEach((t) => {
      [t.theme.primaryColor, t.theme.secondaryColor].forEach((hex) => {
        if (hex && !byHex.has(hex)) {
          byHex.set(hex, HEX_COLOR_LABELS[hex.toLowerCase()] || hex);
        }
      });
    });
    return Array.from(byHex.entries()).map(([hex, label]) => ({ hex, label }));
  }, [allTemplates]);

  const saveCustomTemplates = (next: CustomSavedTemplate[]) => {
    setCustomTemplates(next);
    try {
      localStorage.setItem('rv_custom_templates', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-3">
      {/* Search & Sort */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-champagne-600 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          className="input-field pl-8 py-1.5 text-xs"
          placeholder="Search templates, Rajasthani, floral..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <select
          className="input-field py-1.5 text-[11px]"
          value={collection}
          onChange={(e) => setCollection(e.target.value)}
          aria-label="Filter by collection"
        >
          {COLLECTIONS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="input-field py-1.5 text-[11px]"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'featured' | 'recent' | 'alpha')}
          aria-label="Sort templates"
        >
          <option value="featured">Sort: Featured</option>
          <option value="recent">Sort: Recently Used</option>
          <option value="alpha">Sort: A – Z</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <select
          className="input-field py-1.5 text-[11px]"
          value={layoutFilter}
          onChange={(e) => setLayoutFilter(e.target.value)}
          aria-label="Filter by layout"
        >
          <option value="all">All Layouts</option>
          <option value="udaipur-blue-city">Udaipur Blue City</option>
          <option value="classic-arch">Classic Arch</option>
          <option value="royal-framed">Royal Framed</option>
          <option value="editorial-split">Editorial Split</option>
          <option value="modern-minimal">Modern Minimal</option>
        </select>
        <select
          className="input-field py-1.5 text-[11px]"
          value={colorFilter}
          onChange={(e) => setColorFilter(e.target.value)}
          aria-label="Filter by primary color"
        >
          <option value="">Any Color</option>
          {uniqueColors.map((c) => (
            <option
              key={c.hex}
              value={c.hex}
              style={{ backgroundColor: c.hex, color: getReadableTextColor(c.hex) }}
            >
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-1">
        {FILTER_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition-colors ${
              category === cat
                ? 'bg-burgundy-950 text-white'
                : 'bg-champagne-100 text-dark-brown-700 hover:bg-champagne-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Visual Template Gallery */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="p-5 text-center rounded-xl border border-dashed border-champagne-300 text-xs text-champagne-600">
            No templates match your filters.
          </div>
        ) : (
          filtered.map((tpl) => {
            const isActive = theme.templateId === tpl.id;
            const isFav = favorites.includes(tpl.id);
            const hasCourtyard = tpl.id === 'udaipur-blue-city';
            return (
              <div
                key={tpl.id}
                className={`rounded-2xl border-2 overflow-hidden transition-all bg-white ${
                  isActive
                    ? 'border-burgundy-950 shadow-md'
                    : 'border-champagne-200 hover:border-antique-gold-400'
                }`}
              >
                {/* Visual Cover Thumbnail */}
                <div
                  className="relative h-28 p-3 flex flex-col justify-between overflow-hidden"
                  style={{
                    backgroundColor: tpl.theme.backgroundColor,
                    color: tpl.theme.textColor || tpl.theme.primaryColor,
                  }}
                >
                  {hasCourtyard && (
                    <img
                      src="/assets/templates/udaipur-courtyard-bg.jpg"
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
                    />
                  )}
                  <div className="relative z-10 flex items-center justify-between">
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: tpl.theme.primaryColor,
                        color: '#faf6ef',
                      }}
                    >
                      {tpl.category}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(tpl.id)}
                      title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                      className="p-1 rounded-full bg-white/85 hover:bg-white shadow-sm"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-600 text-rose-600' : 'text-dark-brown-600'}`}
                      />
                    </button>
                  </div>

                  {/* Ornamental Mini Arch & Palette Swatches */}
                  <div className="relative z-10 flex items-end justify-between gap-2">
                    <div
                      className="px-2.5 py-1 rounded-t-xl border backdrop-blur-sm bg-white/80"
                      style={{ borderColor: tpl.theme.secondaryColor }}
                    >
                      <p
                        className="text-xs font-semibold italic leading-tight"
                        style={{
                          fontFamily: `'${tpl.theme.headingFont}', Georgia, serif`,
                          color: tpl.theme.primaryColor,
                        }}
                      >
                        {tpl.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-white/85 px-1.5 py-1 rounded-full">
                      {[tpl.theme.primaryColor, tpl.theme.secondaryColor, tpl.theme.backgroundColor].map((c, idx) => (
                        <span
                          key={idx}
                          className="w-3 h-3 rounded-full border border-black/15"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Details & Actions */}
                <div className="p-3 space-y-2">
                  <p className="text-[11px] text-dark-brown-600 line-clamp-2">{tpl.description}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewDevice('desktop');
                        setPreviewTpl(tpl);
                      }}
                      className="btn-secondary py-1.5 text-[11px] justify-center"
                    >
                      <Eye className="w-3 h-3" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSafeApply(tpl)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition-colors ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-burgundy-950 text-white hover:bg-burgundy-900'
                      }`}
                    >
                      {isActive ? <Check className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                      {isActive ? 'Active' : 'Apply'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Custom Saved Templates & Advanced JSON Tools */}
      <div className="pt-2 border-t border-champagne-200">
        <button
          type="button"
          onClick={() => setShowAdvancedJson((v) => !v)}
          className="w-full flex items-center justify-between py-1.5 text-xs font-semibold text-burgundy-950"
        >
          <span>Advanced Template Tools</span>
          {showAdvancedJson ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showAdvancedJson && (
          <div className="mt-2 space-y-3">
            <button
              type="button"
              onClick={() => {
                const name = window.prompt('Save current design as custom template:', `${project.title} Template`);
                if (!name || !name.trim()) return;
                const item: CustomSavedTemplate = {
                  id: `custom-tpl-${Date.now()}`,
                  name: name.trim(),
                  createdAt: new Date().toISOString(),
                  theme,
                  content,
                };
                saveCustomTemplates([item, ...customTemplates]);
                onNotify('Custom Template Saved', `"${item.name}" added to your library.`);
              }}
              className="btn-secondary w-full py-1.5 text-xs justify-center"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save Current as Custom Template
            </button>

            {customTemplates.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-burgundy-900">
                  Saved Custom Templates
                </p>
                {customTemplates.map((ct) => (
                  <div
                    key={ct.id}
                    className="p-2 rounded-xl border border-champagne-200 bg-champagne-50/50 flex items-center justify-between gap-1.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Apply custom template "${ct.name}"?`)) {
                          onApplyJsonTemplate(ct.theme, ct.content, ct.name);
                        }
                      }}
                      className="text-xs font-semibold text-burgundy-950 hover:underline truncate text-left flex-1"
                    >
                      {ct.name}
                    </button>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        title="Rename"
                        onClick={() => {
                          const next = window.prompt('Rename custom template:', ct.name);
                          if (next && next.trim()) {
                            saveCustomTemplates(
                              customTemplates.map((x) => (x.id === ct.id ? { ...x, name: next.trim() } : x))
                            );
                          }
                        }}
                        className="p-1 rounded hover:bg-champagne-200"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={() =>
                          saveCustomTemplates([
                            { ...ct, id: `custom-tpl-${Date.now()}`, name: `${ct.name} (Copy)` },
                            ...customTemplates,
                          ])
                        }
                        className="p-1 rounded hover:bg-champagne-200"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => {
                          if (window.confirm(`Delete custom template "${ct.name}"?`)) {
                            saveCustomTemplates(customTemplates.filter((x) => x.id !== ct.id));
                          }
                        }}
                        className="p-1 rounded hover:bg-rose-100 text-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="btn-secondary py-1.5 text-[11px] justify-center cursor-pointer">
                <FileInput className="w-3.5 h-3.5" />
                Import JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setJsonError(null);
                    try {
                      const parsed = JSON.parse(await file.text()) as {
                        theme?: WebsiteThemeConfig;
                        content?: WebsiteContentConfig;
                      };
                      if (!parsed || typeof parsed !== 'object' || !parsed.theme || !parsed.content || !Array.isArray(parsed.content.sections)) {
                        setJsonError('Invalid template JSON: missing theme or content.sections array.');
                        return;
                      }
                      onApplyJsonTemplate(
                        { ...THEME_PRESETS['royal-burgundy'], ...parsed.theme },
                        parsed.content,
                        file.name
                      );
                    } catch {
                      setJsonError('Could not parse JSON file. Please check syntax.');
                    }
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ theme, content }, null, 2)], {
                    type: 'application/json',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `template-${theme.templateId}-${Date.now()}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  onNotify('Template Exported', 'Current design exported as JSON.');
                }}
                className="btn-secondary py-1.5 text-[11px] justify-center"
              >
                <FileCode className="w-3.5 h-3.5" />
                Export JSON
              </button>
            </div>
            {jsonError && <p className="text-[11px] text-rose-600 font-medium">{jsonError}</p>}
          </div>
        )}
      </div>

      {/* Dedicated Template Preview Modal */}
      {previewTpl && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewTpl.name}`}
        >
          <div className="bg-white rounded-3xl border border-antique-gold-200 max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-champagne-200 bg-ivory-50">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  className="btn-ghost px-2.5 py-1 text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Gallery
                </button>
                <div>
                  <h3 className="font-heading text-lg font-semibold text-burgundy-950">{previewTpl.name}</h3>
                  <p className="text-[11px] text-champagne-700">
                    {previewTpl.theme.headingFont} + {previewTpl.theme.bodyFont} · {previewTpl.category}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-champagne-100 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`p-1.5 rounded ${previewDevice === 'desktop' ? 'bg-white shadow-sm text-burgundy-950' : 'text-champagne-700'}`}
                    title="Desktop preview"
                  >
                    <Monitor className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`p-1.5 rounded ${previewDevice === 'mobile' ? 'bg-white shadow-sm text-burgundy-950' : 'text-champagne-700'}`}
                    title="Mobile preview"
                  >
                    <Smartphone className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleSafeApply(previewTpl)}
                  className="btn-primary py-1.5 px-4 text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Use This Template
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTpl(null)}
                  className="p-1.5 rounded-lg hover:bg-champagne-100"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto overflow-x-hidden bg-champagne-100/70 p-4 flex justify-center">
              <div
                className={`shrink-0 transition-all duration-300 mx-auto min-w-0 overflow-hidden relative ${
                  previewDevice === 'mobile'
                    ? 'w-[390px] max-w-full rounded-[2rem] border-4 border-dark-brown-900 shadow-2xl overflow-hidden bg-white'
                    : 'w-full max-w-4xl'
                }`}
              >
                <RoyalBurgundyWebsite
                  project={previewStates[previewTpl.id]?.project || project}
                  theme={previewTpl.theme}
                  content={previewStates[previewTpl.id]?.content || content}
                  isMobilePreview={previewDevice === 'mobile'}
                  isPreview={true}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
