import type {
  Project,
  Event,
  WebsiteThemeConfig,
  WebsiteContentConfig,
  WebsiteSectionMeta,
  AnimationSettings,
  AnimationStudioConfig,
  AnimationPresetId,
  AnimationIntensity,
  AnimationSpeed,
} from '@/types';

export const DEFAULT_ANIMATIONS: AnimationSettings = {
  openingGate: 'royal-doors',
  heroEntrance: 'majestic-bloom',
  cardRevealStyle: 'fade-reveal',
  scrollEntrance: 'fade-up',
  cardAccentEffect: 'none',
  ambientParticles: 'gold-sparkles',
  countdownTick: 'static',
  sectionTransition: 'royal-curtain',
  backgroundAmbience: 'subtle-glow',
};

export const UDAIPUR_DEFAULT_ANIMATIONS: AnimationSettings = {
  openingGate: 'royal-doors',
  heroEntrance: 'majestic-bloom',
  cardRevealStyle: '3d-flip',
  scrollEntrance: 'fade-up',
  cardAccentEffect: 'gold-shimmer',
  ambientParticles: 'gold-sparkles',
  countdownTick: 'flip-digit',
  sectionTransition: 'royal-curtain',
  backgroundAmbience: 'subtle-glow',
};

export const DEFAULT_ANIMATION_STUDIO_CONFIG: AnimationStudioConfig = {
  enabled: false,
  preset: 'royal-cinematic',
  intensity: 'balanced',
  speed: 'normal',
  scope: 'all',
  sectionAnimations: {},
  reducedMotion: false,
  openingStyle: 'royal-doors',
  textAnimation: 'word-reveal',
  textDuration: 0.7,
  textDelay: 0.1,
  textDirection: 'up',
  staggerMs: 80,
  particleDensity: 'medium',
  decorativeEffects: ['gold-particles', 'gold-shimmer'],
  disabledSections: [],
  transitionStyle: 'royal-curtain',
  scrollRevealStyle: 'fade-up',
};

export const ANIMATION_PRESET_ANIMATIONS: Record<AnimationPresetId, AnimationSettings> = {
  'royal-cinematic': {
    openingGate: 'royal-doors',
    heroEntrance: 'majestic-bloom',
    cardRevealStyle: '3d-flip',
    scrollEntrance: 'fade-up',
    cardAccentEffect: 'gold-shimmer',
    ambientParticles: 'gold-sparkles',
    countdownTick: 'flip-digit',
    sectionTransition: 'royal-curtain',
    backgroundAmbience: 'starfield-sky',
  },
  'traditional-grace': {
    openingGate: 'marigold-arch',
    heroEntrance: 'arch-rise',
    cardRevealStyle: 'curtain-split',
    scrollEntrance: 'stagger-rise',
    cardAccentEffect: 'lift-glow',
    ambientParticles: 'marigold-petals',
    countdownTick: 'flip-digit',
    sectionTransition: 'marigold-wipe',
    backgroundAmbience: 'marigold-aura',
  },
  'floral-romance': {
    openingGate: 'pull-pearls',
    heroEntrance: 'royal-glide',
    cardRevealStyle: 'wax-seal-pop',
    scrollEntrance: 'zoom-soft',
    cardAccentEffect: 'velvet-tilt',
    ambientParticles: 'rose-petals',
    countdownTick: 'pulse-glow',
    sectionTransition: 'peacock-fan',
    backgroundAmbience: 'subtle-glow',
  },
  'minimal-elegant': {
    openingGate: 'skip',
    heroEntrance: 'none',
    cardRevealStyle: 'fade-reveal',
    scrollEntrance: 'fade-up',
    cardAccentEffect: 'none',
    ambientParticles: 'off',
    countdownTick: 'static',
    sectionTransition: 'none',
    backgroundAmbience: 'none',
  },
  'golden-celebration': {
    openingGate: 'lotus-bloom',
    heroEntrance: 'mandala-unfold',
    cardRevealStyle: 'lotus-bloom-reveal',
    scrollEntrance: 'blur-reveal',
    cardAccentEffect: 'royal-border-pulse',
    ambientParticles: 'diya-lights',
    countdownTick: 'flip-digit',
    sectionTransition: 'lotus-bloom-transition',
    backgroundAmbience: 'palace-lanterns',
  },
};

export const INTENSITY_MODIFIERS: Record<AnimationIntensity, { duration: number; stagger: number; particleMultiplier: number }> = {
  subtle: { duration: 0.7, stagger: 0.6, particleMultiplier: 0.5 },
  balanced: { duration: 1.0, stagger: 1.0, particleMultiplier: 1.0 },
  cinematic: { duration: 1.3, stagger: 1.4, particleMultiplier: 1.5 },
};

export const SPEED_MODIFIERS: Record<AnimationSpeed, { duration: number; delay: number }> = {
  slow: { duration: 1.5, delay: 1.5 },
  normal: { duration: 1.0, delay: 1.0 },
  fast: { duration: 0.7, delay: 0.7 },
};

export const THEME_PRESETS: Record<string, WebsiteThemeConfig> = {
  'royal-burgundy': {
    templateId: 'royal-burgundy',
    layoutVariant: 'classic-arch',
    primaryColor: '#0F4C5C',
    secondaryColor: '#C5A059',
    backgroundColor: '#FBF7F0',
    accentColor: '#E6F0F2',
    textColor: '#291711',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    blessingFont: 'Tiro Devanagari Hindi',
    sectionSpacing: 'comfortable',
    decorativeStyle: 'royal-ornate',
  },
  'pastel-floral': {
    templateId: 'pastel-floral',
    layoutVariant: 'classic-arch',
    primaryColor: '#7E4258',
    secondaryColor: '#C99B52',
    backgroundColor: '#FDF6F8',
    accentColor: '#F7DCE6',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    sectionSpacing: 'comfortable',
    decorativeStyle: 'floral-delicate',
  },
  'royal-palace': {
    templateId: 'royal-palace',
    layoutVariant: 'royal-framed',
    primaryColor: '#4A1520',
    secondaryColor: '#D4AF37',
    backgroundColor: '#FDF8EE',
    accentColor: '#F3E0A3',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    sectionSpacing: 'spacious',
    decorativeStyle: 'royal-ornate',
  },
  'minimal-ivory': {
    templateId: 'minimal-ivory',
    layoutVariant: 'modern-minimal',
    primaryColor: '#291711',
    secondaryColor: '#C8A45D',
    backgroundColor: '#FEFEFC',
    accentColor: '#E8CFA0',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    sectionSpacing: 'spacious',
    decorativeStyle: 'minimal-editorial',
  },
  'traditional-indian': {
    templateId: 'traditional-indian',
    layoutVariant: 'classic-arch',
    primaryColor: '#7B1A1A',
    secondaryColor: '#D99B26',
    backgroundColor: '#FFF7E8',
    accentColor: '#F4D19B',
    textColor: '#291711',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    blessingFont: 'Tiro Devanagari Hindi',
    sectionSpacing: 'comfortable',
    decorativeStyle: 'royal-ornate',
  },
  'kanjeevaram-temple': {
    templateId: 'kanjeevaram-temple',
    layoutVariant: 'royal-framed',
    primaryColor: '#7A1C1C',
    secondaryColor: '#C69214',
    backgroundColor: '#FBF5E6',
    accentColor: '#2E5E4E',
    textColor: '#291711',
    headingFont: 'Cinzel',
    bodyFont: 'DM Sans',
    blessingFont: 'Noto Serif Tamil',
    sectionSpacing: 'comfortable',
    decorativeStyle: 'kanjeevaram-gopuram',
  },
  'kerala-kasavu': {
    templateId: 'kerala-kasavu',
    layoutVariant: 'modern-minimal',
    primaryColor: '#C9A227',
    secondaryColor: '#1E4D2B',
    backgroundColor: '#FAF8F2',
    accentColor: '#E8CFA0',
    textColor: '#2B2623',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Poppins',
    blessingFont: 'Tiro Devanagari Hindi',
    sectionSpacing: 'spacious',
    decorativeStyle: 'kerala-kasavu',
  },
  'punjabi-phulkari': {
    templateId: 'punjabi-phulkari',
    layoutVariant: 'editorial-split',
    primaryColor: '#C2185B',
    secondaryColor: '#E69F00',
    backgroundColor: '#FFF9EE',
    accentColor: '#005B96',
    textColor: '#291711',
    headingFont: 'Playfair Display',
    bodyFont: 'DM Sans',
    blessingFont: 'Noto Sans Gurmukhi',
    sectionSpacing: 'comfortable',
    decorativeStyle: 'punjabi-phulkari',
  },
  'rajasthani-pichwai': {
    templateId: 'rajasthani-pichwai',
    layoutVariant: 'royal-framed',
    primaryColor: '#1B365D',
    secondaryColor: '#D96C80',
    backgroundColor: '#F7F2E7',
    accentColor: '#B08D57',
    textColor: '#291711',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    blessingFont: 'Tiro Devanagari Hindi',
    sectionSpacing: 'spacious',
    decorativeStyle: 'rajasthani-jharokha',
  },
  'bengali-alpona': {
    templateId: 'bengali-alpona',
    layoutVariant: 'editorial-split',
    primaryColor: '#B22222',
    secondaryColor: '#8B3A2B',
    backgroundColor: '#FCFBF7',
    accentColor: '#D4AF37',
    textColor: '#291711',
    headingFont: 'Playfair Display',
    bodyFont: 'DM Sans',
    blessingFont: 'Noto Serif Bengali',
    sectionSpacing: 'comfortable',
    decorativeStyle: 'bengali-alpona',
  },
  'botanical-romance': {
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
  'udaipur-blue-city': {
    templateId: 'udaipur-blue-city',
    layoutVariant: 'udaipur-blue-city',
    primaryColor: '#286fd1',
    secondaryColor: '#d4af37',
    backgroundColor: '#faf6ef',
    accentColor: '#9bb7e8',
    textColor: '#0f1c30',
    headingFont: 'Cormorant Garamond',
    bodyFont: 'DM Sans',
    blessingFont: 'Tiro Devanagari Hindi',
    sectionSpacing: 'comfortable',
    borderStyle: 'gold-double',
    decorativeStyle: 'rajasthani-jharokha',
  },
};

export const DEFAULT_SECTIONS: WebsiteSectionMeta[] = [
  { id: 'hero', label: 'Hero', enabled: true },
  { id: 'blessings', label: 'Blessings (श्री गणेशाय नमः)', enabled: true },
  { id: 'couple', label: 'Couple Introduction', enabled: true },
  { id: 'moments', label: 'Our Moments', enabled: true },
  { id: 'events', label: 'Celebration Schedule', enabled: true },
  { id: 'venue', label: 'Venue & Location', enabled: true },
  { id: 'countdown', label: 'Countdown', enabled: true },
  { id: 'family', label: 'Family Invitation', enabled: true },
  { id: 'footer', label: 'Footer / RSVP', enabled: true },
];

export const DEFAULT_MOMENTS = [
  {
    id: 'm-1',
    imageUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=700&q=80',
    caption: 'The First Yes',
  },
  {
    id: 'm-2',
    imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=700&q=80',
    caption: 'Golden Hour',
  },
  {
    id: 'm-3',
    imageUrl: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=700&q=80',
    caption: 'Forever Together',
  },
  {
    id: 'm-4',
    imageUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=700&q=80',
    caption: 'Beautiful Beginnings',
  },
];

export function buildInitialWebsiteState(
  project: Project,
  apiEvents: Event[] = []
): { theme: WebsiteThemeConfig; content: WebsiteContentConfig } {
  const baseTheme = THEME_PRESETS[project.template_id] || THEME_PRESETS['royal-burgundy'];
  const theme: WebsiteThemeConfig = {
    ...baseTheme,
    ...(project.theme_config || {}),
  };

  const mappedEvents =
    apiEvents.length > 0
      ? apiEvents.map((e) => ({
        id: e.id,
        name: e.name,
        date: e.event_date,
        time: e.event_time,
        venue: e.venue,
        description: '',
        mapUrl: `https://maps.google.com/?q=${encodeURIComponent(e.venue)}`,
      }))
      : [
        {
          id: 'ev-haldi',
          name: 'Haldi',
          date: project.wedding_date || '2027-02-12',
          time: '10:30 AM',
          venue: project.venue_name || 'Royal Courtyard',
          description: 'Auspicious turmeric ceremony filled with marigold blooms and joy.',
          mapUrl: `https://maps.google.com/?q=${encodeURIComponent(project.venue_name || 'Udaipur')}`,
        },
        {
          id: 'ev-mehendi',
          name: 'Mehendi',
          date: project.wedding_date || '2027-02-12',
          time: '4:00 PM',
          venue: project.venue_name || 'Lakeside Lawn',
          description: 'Henna artistry, folk melodies, and afternoon high tea.',
        },
        {
          id: 'ev-sangeet',
          name: 'Sangeet',
          date: project.wedding_date || '2027-02-13',
          time: '7:30 PM',
          venue: project.venue_name || 'Grand Durbar Hall',
          description: 'An evening of music, dance, and starlit celebration.',
        },
        {
          id: 'ev-wedding',
          name: 'Wedding',
          date: project.wedding_date || '2027-02-14',
          time: project.wedding_time || '6:30 PM',
          venue: project.venue_name || 'Taj Lake Palace, Udaipur',
          description: 'Baraat, Varmala, and sacred Pheras under the evening sky.',
        },
        {
          id: 'ev-reception',
          name: 'Reception',
          date: project.wedding_date || '2027-02-15',
          time: '8:00 PM',
          venue: project.venue_name || 'Royal Banquet Pavilion',
          description: 'Candlelit dinner and warm blessings for the newlyweds.',
        },
      ];

  const baseAnimations =
    project.template_id === 'udaipur-blue-city' ? UDAIPUR_DEFAULT_ANIMATIONS : DEFAULT_ANIMATIONS;

  const defaultContent: WebsiteContentConfig = {
    announcement: 'Together with their families, joyfully invite you to their wedding celebration',
    hindiBlessing: 'श्री गणेशाय नमः',
    blessingSubtitle: 'With the divine blessings of Lord Ganesha and our beloved elders',
    brideIntro: 'Graceful, kind-hearted, and ready to begin a lifetime of memories.',
    groomIntro: 'Warm, devoted, and stepping into forever with gratitude and joy.',
    moments: DEFAULT_MOMENTS,
    events: mappedEvents,
    mapUrl: `https://maps.google.com/?q=${encodeURIComponent(
      `${project.venue_name || 'Royal Palace'} ${project.venue_address || ''}`.trim()
    )}`,
    brideFamily: `The Family of ${project.bride_name || 'Bride'}`,
    groomFamily: `The Family of ${project.groom_name || 'Groom'}`,
    closingBlessing: 'Your presence and blessings are the greatest gift we could ask for.',
    thankYouMessage: 'Thank you for being part of our story.',
    whatsappNumber: '',
    enableVeilIntro: true,
    enableCardVeil: true,
    enableFloatingPetals: true,
    animations: { ...baseAnimations },
    sections: DEFAULT_SECTIONS,
  };

  const content: WebsiteContentConfig = {
    ...defaultContent,
    ...(project.content_config || {}),
    animations: {
      ...baseAnimations,
      ...(project.content_config?.animations || {}),
    },
    sections: project.content_config?.sections?.length
      ? project.content_config.sections
      : DEFAULT_SECTIONS,
    moments: project.content_config?.moments?.length
      ? project.content_config.moments
      : DEFAULT_MOMENTS,
    events: project.content_config?.events?.length
      ? project.content_config.events
      : mappedEvents,
  };

  return { theme, content };
}
