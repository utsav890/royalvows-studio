export type LayoutVariant = 'classic-arch' | 'editorial-split' | 'modern-minimal' | 'royal-framed' | 'udaipur-blue-city' | 'udaipur-shadi-ka-ghar';

export interface WebsiteThemeConfig {
  templateId: string;
  layoutVariant: LayoutVariant;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  accentColor: string;
  textColor?: string;
  headingFont: string;
  bodyFont: string;
  blessingFont?: string;
  sectionSpacing: 'compact' | 'comfortable' | 'spacious';
  borderStyle?: 'none' | 'subtle' | 'gold-double';
  decorativeStyle:
  | 'royal-ornate'
  | 'floral-delicate'
  | 'minimal-editorial'
  | 'kanjeevaram-gopuram'
  | 'kerala-kasavu'
  | 'punjabi-phulkari'
  | 'rajasthani-jharokha'
  | 'bengali-alpona';
}

export interface GalleryMoment {
  id: string;
  imageUrl: string;
  caption: string;
}

export interface WebsiteEventItem {
  id: string;
  name: string;
  date: string;
  time: string;
  venue: string;
  description?: string;
  imageUrl?: string;
  background?: string;
  mapUrl?: string;
}

export type WebsiteSectionId =
  | 'hero'
  | 'blessings'
  | 'couple'
  | 'moments'
  | 'events'
  | 'venue'
  | 'countdown'
  | 'family'
  | 'footer'
  | (string & {});

export interface WebsiteSectionMeta {
  id: WebsiteSectionId;
  label: string;
  enabled: boolean;
  subtitle?: string;
  body?: string;
  imageUrl?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  background?: string;
  overlayOpacity?: number;
  textColor?: string;
  borderStyle?: 'none' | 'subtle' | 'hairline' | 'gold-double';
  animationStyle?: 'none' | 'fade-up' | 'zoom-in';
  padding?: 'compact' | 'comfortable' | 'spacious';
  layoutMode?: 'stack' | 'horizontal' | 'grid';
  contentAlign?: 'left' | 'center' | 'right';
  componentKind?: 'card' | 'quote' | 'timeline' | 'divider' | 'highlight';
  badgeText?: string;
  customHtml?: string;
  customCss?: string;
  // Countdown Typography (for venue/countdown sections)
  countdownNumberFont?: string;
  countdownNumberSize?: string;
  countdownNumberColor?: string;
  countdownLabelFont?: string;
  countdownLabelSize?: string;
  countdownLabelColor?: string;
  countdownLayout?: 'stacked' | 'inline';
}

export type OpeningGateStyle =
  | 'royal-doors'
  | 'golden-curtain'
  | 'floral-gate'
  | 'mandala-reveal'
  | 'soft-fade'
  | 'pull-pearls'
  | 'wax-envelope'
  | 'marigold-arch'
  | 'lotus-bloom'
  | 'peacock-feather'
  | 'elephant-procession'
  | 'skip';
export type HeroEntranceStyle =
  | 'none'
  | 'majestic-bloom'
  | 'arch-rise'
  | 'royal-glide'
  | 'mandala-unfold'
  | 'peacock-tail'
  | 'lotus-rise'
  | 'elephant-march'
  | 'diya-flicker'
  | 'banner-unfurl';
export type CardRevealStyle =
  | 'fade-reveal'
  | '3d-flip'
  | 'curtain-split'
  | 'wax-seal-pop'
  | 'royal-scroll-unroll'
  | 'velvet-slide-left'
  | 'marigold-burst'
  | 'peacock-feather-reveal'
  | 'lotus-bloom-reveal'
  | 'mandala-spin'
  | 'elephant-stampede'
  | 'diya-glow-reveal'
  | 'rangoli-draw'
  | 'henna-trace'
  | 'silk-unfold';
export type ScrollEntranceStyle =
  | 'none'
  | 'fade-up'
  | 'zoom-soft'
  | 'alternating-slide'
  | 'stagger-rise'
  | 'blur-reveal'
  | 'marigold-trail'
  | 'peacock-feather-fall'
  | 'lotus-rise'
  | 'diya-float'
  | 'rangoli-draw-scroll'
  | 'elephant-parade'
  | 'palace-door-swing'
  | 'silk-ripple';
export type CardAccentEffect =
  | 'none'
  | 'gold-shimmer'
  | 'lift-glow'
  | 'royal-border-pulse'
  | 'velvet-tilt'
  | 'marigold-glow'
  | 'peacock-sheen'
  | 'lotus-radiance'
  | 'diya-flicker-accent'
  | 'henna-trace'
  | 'mandala-rotate'
  | 'elephant-trumpet'
  | 'silk-sheen'
  | 'gold-dust';
export type AmbientParticlesStyle =
  | 'off'
  | 'gold-sparkles'
  | 'marigold-petals'
  | 'rose-petals'
  | 'jasmine-blossoms'
  | 'royal-confetti'
  | 'lotus-petals'
  | 'peacock-feathers'
  | 'diya-lights'
  | 'henna-dots'
  | 'mandala-sparkles'
  | 'elephant-dust'
  | 'rangoli-dust'
  | 'silk-threads'
  | 'monsoon-drops';
export type CountdownTickStyle =
  | 'static'
  | 'flip-digit'
  | 'pulse-glow'
  | 'marigold-bloom'
  | 'peacock-tail-tick'
  | 'lotus-bloom-tick'
  | 'diya-flicker-tick'
  | 'mandala-spin-tick'
  | 'elephant-step'
  | 'rangoli-draw-tick'
  | 'diya-light-up'
  | 'peacock-feather-sweep'
  | 'lotus-petal-fall';

export type SectionTransitionStyle =
  | 'none'
  | 'royal-curtain'
  | 'marigold-wipe'
  | 'peacock-fan'
  | 'lotus-bloom-transition'
  | 'diya-light-sweep'
  | 'mandala-rotate-transition'
  | 'elephant-march-transition'
  | 'rangoli-draw-transition'
  | 'diya-lamp-transition'
  | 'peacock-feather-sweep'
  | 'lotus-petal-rain'
  | 'silk-unfold-transition'
  | 'henna-trace-transition'
  | 'monsoon-wave';

export type BackgroundAmbienceStyle =
  | 'none'
  | 'subtle-glow'
  | 'marigold-aura'
  | 'peacock-shimmer'
  | 'lotus-radiance-bg'
  | 'diya-glow-bg'
  | 'mandala-pulse-bg'
  | 'elephant-dust-bg'
  | 'monsoon-mist'
  | 'palace-lanterns'
  | 'starfield-sky'
  | 'fireflies-night'
  | 'candle-flicker-bg';

export interface AnimationSettings {
  openingGate?: OpeningGateStyle;
  heroEntrance?: HeroEntranceStyle;
  cardRevealStyle: CardRevealStyle;
  scrollEntrance: ScrollEntranceStyle;
  cardAccentEffect: CardAccentEffect;
  ambientParticles: AmbientParticlesStyle;
  countdownTick: CountdownTickStyle;
  sectionTransition?: SectionTransitionStyle;
  backgroundAmbience?: BackgroundAmbienceStyle;
}

export type AnimationPresetId =
  | 'royal-cinematic'
  | 'traditional-grace'
  | 'floral-romance'
  | 'minimal-elegant'
  | 'golden-celebration';

export type AnimationIntensity = 'subtle' | 'balanced' | 'cinematic';
export type AnimationSpeed = 'slow' | 'normal' | 'fast';
export type AnimationScope = 'all' | 'selected' | 'except-selected';

export type TextAnimationStyle =
  | 'fade-in'
  | 'word-reveal'
  | 'char-reveal'
  | 'slide-in'
  | 'typewriter'
  | 'blur-reveal'
  | 'scale-reveal'
  | 'svg-draw';

export type DecorativeEffectId =
  | 'gold-particles'
  | 'rose-petals'
  | 'marigold-petals'
  | 'floating-diyas'
  | 'gold-shimmer'
  | 'mandala-reveal'
  | 'floral-corners'
  | 'light-rays';

export interface AnimationStudioConfig {
  enabled: boolean;
  preset: AnimationPresetId;
  intensity: AnimationIntensity;
  speed: AnimationSpeed;
  scope: AnimationScope;
  sectionAnimations: Record<string, AnimationSettings>;
  reducedMotion: boolean;
  lastAutoAnimated?: string;
  openingStyle?: OpeningGateStyle;
  textAnimation?: TextAnimationStyle;
  textDuration?: number;
  textDelay?: number;
  textDirection?: 'up' | 'down' | 'left' | 'right';
  staggerMs?: number;
  particleDensity?: 'low' | 'medium' | 'high';
  decorativeEffects?: DecorativeEffectId[];
  disabledSections?: string[];
  transitionStyle?: SectionTransitionStyle;
  scrollRevealStyle?: ScrollEntranceStyle;
}

export interface ColorRole {
  name: string;
  hex: string;
  usage: 'primary' | 'secondary' | 'accent' | 'background' | 'text' | 'border' | 'highlight' | 'custom';
}

export interface ColorPalette {
  id: string;
  name: string;
  colors: ColorRole[];
  isCustom: boolean;
}

export interface FontPair {
  id: string;
  name: string;
  headingFont: string;
  bodyFont: string;
  blessingFont?: string;
  category: 'royal' | 'modern' | 'traditional' | 'minimal' | 'floral' | 'custom';
  isCustom: boolean;
}

export interface TextStylePreset {
  id: string;
  name: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold' | 'light';
  letterSpacing: number;
  lineHeight: number;
  textTransform: 'none' | 'uppercase' | 'capitalize' | 'lowercase';
  textColor: string;
  textShadow: 'none' | 'soft' | 'gold' | 'strong';
  textGradient?: string;
  usage: 'heading' | 'body' | 'caption' | 'accent' | 'custom';
}

export interface MonogramDesign {
  id: string;
  brideInitial: string;
  groomInitial: string;
  style: 'royal' | 'floral' | 'traditional' | 'minimal' | 'custom';
  interlocking: boolean;
  ornamentId?: string;
  customSvg?: string;
  color: string;
  backgroundColor?: string;
  padding?: number;
}

export interface BrandDecoration {
  id: string;
  name: string;
  svg: string;
  category: 'divider' | 'corner' | 'flourish' | 'border' | 'icon' | 'custom';
  defaultColor: string;
}

export interface BrandKitConfig {
  id: string;
  name: string;
  colorPalettes: ColorPalette[];
  activePaletteId: string;
  fontPairs: FontPair[];
  activeFontPairId: string;
  textStyles: TextStylePreset[];
  decorations: BrandDecoration[];
  monograms: MonogramDesign[];
  activeMonogramId?: string;
  isDefault: boolean;
}

export type MaterialType = 'metallic' | 'paper' | 'fabric' | 'organic' | 'mineral' | 'custom';

export interface TexturePreset {
  id: string;
  name: string;
  material: MaterialType;
  pattern: string;
  intensity: number;
  scale: number;
  rotation: number;
  color: string;
  opacity: number;
  blendMode: 'overlay' | 'multiply' | 'screen' | 'soft-light' | 'hard-light' | 'color-dodge' | 'color-burn';
  isCustom: boolean;
  svg?: string;
}

export interface TextureConfig {
  id: string;
  name: string;
  activePresetId?: string;
  globalIntensity: number;
  defaultBlendMode: 'overlay' | 'multiply' | 'screen' | 'soft-light' | 'hard-light' | 'color-dodge' | 'color-burn';
  customPresets: TexturePreset[];
  sectionOverrides: Record<string, { presetId: string; intensity: number; blendMode: string }>;
  elementOverrides: Record<string, { presetId: string; intensity: number; blendMode: string }>;
  mobileEnabled: boolean;
  respectReducedMotion: boolean;
}

export interface ElementStyleConfig {
  scale?: number;
  rotate?: number;
  opacity?: number;
  color?: string;
  bgColor?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold';
  letterSpacing?: number;
  lineHeight?: number;
  textTransform?: 'none' | 'uppercase' | 'capitalize' | 'lowercase';
  textShadow?: 'none' | 'soft' | 'gold' | 'strong';
  textGradient?: string;
  textOutline?: string;
  textAlign?: 'left' | 'center' | 'right';
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  shadow?: 'none' | 'soft' | 'gold' | 'dramatic';
  frameShape?: 'none' | 'arch' | 'oval' | 'circle' | 'ornamental-arch' | 'palace-window' | 'heart' | 'polaroid';
  flipX?: boolean;
  flipY?: boolean;
  objectPosX?: number;
  objectPosY?: number;
  filterBrightness?: number;
  filterContrast?: number;
  filterSaturate?: number;
  filterBlur?: number;
  filterSepia?: number;
  filterGrayscale?: number;
  filterHueRotate?: number;
  zIndex?: number;
  locked?: boolean;
  hidden?: boolean;
  groupId?: string;
  textOverride?: string;
  entranceAnim?: 'none' | 'fade-up' | 'scale-in' | 'slide-left' | 'slide-right' | 'blur-reveal';
  animDelay?: number;
  width?: number;
  height?: number;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  margin?: string;
  padding?: string;
  overflow?: 'visible' | 'hidden' | 'clip' | 'auto';
  textDecoration?: 'none' | 'underline' | 'line-through';
  objectFit?: 'cover' | 'contain' | 'fill';
  aspectLocked?: boolean;
  /** Responsive tablet overrides (applied on tablet viewports without modifying desktop or mobile) */
  tablet?: Partial<Omit<ElementStyleConfig, 'mobile' | 'tablet'>>;
  tabletPosition?: { x: number; y: number };
  /** Responsive mobile overrides (applied only on mobile viewports without modifying desktop) */
  mobile?: Partial<Omit<ElementStyleConfig, 'mobile' | 'tablet'>>;
  mobilePosition?: { x: number; y: number };
}

export interface UploadedPhotoAsset {
  id: string;
  name: string;
  dataUrl: string;
  folder: 'Couple' | 'Events' | 'Venue' | 'General';
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

export interface CanvasOverlayElement {
  id: string;
  sectionId: WebsiteSectionId;
  kind: 'text' | 'svg' | 'image';
  label: string;
  content: string; // text string, SVG markup, or image URL
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface WebsiteContentConfig {
  announcement: string;
  hindiBlessing: string;
  blessingSubtitle: string;
  blessingImageUrl?: string;
  bridePhotoUrl?: string;
  groomPhotoUrl?: string;
  couplePhotoUrl?: string;
  brideIntro: string;
  groomIntro: string;
  moments: GalleryMoment[];
  events: WebsiteEventItem[];
  mapUrl: string;
  brideFamily: string;
  groomFamily: string;
  closingBlessing: string;
  thankYouMessage: string;
  whatsappNumber?: string;
  musicUrl?: string;
  musicTitle?: string;
  heroLocationLabel?: string;
  heroBgUrl?: string;
  momentsTitle?: string;
  momentsSubtitle?: string;
  rsvpHeading?: string;
  enableVeilIntro?: boolean;
  enableCardVeil?: boolean;
  enableFloatingPetals?: boolean;
  animations?: AnimationSettings;
  animationStudio?: AnimationStudioConfig;
  animationTimeline?: import('@/animation/AnimationTypes').AnimationTimelineDocument;
  brandKit?: BrandKitConfig;
  activeMonogramId?: string;
  textureConfig?: TextureConfig;
  elementPositions?: Record<string, { x: number; y: number }>;
  elementStyles?: Record<string, ElementStyleConfig>;
  canvasElements?: CanvasOverlayElement[];
  uploadedPhotos?: UploadedPhotoAsset[];
  sections: WebsiteSectionMeta[];
}

export type ProjectType = 'website' | 'video';

export interface Project {
  id: string;
  title: string;
  template_id: string;
  language: 'hindi' | 'english' | 'bilingual';
  bride_name: string;
  groom_name: string;
  wedding_date: string;
  wedding_time: string;
  venue_name: string;
  venue_address: string;
  invitation_message: string;
  theme_config?: WebsiteThemeConfig | null;
  content_config?: WebsiteContentConfig | null;
  project_type: ProjectType;
  publish_slug?: string | null;
  is_published?: boolean;
  public_base_url?: string | null;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export type ProjectStatus = 'draft' | 'ready' | 'rendering' | 'completed' | 'failed';

export interface Media {
  id: string;
  project_id: string;
  media_type: 'couple' | 'bride' | 'groom' | 'event' | 'music';
  stored_filename: string;
  original_filename: string;
  url: string;
  created_at: string;
}

export interface Event {
  id: string;
  project_id: string;
  name: string;
  event_date: string;
  event_time: string;
  venue: string;
  sort_order: number;
  media_id?: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  preview_image: string;
  supported_languages: ('hindi' | 'english' | 'bilingual')[];
  supported_scene_types: string[];
  color_config: Record<string, string>;
  duration_config: Record<string, number>;
  required_fields: string[];
  optional_fields: string[];
  is_available: boolean;
}

export interface RenderJob {
  id: string;
  project_id: string;
  status: RenderStatus;
  progress: number;
  output_filename?: string;
  error_message?: string;
  created_at: string;
  completed_at?: string;
}

export type RenderStatus = 'queued' | 'preparing' | 'rendering' | 'encoding' | 'completed' | 'failed';

export interface CreateProjectData {
  title: string;
  template_id: string;
  language: 'hindi' | 'english' | 'bilingual';
  project_type?: ProjectType;
}

export interface UpdateProjectData {
  title?: string;
  template_id?: string;
  language?: 'hindi' | 'english' | 'bilingual';
  project_type?: ProjectType;
  bride_name?: string;
  groom_name?: string;
  wedding_date?: string;
  wedding_time?: string;
  venue_name?: string;
  venue_address?: string;
  invitation_message?: string;
  theme_config?: WebsiteThemeConfig;
  content_config?: WebsiteContentConfig;
  public_base_url?: string;
  status?: ProjectStatus;
}

export type GuestCategory = 'Immediate family' | 'Family' | 'Relatives' | 'Friends' | 'Colleagues' | 'Other';
export type InvitationStatus =
  | 'not_prepared'
  | 'ready_to_send'
  | 'whatsapp_opened'
  | 'marked_sent'
  | 'failed_to_prepare';
export type RSVPStatus = 'pending' | 'confirmed' | 'declined';

export interface Guest {
  id: string;
  project_id: string;
  name: string;
  phone_number: string;
  category: GuestCategory;
  group_name?: string | null;
  personalized_greeting?: string | null;
  invitation_status: InvitationStatus;
  rsvp_status: RSVPStatus;
  rsvp_token: string;
  sent_at?: string | null;
  created_at: string;
  updated_at?: string | null;
}

export interface MessageTemplate {
  id: string;
  project_id: string;
  name: string;
  language: string;
  message_body: string;
  is_default: boolean;
  created_at: string;
}

export interface RSVPStats {
  total_invited: number;
  confirmed_guests: number;
  declined_guests: number;
  pending_responses: number;
  total_expected_attendees: number;
}

export interface RSVPEntry {
  id: string;
  project_id: string;
  guest_id?: string | null;
  guest_name: string;
  response: 'yes' | 'no';
  attendee_count: number;
  message?: string | null;
  created_at: string;
}

export interface PublishResponse {
  project_id: string;
  publish_slug: string;
  is_published: boolean;
  publishing_status?: string;
  published_version?: number;
  published_at?: string | null;
  last_published_update_at?: string | null;
  hosting_provider?: string;
  public_base_url?: string | null;
  public_url?: string | null;
  local_preview_path: string;
  hosting_configured: boolean;
  noindex?: boolean;
  og_image_url?: string | null;
}

export interface PublishStatusData {
  project_id: string;
  title: string;
  template_id: string;
  publish_slug?: string | null;
  is_published: boolean;
  publishing_status: string;
  published_version: number;
  published_at?: string | null;
  last_published_update_at?: string | null;
  hosting_provider: string;
  public_base_url?: string | null;
  public_url?: string | null;
  local_preview_path?: string | null;
  hosting_configured: boolean;
  noindex: boolean;
  og_image_url?: string | null;
  use_root_url: boolean;
}

export interface PublicInviteData {
  project: Project;
  events: Event[];
  guest_name?: string | null;
  personalized_greeting?: string | null;
  rsvp_status?: string | null;
}

export interface WizardFormData {
  // Step 1: Couple details
  bride_name: string;
  groom_name: string;
  bride_photo?: File;
  groom_photo?: File;
  couple_photo?: File;

  // Step 2: Family details
  bride_family_names: string;
  groom_family_names: string;
  invitation_message: string;

  // Step 3: Wedding details
  wedding_date: string;
  wedding_time: string;
  venue_name: string;
  venue_address: string;

  // Step 4: Events
  events: EventFormData[];

  // Step 5: Design
  template_id: string;
  language: 'hindi' | 'english' | 'bilingual';
  music_id?: string;
  primary_color?: string;
  secondary_color?: string;
}

export interface EventFormData {
  id?: string;
  name: string;
  event_date: string;
  event_time: string;
  venue: string;
  photo?: File;
  sort_order: number;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}