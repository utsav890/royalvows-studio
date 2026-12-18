import type { WebsiteThemeConfig, LayoutVariant } from '@/types';

export type TemplateCategory = 'Royal' | 'Floral' | 'Minimal' | 'Traditional' | 'Regional';

export interface TemplateArtDirection {
  heroShape: 'arch' | 'wreath' | 'jharokha' | 'editorial' | 'mandala' | 'botanical';
  coupleLayout: 'split-cards' | 'editorial-rows' | 'arch-frames';
  eventLayout: 'grid-cards' | 'editorial-list' | 'pill-cards';
  dividerMotif: 'diamond' | 'floral' | 'jharokha' | 'hairline' | 'mandala' | 'leaf';
  footerVariant: 'dark-banner' | 'soft-tint' | 'minimal-line';
}

export interface TemplateDefinition {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  featured: boolean;
  layoutVariant: LayoutVariant;
  theme: WebsiteThemeConfig;
  art: TemplateArtDirection;
}

export const TEMPLATE_REGISTRY: Record<string, TemplateDefinition> = {
  'royal-burgundy': {
    id: 'royal-burgundy',
    name: 'Royal Burgundy',
    description: 'Deep burgundy & peacock teal heritage with antique gold palace arches and ornamental dividers.',
    category: 'Royal',
    featured: true,
    layoutVariant: 'classic-arch',
    theme: {
      templateId: 'royal-burgundy',
      layoutVariant: 'classic-arch',
      primaryColor: '#520D20',
      secondaryColor: '#C8A45D',
      backgroundColor: '#F8EBD5',
      accentColor: '#E8CFA0',
      textColor: '#291711',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'comfortable',
      decorativeStyle: 'royal-ornate',
    },
    art: {
      heroShape: 'arch',
      coupleLayout: 'split-cards',
      eventLayout: 'grid-cards',
      dividerMotif: 'diamond',
      footerVariant: 'dark-banner',
    },
  },
  'pastel-floral': {
    id: 'pastel-floral',
    name: 'Pastel Floral',
    description: 'Blush pink, ivory and champagne with watercolor floral wreaths and soft romantic transitions.',
    category: 'Floral',
    featured: true,
    layoutVariant: 'classic-arch',
    theme: {
      templateId: 'pastel-floral',
      layoutVariant: 'classic-arch',
      primaryColor: '#7E3B4E',
      secondaryColor: '#C99B52',
      backgroundColor: '#FDF2F5',
      accentColor: '#F3DCE3',
      textColor: '#3B232B',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'Poppins',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'comfortable',
      decorativeStyle: 'floral-delicate',
    },
    art: {
      heroShape: 'wreath',
      coupleLayout: 'split-cards',
      eventLayout: 'pill-cards',
      dividerMotif: 'floral',
      footerVariant: 'soft-tint',
    },
  },
  'royal-palace': {
    id: 'royal-palace',
    name: 'Royal Palace',
    description: 'Mughal and Rajasthani architectural grandeur with jharokha frames and royal gold ornaments.',
    category: 'Royal',
    featured: true,
    layoutVariant: 'royal-framed',
    theme: {
      templateId: 'royal-palace',
      layoutVariant: 'royal-framed',
      primaryColor: '#1B365D',
      secondaryColor: '#D4AF37',
      backgroundColor: '#FDF8EE',
      accentColor: '#F3E0A3',
      textColor: '#1E293B',
      headingFont: 'Cinzel',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'spacious',
      decorativeStyle: 'rajasthani-jharokha',
    },
    art: {
      heroShape: 'jharokha',
      coupleLayout: 'arch-frames',
      eventLayout: 'grid-cards',
      dividerMotif: 'jharokha',
      footerVariant: 'dark-banner',
    },
  },
  'minimal-ivory': {
    id: 'minimal-ivory',
    name: 'Minimal Ivory',
    description: 'Ivory, warm beige and muted gold with minimalist editorial typography and spacious compositions.',
    category: 'Minimal',
    featured: false,
    layoutVariant: 'modern-minimal',
    theme: {
      templateId: 'minimal-ivory',
      layoutVariant: 'modern-minimal',
      primaryColor: '#291711',
      secondaryColor: '#C8A45D',
      backgroundColor: '#FEFEFC',
      accentColor: '#F4EFE6',
      textColor: '#291711',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'spacious',
      decorativeStyle: 'minimal-editorial',
    },
    art: {
      heroShape: 'editorial',
      coupleLayout: 'editorial-rows',
      eventLayout: 'editorial-list',
      dividerMotif: 'hairline',
      footerVariant: 'minimal-line',
    },
  },
  'traditional-indian': {
    id: 'traditional-indian',
    name: 'Traditional Indian',
    description: 'Vermilion red and gold with mandala halos, paisley motifs and traditional temple borders.',
    category: 'Traditional',
    featured: false,
    layoutVariant: 'classic-arch',
    theme: {
      templateId: 'traditional-indian',
      layoutVariant: 'classic-arch',
      primaryColor: '#8B1A1A',
      secondaryColor: '#D99B26',
      backgroundColor: '#FFF7E8',
      accentColor: '#F4D19B',
      textColor: '#291711',
      headingFont: 'Playfair Display',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'comfortable',
      decorativeStyle: 'royal-ornate',
    },
    art: {
      heroShape: 'mandala',
      coupleLayout: 'arch-frames',
      eventLayout: 'grid-cards',
      dividerMotif: 'mandala',
      footerVariant: 'dark-banner',
    },
  },
  'botanical-romance': {
    id: 'botanical-romance',
    name: 'Botanical Romance',
    description: 'Sage green and cream with botanical leaf illustrations, natural floral patterns & gentle transitions.',
    category: 'Floral',
    featured: true,
    layoutVariant: 'editorial-split',
    theme: {
      templateId: 'botanical-romance',
      layoutVariant: 'editorial-split',
      primaryColor: '#2D4F3E',
      secondaryColor: '#A68A56',
      backgroundColor: '#F6F8F3',
      accentColor: '#DCE6DF',
      textColor: '#1F3329',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'spacious',
      decorativeStyle: 'floral-delicate',
    },
    art: {
      heroShape: 'botanical',
      coupleLayout: 'split-cards',
      eventLayout: 'pill-cards',
      dividerMotif: 'leaf',
      footerVariant: 'soft-tint',
    },
  },
  'udaipur-blue-city': {
    id: 'udaipur-blue-city',
    name: 'Udaipur Blue City',
    description: 'Periwinkle blue & antique gold Rajasthani jharokha arches, marigold garlands, 2x2 action pills, mandap split ceremony & dark navy Polaroid carousel.',
    category: 'Regional',
    featured: true,
    layoutVariant: 'udaipur-blue-city',
    theme: {
      templateId: 'udaipur-blue-city',
      layoutVariant: 'udaipur-blue-city',
      primaryColor: '#173F73',
      secondaryColor: '#C8A45D',
      backgroundColor: '#F8F3E8',
      accentColor: '#A9C6D8',
      textColor: '#102747',
      headingFont: 'Cormorant Garamond',
      bodyFont: 'DM Sans',
      blessingFont: 'Tiro Devanagari Hindi',
      sectionSpacing: 'comfortable',
      borderStyle: 'gold-double',
      decorativeStyle: 'rajasthani-jharokha',
    },
    art: {
      heroShape: 'jharokha',
      coupleLayout: 'arch-frames',
      eventLayout: 'editorial-list',
      dividerMotif: 'jharokha',
      footerVariant: 'dark-banner',
    },
  },
};

export function getTemplateArtDirection(templateId: string): TemplateArtDirection {
  return (
    TEMPLATE_REGISTRY[templateId]?.art || {
      heroShape: 'arch',
      coupleLayout: 'split-cards',
      eventLayout: 'grid-cards',
      dividerMotif: 'diamond',
      footerVariant: 'dark-banner',
    }
  );
}
