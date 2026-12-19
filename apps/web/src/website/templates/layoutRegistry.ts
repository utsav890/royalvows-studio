import type { LayoutVariant } from '@/types';

export interface LayoutVariantDefinition {
  id: LayoutVariant;
  name: string;
  description: string;
  thumbnail: string; // SVG data URL or component name
  // Structural characteristics
  hero: {
    structure: 'centered-arch' | 'split-asymmetric' | 'full-banner' | 'framed-crest';
    hasBackgroundImage: boolean;
    frameStyle: 'arch' | 'none' | 'banner' | 'double-frame';
  };
  couple: {
    layout: 'split-cards' | 'editorial-rows' | 'side-by-side-minimal' | 'ornate-stacked';
    frameStyle: 'rounded' | 'hairline' | 'none' | 'double-gold';
  };
  events: {
    layout: 'grid-cards' | 'vertical-timeline' | 'flat-cards-accent' | 'ornate-stacked';
    dividerStyle: 'diamond' | 'hairline' | 'subtle-bar' | 'ornate-gold';
  };
  countdown: {
    style: 'boxed-tiles' | 'inline-circles' | 'flat-bars' | 'framed-banner';
  };
  sections: {
    defaultBorder: 'subtle' | 'hairline' | 'none' | 'double-gold';
    defaultSpacing: 'comfortable' | 'spacious' | 'compact';
    pageFrame: boolean;
  };
  // Default theme values (can be overridden by template colors)
  defaults: {
    sectionSpacing: 'compact' | 'comfortable' | 'spacious';
    borderStyle: 'none' | 'subtle' | 'gold-double';
  };
}

export const LAYOUT_VARIANTS: Record<LayoutVariant, LayoutVariantDefinition> = {
  'classic-arch': {
    id: 'classic-arch',
    name: 'Classic Arch',
    description: 'Centered arched hero, 2-column Celebration Schedule cards, boxed countdown tiles — timeless palace invitation style.',
    thumbnail: 'classic-arch',
    hero: {
      structure: 'centered-arch',
      hasBackgroundImage: false,
      frameStyle: 'arch',
    },
    couple: {
      layout: 'split-cards',
      frameStyle: 'rounded',
    },
    events: {
      layout: 'grid-cards',
      dividerStyle: 'diamond',
    },
    countdown: {
      style: 'boxed-tiles',
    },
    sections: {
      defaultBorder: 'subtle',
      defaultSpacing: 'comfortable',
      pageFrame: false,
    },
    defaults: {
      sectionSpacing: 'comfortable',
      borderStyle: 'subtle',
    },
  },
  'editorial-split': {
    id: 'editorial-split',
    name: 'Editorial Split',
    description: 'Asymmetric split hero (image left, names right), crisp vertical timeline for events, thin hairline borders — modern magazine aesthetic.',
    thumbnail: 'editorial-split',
    hero: {
      structure: 'split-asymmetric',
      hasBackgroundImage: true,
      frameStyle: 'none',
    },
    couple: {
      layout: 'editorial-rows',
      frameStyle: 'hairline',
    },
    events: {
      layout: 'vertical-timeline',
      dividerStyle: 'hairline',
    },
    countdown: {
      style: 'inline-circles',
    },
    sections: {
      defaultBorder: 'hairline',
      defaultSpacing: 'spacious',
      pageFrame: false,
    },
    defaults: {
      sectionSpacing: 'spacious',
      borderStyle: 'none',
    },
  },
  'modern-minimal': {
    id: 'modern-minimal',
    name: 'Modern Minimal',
    description: 'Clean full-width hero banner, compact flat event cards with subtle top-accent bars, generous whitespace, minimal borders.',
    thumbnail: 'modern-minimal',
    hero: {
      structure: 'full-banner',
      hasBackgroundImage: false,
      frameStyle: 'banner',
    },
    couple: {
      layout: 'side-by-side-minimal',
      frameStyle: 'none',
    },
    events: {
      layout: 'flat-cards-accent',
      dividerStyle: 'subtle-bar',
    },
    countdown: {
      style: 'flat-bars',
    },
    sections: {
      defaultBorder: 'none',
      defaultSpacing: 'spacious',
      pageFrame: false,
    },
    defaults: {
      sectionSpacing: 'spacious',
      borderStyle: 'none',
    },
  },
  'royal-framed': {
    id: 'royal-framed',
    name: 'Royal Framed',
    description: 'Outer double antique gold page frame, centered crest/blessing header, ornate stacked schedule cards, framed countdown banner — opulent heritage presentation.',
    thumbnail: 'royal-framed',
    hero: {
      structure: 'framed-crest',
      hasBackgroundImage: false,
      frameStyle: 'double-frame',
    },
    couple: {
      layout: 'ornate-stacked',
      frameStyle: 'double-gold',
    },
    events: {
      layout: 'ornate-stacked',
      dividerStyle: 'ornate-gold',
    },
    countdown: {
      style: 'framed-banner',
    },
    sections: {
      defaultBorder: 'double-gold',
      defaultSpacing: 'comfortable',
      pageFrame: true,
    },
    defaults: {
      sectionSpacing: 'comfortable',
      borderStyle: 'gold-double',
    },
  },
  'udaipur-shadi-ka-ghar': {
    id: 'udaipur-shadi-ka-ghar',
    name: 'Udaipur Shadi Ka Ghar',
    description: 'Royal Udaipur palace wedding with deep maroon & antique gold cusped arch hero, arched couple story, distinct celebration cards, and Mewari venue pavilion.',
    thumbnail: 'udaipur-shadi-ka-ghar',
    hero: {
      structure: 'centered-arch',
      hasBackgroundImage: true,
      frameStyle: 'arch',
    },
    couple: {
      layout: 'split-cards',
      frameStyle: 'double-gold',
    },
    events: {
      layout: 'grid-cards',
      dividerStyle: 'ornate-gold',
    },
    countdown: {
      style: 'framed-banner',
    },
    sections: {
      defaultBorder: 'double-gold',
      defaultSpacing: 'comfortable',
      pageFrame: true,
    },
    defaults: {
      sectionSpacing: 'comfortable',
      borderStyle: 'gold-double',
    },
  },
  'udaipur-blue-city': {
    id: 'udaipur-blue-city',
    name: 'Udaipur Blue City',
    description: 'Dual golden Rajasthani jharokha arches with marigold garlands, 2x2 action pills, mandap split ceremony, and dark navy Polaroid carousel.',
    thumbnail: 'udaipur-blue-city',
    hero: {
      structure: 'framed-crest',
      hasBackgroundImage: false,
      frameStyle: 'arch',
    },
    couple: {
      layout: 'split-cards',
      frameStyle: 'double-gold',
    },
    events: {
      layout: 'editorial-list' as unknown as 'vertical-timeline',
      dividerStyle: 'ornate-gold',
    },
    countdown: {
      style: 'framed-banner',
    },
    sections: {
      defaultBorder: 'double-gold',
      defaultSpacing: 'comfortable',
      pageFrame: false,
    },
    defaults: {
      sectionSpacing: 'comfortable',
      borderStyle: 'gold-double',
    },
  },
};

export function getLayoutVariant(variant: LayoutVariant): LayoutVariantDefinition {
  return LAYOUT_VARIANTS[variant] || LAYOUT_VARIANTS['classic-arch'];
}

export function getAllLayoutVariants(): LayoutVariantDefinition[] {
  return Object.values(LAYOUT_VARIANTS);
}