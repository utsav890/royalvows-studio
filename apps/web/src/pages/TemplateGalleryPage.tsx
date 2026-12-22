import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import {
  Crown,
  Eye,
  Search,
  Sparkles,
  Monitor,
  Smartphone,
  X,
  Globe,
  Clapperboard,
  Loader2,
  Heart,
  Filter,
  LayoutGrid,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import { buildInitialWebsiteState, THEME_PRESETS } from '@/website/defaults';
import { TEMPLATE_REGISTRY, getTemplateTags, getTemplateCollections, type TemplateDefinition } from '@/website/templates/registry';
import { useToast } from '@/components/Toast';
import type { Template, Project } from '@/types';

const SAMPLE_PROJECT: Project = {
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

const CATEGORIES = [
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

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'recent', label: 'Recently Used' },
  { value: 'alpha', label: 'A – Z' },
] as const;

const LAYOUTS = [
  { value: 'all', label: 'All Layouts' },
  { value: 'udaipur-blue-city', label: 'Udaipur Blue City' },
  { value: 'classic-arch', label: 'Classic Arch' },
  { value: 'royal-framed', label: 'Royal Framed' },
  { value: 'editorial-split', label: 'Editorial Split' },
  { value: 'modern-minimal', label: 'Modern Minimal' },
] as const;

function readStorageArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorageArray<T>(key: string, value: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function TemplateGalleryPage() {
  const navigate = useNavigate();
  const { error: toastError } = useToast();
  const { data: templates, isLoading, error } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.getTemplates(),
  });

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All Templates');
  const [collection, setCollection] = useState<string>('All Collections');
  const [layoutFilter, setLayoutFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'recent' | 'alpha'>('featured');
  const [colorFilter, setColorFilter] = useState<string>('');
  const [favorites, setFavorites] = useState<string[]>(() => readStorageArray('rv_fav_templates_gallery', []));
  const [recentIds, setRecentIds] = useState<string[]>(() => readStorageArray('rv_recent_templates_gallery', []));
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [openingInStudio, setOpeningInStudio] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const openInStudio = async (templateId: string) => {
    setOpeningInStudio(templateId);
    try {
      const tplName = TEMPLATE_REGISTRY[templateId]?.name || templateId.replace(/-/g, ' ');
      const shortId = String(Date.now()).slice(-4);
      const project = await api.createProject({
        title: `${tplName} · #${shortId}`,
        template_id: templateId,
        language: 'bilingual',
        project_type: 'website',
      });
      recordRecent(templateId);
      navigate(`/projects/${project.id}/studio`);
    } catch (err) {
      console.error('Failed to create project:', err);
      toastError('Failed to open in Studio', 'Please try again');
    } finally {
      setOpeningInStudio(null);
    }
  };

  const recordRecent = (id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((x) => x !== id)].slice(0, 8);
      writeStorageArray('rv_recent_templates_gallery', next);
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeStorageArray('rv_fav_templates_gallery', next);
      return next;
    });
  };

  const getTemplateCategory = (t: Template & { category?: string; featured?: boolean }) => {
    if (TEMPLATE_REGISTRY[t.id]?.category) return TEMPLATE_REGISTRY[t.id].category;
    if (t.category) return t.category;
    if (['kanjeevaram-temple', 'kerala-kasavu', 'punjabi-phulkari', 'rajasthani-pichwai', 'bengali-alpona', 'udaipur-blue-city'].includes(t.id)) {
      return 'Regional';
    }
    return 'Royal';
  };

  const mergedTemplates = useMemo(() => {
    const apiList = templates || [];
    const byId = new Map<string, Template & { category?: string; featured?: boolean }>();
    apiList.forEach((t) => byId.set(t.id, t));
    Object.values(TEMPLATE_REGISTRY).forEach((reg) => {
      if (!byId.has(reg.id)) {
        byId.set(reg.id, {
          id: reg.id,
          name: reg.name,
          description: reg.description,
          preview_image:
            reg.id === 'udaipur-shadi-ka-ghar'
              ? '/assets/templates/udaipur-courtyard-bg.jpg'
              : `/assets/templates/${reg.id}-preview.jpg`,
          supported_languages: ['hindi', 'english', 'bilingual'],
          supported_scene_types: ['opening', 'ganesh', 'couple', 'photos', 'events', 'details', 'closing'],
          color_config: {
            primary: reg.theme.primaryColor,
            secondary: reg.theme.secondaryColor,
            background: reg.theme.backgroundColor,
            accent: reg.theme.accentColor,
          },
          duration_config: {},
          required_fields: ['bride_name', 'groom_name', 'wedding_date', 'venue_name'],
          optional_fields: ['invitation_message', 'events', 'gallery'],
          is_available: true,
          category: reg.category,
          featured: reg.featured,
        });
      }
    });
    return Array.from(byId.values());
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = mergedTemplates.filter((t) => {
      const cat = getTemplateCategory(t);
      const tags = getTemplateTags(TEMPLATE_REGISTRY[t.id] || { id: t.id, category: cat, featured: t.featured } as TemplateDefinition);
      const cols = getTemplateCollections(TEMPLATE_REGISTRY[t.id] || { id: t.id, category: cat, featured: t.featured } as TemplateDefinition);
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
      const matchLayout = layoutFilter === 'all' || (TEMPLATE_REGISTRY[t.id]?.layoutVariant === layoutFilter);
      const matchColor = !colorFilter || (TEMPLATE_REGISTRY[t.id]?.theme.primaryColor === colorFilter || TEMPLATE_REGISTRY[t.id]?.theme.secondaryColor === colorFilter);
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
  }, [mergedTemplates, search, category, collection, layoutFilter, sortBy, colorFilter, favorites, recentIds]);

  const featuredTemplates = useMemo(
    () => mergedTemplates.filter((t) => t.featured),
    [mergedTemplates]
  );

  const uniqueColors = useMemo(() => {
    const colors = new Set<string>();
    mergedTemplates.forEach((t) => {
      const reg = TEMPLATE_REGISTRY[t.id];
      if (reg) {
        colors.add(reg.theme.primaryColor);
        colors.add(reg.theme.secondaryColor);
      }
    });
    return Array.from(colors);
  }, [mergedTemplates]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-antique-gold-950 border-t-transparent rounded-full animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <h2 className="font-heading text-xl text-burgundy-950 mb-2">Failed to load templates</h2>
        <p className="text-champagne-600">{error.message}</p>
      </div>
    );
  }

  const previewPreset = previewTemplate ? THEME_PRESETS[previewTemplate.id] : null;
  const previewState = previewTemplate
    ? buildInitialWebsiteState({ ...SAMPLE_PROJECT, template_id: previewTemplate.id }, [])
    : null;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Template Gallery</h1>
          <p className="text-champagne-600 mt-1">
            Inspect complete invitation designs and switch templates anytime without losing your wedding details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-champagne-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              className="input-field pl-9 py-2 text-sm"
              placeholder="Search templates, Rajasthani, floral..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`btn-secondary flex items-center gap-1.5 ${showFilters ? 'bg-burgundy-100 border-burgundy-300' : ''}`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Filters</span>
          </button>
        </div>
      </div>

      {/* Expandable Filters Panel */}
      <div className={`${showFilters ? 'block' : 'hidden'} animate-slide-down`}>
        <div className="card-premium p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-lg font-semibold text-burgundy-950">Filters</h3>
            <button
              type="button"
              onClick={() => {
                setCategory('All Templates');
                setCollection('All Collections');
                setLayoutFilter('all');
                setColorFilter('');
              }}
              className="text-xs text-burgundy-700 hover:underline"
            >
              Clear All
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Category */}
            <div>
              <label className="block text-xs font-medium text-burgundy-900 mb-1">Category</label>
              <select
                className="input-field py-1.5 text-xs"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Collection */}
            <div>
              <label className="block text-xs font-medium text-burgundy-900 mb-1">Collection</label>
              <select
                className="input-field py-1.5 text-xs"
                value={collection}
                onChange={(e) => setCollection(e.target.value)}
              >
                {COLLECTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Layout */}
            <div>
              <label className="block text-xs font-medium text-burgundy-900 mb-1">Layout</label>
              <select
                className="input-field py-1.5 text-xs"
                value={layoutFilter}
                onChange={(e) => setLayoutFilter(e.target.value)}
              >
                {LAYOUTS.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>
            </div>

            {/* Color */}
            <div>
              <label className="block text-xs font-medium text-burgundy-900 mb-1">Primary Color</label>
              <select
                className="input-field py-1.5 text-xs"
                value={colorFilter}
                onChange={(e) => setColorFilter(e.target.value)}
              >
                <option value="">Any Color</option>
                {uniqueColors.map((c) => (
                  <option key={c} value={c} style={{ backgroundColor: c, color: '#fff' }}>
                    {' '}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Sort */}
          <div>
            <label className="block text-xs font-medium text-burgundy-900 mb-1">Sort By</label>
            <select
              className="input-field py-1.5 text-xs max-w-xs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'recent' | 'alpha')}
            >
              {SORT_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills - always visible on mobile */}
      <div className="hidden sm:flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              category === cat
                ? 'bg-burgundy-950 text-ivory-50'
                : 'bg-white border border-champagne-200 text-dark-brown-700 hover:bg-champagne-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Featured Highlight */}
      {category === 'All Templates' && !search.trim() && featuredTemplates.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-xl font-semibold text-burgundy-950 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-antique-gold-950" />
            Featured Templates
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredTemplates.map((template) => (
              <TemplateCard
                key={`feat-${template.id}`}
                template={template}
                onPreview={() => setPreviewTemplate(template)}
                onOpenInStudio={openInStudio}
                isFavorite={favorites.includes(template.id)}
                onToggleFavorite={() => toggleFavorite(template.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* All Filtered Templates */}
      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">
          {category === 'All Templates' ? 'All Templates' : `${category} Templates`} ({filteredTemplates.length})
        </h2>
        {filteredTemplates.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-champagne-300 text-champagne-600">
            <LayoutGrid className="w-10 h-10 mx-auto mb-2 text-champagne-400" />
            <p className="font-medium">No templates match your filters.</p>
            <p className="text-xs mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredTemplates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onPreview={() => setPreviewTemplate(template)}
                onOpenInStudio={openInStudio}
                isFavorite={favorites.includes(template.id)}
                onToggleFavorite={() => toggleFavorite(template.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Dedicated Full-Screen Template Preview Modal */}
      {previewTemplate && previewState && (
        <div className="fixed inset-0 z-50 bg-black/75 flex flex-col" role="dialog" aria-modal="true">
          <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-white border-b border-champagne-200">
            <div>
              <h3 className="font-heading text-xl font-semibold text-burgundy-950">{previewTemplate.name}</h3>
              <p className="text-xs text-champagne-600">{previewTemplate.description}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-champagne-100 rounded-lg p-1">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded ${previewDevice === 'desktop' ? 'bg-white shadow-sm' : ''}`}
                  title="Desktop view"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded ${previewDevice === 'mobile' ? 'bg-white shadow-sm' : ''}`}
                  title="Mobile view"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => openInStudio(previewTemplate.id)}
                  disabled={openingInStudio === previewTemplate.id}
                  className="btn-primary py-2 px-4 text-xs flex items-center gap-1"
                >
                  {openingInStudio === previewTemplate.id ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                      Opening...
                    </>
                  ) : (
                    <>
                      <Globe className="w-3.5 h-3.5" />
                      Open in Studio
                    </>
                  )}
                </button>
                <button
                  onClick={() => navigate(`/projects/new?template=${previewTemplate.id}&type=video`)}
                  className="btn-secondary py-2 px-4 text-xs flex items-center gap-1"
                >
                  <Clapperboard className="w-3.5 h-3.5" />
                  Generate Video
                </button>
              </div>
              <button
                onClick={() => setPreviewTemplate(null)}
                className="p-2 rounded-lg hover:bg-champagne-100"
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-6 flex justify-center bg-champagne-100/60">
            <div
              className={`shrink-0 transition-all duration-300 mx-auto min-w-0 overflow-hidden relative ${
                previewDevice === 'mobile'
                  ? 'w-[390px] max-w-full rounded-[2rem] border-4 border-dark-brown-900 shadow-2xl overflow-hidden bg-white'
                  : 'w-full max-w-4xl'
              }`}
            >
              <RoyalBurgundyWebsite
                project={{ ...SAMPLE_PROJECT, template_id: previewTemplate.id }}
                theme={previewPreset || previewState.theme}
                content={{ ...previewState.content, enableVeilIntro: false }}
                isPreview
                isMobilePreview={previewDevice === 'mobile'}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TemplateCard({
  template,
  onPreview,
  onOpenInStudio,
  isFavorite,
  onToggleFavorite,
}: {
  template: Template;
  onPreview: () => void;
  onOpenInStudio: (templateId: string) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}) {
  const reg = TEMPLATE_REGISTRY[template.id];
  const primary = template.color_config?.primary || reg?.theme.primaryColor || '#0F4C5C';
  const secondary = template.color_config?.secondary || reg?.theme.secondaryColor || '#C5A059';
  const background = template.color_config?.background || reg?.theme.backgroundColor || '#FBF7F0';
  const accent = template.color_config?.accent || reg?.theme.accentColor || '#E6F0F2';

  const [imgFailed, setImgFailed] = useState(false);

  // Use actual template preview image if available, falling back cleanly if missing
  const previewImage =
    template.id === 'udaipur-shadi-ka-ghar' || template.id === 'udaipur-blue-city'
      ? '/assets/templates/udaipur-courtyard-bg.jpg'
      : template.preview_image || (reg ? `/assets/templates/${reg.id}-preview.jpg` : null);

  return (
    <article className="card-premium overflow-hidden group flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden">
        {previewImage && !imgFailed ? (
          <img
            src={previewImage}
            alt={`${template.name} preview`}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-5 text-center"
            style={{ background: `linear-gradient(160deg, ${primary} 0%, ${background} 100%)` }}
          >
            <div
              className="w-full h-full rounded-t-[120px] rounded-b-xl border-2 flex flex-col items-center justify-center p-4"
              style={{ borderColor: secondary, backgroundColor: `${primary}e6` }}
            >
              <Crown className="w-9 h-9 mb-2" style={{ color: secondary }} aria-hidden="true" />
              <p className="font-heading text-xl font-semibold text-ivory-50">{template.name}</p>
              <p className="text-[10px] tracking-[0.2em] uppercase mt-1" style={{ color: secondary }}>
                Ananya &amp; Aarav
              </p>
            </div>
          </div>
        )}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleFavorite(); }}
            title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            className="p-1.5 rounded-full bg-white/90 hover:bg-white shadow-sm transition-colors"
          >
            <Heart
              className={`w-4 h-4 ${isFavorite ? 'fill-rose-600 text-rose-600' : 'text-dark-brown-600'}`}
            />
          </button>
        </div>
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between px-2">
          <span
            className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-white/90 backdrop-blur-sm"
            style={{ color: primary }}
          >
            {reg?.category || 'Template'}
          </span>
          {reg?.featured && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-antique-gold-950 text-ivory-50">
              Featured
            </span>
          )}
        </div>
      </div>

      <div className="p-5 space-y-3 flex-1 flex flex-col">
        <div>
          <h3 className="font-heading text-lg font-semibold text-burgundy-950">{template.name}</h3>
          <p className="text-xs text-champagne-600 mt-1 line-clamp-2">{template.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-champagne-600 font-medium">Palette:</span>
          {[primary, secondary, background, accent].map((hex, i) => (
            <span
              key={i}
              className="w-4 h-4 rounded-full border border-champagne-300 shadow-sm"
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-3 mt-auto border-t border-champagne-100">
          <button onClick={onPreview} className="btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1">
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            onClick={() => onOpenInStudio(template.id)}
            className="btn-primary py-2 px-3 text-xs flex items-center justify-center gap-1"
          >
            <Globe className="w-3.5 h-3.5" />
            Open in Studio
          </button>
        </div>
        <div className="grid grid-cols-1 gap-1 pt-1">
          <NavLink
            to={`/projects/new?template=${template.id}&type=video`}
            className="btn-secondary py-2 px-3 text-xs text-center flex items-center justify-center gap-1 whitespace-nowrap w-full"
          >
            <Clapperboard className="w-3 h-3" />
            Generate Video
          </NavLink>
        </div>
      </div>
    </article>
  );
}