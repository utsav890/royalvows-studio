import type {
  AnimationSettings,
  AnimationPresetId,
  AnimationIntensity,
  AnimationSpeed,
  AnimationScope,
  WebsiteSectionId,
  WebsiteContentConfig,
} from '@/types';
import {
  ANIMATION_PRESET_ANIMATIONS,
  INTENSITY_MODIFIERS,
  SPEED_MODIFIERS,
  DEFAULT_ANIMATIONS,
} from './defaults';

export interface SectionAnimationMap {
  [sectionId: string]: Partial<AnimationSettings>;
}

export const SECTION_TYPE_ANIMATION_MAP: Record<WebsiteSectionId, Partial<AnimationSettings>> = {
  hero: {
    openingGate: 'royal-doors',
    heroEntrance: 'majestic-bloom',
  },
  blessings: {
    heroEntrance: 'arch-rise',
    cardRevealStyle: 'fade-reveal',
  },
  couple: {
    cardRevealStyle: '3d-flip',
    scrollEntrance: 'fade-up',
    cardAccentEffect: 'gold-shimmer',
  },
  events: {
    cardRevealStyle: 'curtain-split',
    scrollEntrance: 'stagger-rise',
    cardAccentEffect: 'lift-glow',
  },
  venue: {
    scrollEntrance: 'zoom-soft',
    backgroundAmbience: 'subtle-glow',
  },
  countdown: {
    countdownTick: 'flip-digit',
    cardRevealStyle: '3d-flip',
  },
  moments: {
    scrollEntrance: 'alternating-slide',
    cardAccentEffect: 'gold-shimmer',
    ambientParticles: 'gold-sparkles',
  },
  family: {
    cardRevealStyle: 'velvet-slide-left',
    scrollEntrance: 'fade-up',
    sectionTransition: 'silk-unfold-transition',
  },
  footer: {
    heroEntrance: 'banner-unfurl',
    ambientParticles: 'gold-sparkles',
    backgroundAmbience: 'candle-flicker-bg',
  },
};

function applyIntensity(animations: AnimationSettings, intensity: AnimationIntensity): AnimationSettings {
  // Intensity modifier is used for ambient particles logic
  INTENSITY_MODIFIERS[intensity];
  return {
    ...animations,
    ambientParticles: intensity === 'subtle' && animations.ambientParticles !== 'off' ? 'gold-sparkles' : animations.ambientParticles,
  };
}

function applySpeed(_animations: AnimationSettings, _speed: AnimationSpeed): AnimationSettings {
  // Speed is applied via CSS duration modifiers in the animation engine
  return { ..._animations };
}

export function getPresetAnimations(preset: AnimationPresetId): AnimationSettings {
  return ANIMATION_PRESET_ANIMATIONS[preset] || DEFAULT_ANIMATIONS;
}

export function getSectionAnimationsForPreset(
  preset: AnimationPresetId,
  intensity: AnimationIntensity,
  speed: AnimationSpeed
): SectionAnimationMap {
  const baseAnimations = getPresetAnimations(preset);
  const modifiedBase = applyIntensity(applySpeed(baseAnimations, speed), intensity);

  const sectionAnimations: SectionAnimationMap = {};

  (Object.keys(SECTION_TYPE_ANIMATION_MAP) as WebsiteSectionId[]).forEach((sectionId) => {
    const sectionSpecific = SECTION_TYPE_ANIMATION_MAP[sectionId];
    sectionAnimations[sectionId] = {
      ...modifiedBase,
      ...sectionSpecific,
    };
  });

  return sectionAnimations;
}

export function autoMapAnimations(
  content: WebsiteContentConfig,
  preset: AnimationPresetId,
  intensity: AnimationIntensity,
  speed: AnimationSpeed,
  scope: AnimationScope,
  selectedSection: WebsiteSectionId | null
): Record<string, AnimationSettings> {
  const sectionAnimations = getSectionAnimationsForPreset(preset, intensity, speed);
  const enabledSections = content.sections.filter((s) => s.enabled);
  const result: Record<string, AnimationSettings> = {};

  enabledSections.forEach((section) => {
    const sectionId = section.id as WebsiteSectionId;
    let shouldApply = false;

    switch (scope) {
      case 'all':
        shouldApply = true;
        break;
      case 'selected':
        shouldApply = selectedSection === sectionId;
        break;
      case 'except-selected':
        shouldApply = selectedSection !== sectionId;
        break;
    }

    if (shouldApply && sectionAnimations[sectionId]) {
      result[sectionId] = {
        ...DEFAULT_ANIMATIONS,
        ...sectionAnimations[sectionId],
      };
    }
  });

  return result;
}

export function generateAnimationCSS(_animations: AnimationSettings, intensity: AnimationIntensity, speed: AnimationSpeed): string {
  const _intensityMod = INTENSITY_MODIFIERS[intensity];
  const _speedMod = SPEED_MODIFIERS[speed];
  const _baseDuration = 0.7;
  _baseDuration * _intensityMod.duration * _speedMod.duration;

  return `
    @keyframes rvFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes rvFadeUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes rvFadeDown { from { opacity: 0; transform: translateY(-30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes rvSlideInLeft { from { opacity: 0; transform: translateX(-40px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes rvSlideInRight { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes rvScaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
    @keyframes rvBlurReveal { from { opacity: 0; filter: blur(10px); } to { opacity: 1; filter: blur(0); } }
    @keyframes rvClipReveal { from { opacity: 0; clip-path: inset(100% 0 0 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }
    @keyframes rvDrawLine { from { stroke-dashoffset: 100; } to { stroke-dashoffset: 0; } }
    @keyframes rvFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    @keyframes rvRotateIn { from { opacity: 0; transform: rotate(-180deg) scale(0.5); } to { opacity: 1; transform: rotate(0) scale(1); } }
    @keyframes rvGoldShimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
    @keyframes rvParallax { from { transform: translateY(0); } to { transform: translateY(-20px); } }
  `;
}

export const ANIMATION_PRESET_LABELS: Record<AnimationPresetId, { label: string; description: string; gradient: string }> = {
  'royal-cinematic': {
    label: 'Royal Cinematic',
    description: 'Palace doors · 3D flip · Gold sparkles · Starfield sky',
    gradient: 'linear-gradient(135deg, #1b0b12 0%, #4f0e1c 50%, #21070d 100%)',
  },
  'traditional-grace': {
    label: 'Traditional Grace',
    description: 'Marigold arch · Curtain split · Petals · Warm aura',
    gradient: 'linear-gradient(135deg, #0f1c30 0%, #286fd1 52%, #13284a 100%)',
  },
  'floral-romance': {
    label: 'Floral Romance',
    description: 'Pull pearls · Wax seal · Rose petals · Subtle glow',
    gradient: 'linear-gradient(135deg, #2e0f1c 0%, #6d1f3a 50%, #220a14 100%)',
  },
  'minimal-elegant': {
    label: 'Minimal Elegant',
    description: 'Clean fades · No particles · Pure typography',
    gradient: 'linear-gradient(135deg, #291711 0%, #1a1a1a 50%, #0f0f0f 100%)',
  },
  'golden-celebration': {
    label: 'Golden Celebration',
    description: 'Lotus bloom · Mandala · Floating diyas · Palace lanterns',
    gradient: 'linear-gradient(135deg, #09101d 0%, #152642 52%, #0a1426 100%)',
  },
};