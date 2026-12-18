import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { Crown, Eye, Search, Sparkles, Monitor, Smartphone, X, Globe, Clapperboard, Loader2 } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import { buildInitialWebsiteState, THEME_PRESETS } from '@/website/defaults';
import { TEMPLATE_REGISTRY } from '@/website/templates/registry';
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

const CATEGORIES = ['All', 'Storybook', 'Featured', 'Royal', 'Floral', 'Minimal', 'Traditional', 'Regional'];

export function TemplateGalleryPage() {
  const navigate = useNavigate();
  const { error: toastError } = useToast();
  const { data: templates, isLoading, error } = useQuery({
    queryKey: ['templates'],
    queryFn: () => api.getTemplates(),
  });

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [openingInStudio, setOpeningInStudio] = useState<string | null>(null);

  const openInStudio = async (templateId: string) => {
    setOpeningInStudio(templateId);
    try {
      const project = await api.createProject({
        title: 'New Invitation',
        template_id: templateId,
        language: 'bilingual',
        project_type: 'website',
      });
      navigate(`/projects/${project.id}/studio`);
    } catch (err) {
      console.error('Failed to create project:', err);
      toastError('Failed to open in Studio', 'Please try again');
    } finally {
      setOpeningInStudio(null);
    }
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
          preview_image: `/assets/templates/${reg.id}-preview.jpg`,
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
    return mergedTemplates.filter((t) => {
      const cat = getTemplateCategory(t);
      const matchesCat =
        category === 'All' ||
        (category === 'Featured' && t.featured) ||
        cat.toLowerCase() === category.toLowerCase();
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [mergedTemplates, category, search]);

  const featuredTemplates = useMemo(
    () => mergedTemplates.filter((t) => t.featured),
    [mergedTemplates]
  );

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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-semibold text-burgundy-950">Template Gallery</h1>
          <p className="text-champagne-600 mt-1">
            Inspect complete invitation designs and switch templates anytime without losing your wedding details.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-champagne-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            className="input-field pl-9 py-2 text-sm"
            placeholder="Search templates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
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
      {category === 'All' && !search.trim() && featuredTemplates.length > 0 && (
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
              />
            ))}
          </div>
        </section>
      )}

      {/* All Filtered Templates */}
      <section className="space-y-3">
        <h2 className="font-heading text-xl font-semibold text-burgundy-950">
          {category === 'All' ? 'All Templates' : `${category} Templates`} ({filteredTemplates.length})
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              onPreview={() => setPreviewTemplate(template)}
              onOpenInStudio={openInStudio}
            />
          ))}
        </div>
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
            <div className={previewDevice === 'mobile' ? 'w-[390px] max-w-full' : 'w-full max-w-4xl'}>
              <RoyalBurgundyWebsite
                project={{ ...SAMPLE_PROJECT, template_id: previewTemplate.id }}
                theme={previewPreset || previewState.theme}
                content={previewState.content}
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
}: {
  template: Template;
  onPreview: () => void;
  onOpenInStudio: (templateId: string) => void;
}) {
  const primary = template.color_config?.primary || '#0F4C5C';
  const secondary = template.color_config?.secondary || '#C5A059';
  const background = template.color_config?.background || '#FBF7F0';
  const accent = template.color_config?.accent || '#E6F0F2';

  return (
    <article className="card-premium overflow-hidden group flex flex-col">
      <div
        className="relative aspect-[4/3] overflow-hidden flex flex-col items-center justify-center p-5 text-center"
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
          <button onClick={onPreview} className="btn-secondary py-2 px-3 text-xs">
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            onClick={() => onOpenInStudio(template.id)}
            className="btn-primary py-2 px-3 text-xs text-center"
          >
            <Globe className="w-3.5 h-3.5 mr-1" />
            Open in Studio
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <NavLink
            to={`/projects/new?template=${template.id}&type=video`}
            className="btn-secondary py-2 px-3 text-xs text-center"
          >
            <Clapperboard className="w-3.5 h-3.5 mr-1" />
            Generate Video
          </NavLink>
          <button onClick={() => onPreview()} className="btn-ghost py-2 px-3 text-xs text-center">
            Preview
          </button>
        </div>
      </div>
    </article>
  );
}
