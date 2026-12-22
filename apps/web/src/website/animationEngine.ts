import type { AnimationSettings, AnimationIntensity, AnimationSpeed } from '@/types';
import { INTENSITY_MODIFIERS, SPEED_MODIFIERS } from './defaults';

interface AnimationEngineOptions {
  root: HTMLElement;
  animations: AnimationSettings;
  intensity: AnimationIntensity;
  speed: AnimationSpeed;
  reducedMotion: boolean;
  onComplete?: () => void;
}

interface ElementAnimationConfig {
  selector: string;
  animation: string;
  delay: number;
  duration: number;
  stagger: number;
  easing: string;
}

const ANIMATION_VARIANTS: Record<string, ElementAnimationConfig> = {
  fadeIn: { selector: '', animation: 'rvFadeIn', delay: 0, duration: 0.6, stagger: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  fadeUp: { selector: '', animation: 'rvFadeUp', delay: 0, duration: 0.7, stagger: 0.08, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  fadeDown: { selector: '', animation: 'rvFadeDown', delay: 0, duration: 0.7, stagger: 0.08, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  slideInLeft: { selector: '', animation: 'rvSlideInLeft', delay: 0, duration: 0.7, stagger: 0.1, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  slideInRight: { selector: '', animation: 'rvSlideInRight', delay: 0, duration: 0.7, stagger: 0.1, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  scaleIn: { selector: '', animation: 'rvScaleIn', delay: 0, duration: 0.6, stagger: 0.06, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  blurReveal: { selector: '', animation: 'rvBlurReveal', delay: 0, duration: 0.8, stagger: 0.1, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  clipReveal: { selector: '', animation: 'rvClipReveal', delay: 0, duration: 0.9, stagger: 0.12, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  staggerChildren: { selector: '', animation: 'rvFadeUp', delay: 0, duration: 0.6, stagger: 0.12, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  drawLine: { selector: 'svg path', animation: 'rvDrawLine', delay: 0, duration: 1.2, stagger: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  float: { selector: '', animation: 'rvFloat', delay: 0, duration: 3, stagger: 0, easing: 'ease-in-out' },
  rotateIn: { selector: '', animation: 'rvRotateIn', delay: 0, duration: 0.8, stagger: 0.1, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  parallax: { selector: '', animation: 'rvParallax', delay: 0, duration: 20, stagger: 0, easing: 'linear' },
  goldShimmer: { selector: '', animation: 'rvGoldShimmer', delay: 0, duration: 2, stagger: 0, easing: 'linear' },
  flipDigit: { selector: '', animation: 'rvFlipDigit', delay: 0, duration: 0.45, stagger: 0.05, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
};

function getModifiedDuration(baseDuration: number, intensity: AnimationIntensity, speed: AnimationSpeed): number {
  const intensityMod = INTENSITY_MODIFIERS[intensity];
  const speedMod = SPEED_MODIFIERS[speed];
  return baseDuration * intensityMod.duration * speedMod.duration;
}

export function generateAnimationStylesheet(_animations: AnimationSettings, _intensity: AnimationIntensity, _speed: AnimationSpeed): string {
  // Duration and stagger are computed but keyframes don't use dynamic values
  // They are applied via inline styles in applyAnimationsToElement
  return `
    @keyframes rvFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes rvFadeUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes rvFadeDown { from { opacity: 0; transform: translateY(-30px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes rvSlideInLeft { from { opacity: 0; transform: translateX(-40px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes rvSlideInRight { from { opacity: 0; transform: translateX(40px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes rvScaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
    @keyframes rvBlurReveal { from { opacity: 0; filter: blur(10px); } to { opacity: 1; filter: blur(0); } }
    @keyframes rvClipReveal { from { opacity: 0; clip-path: inset(100% 0 0 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }
    @keyframes rvDrawLine { from { stroke-dashoffset: var(--line-length, 100); } to { stroke-dashoffset: 0; } }
    @keyframes rvFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    @keyframes rvRotateIn { from { opacity: 0; transform: rotate(-180deg) scale(0.5); } to { opacity: 1; transform: rotate(0) scale(1); } }
    @keyframes rvParallax { from { transform: translateY(0); } to { transform: translateY(-20px); } }
    @keyframes rvGoldShimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    @keyframes rvPetalFall {
      0% { transform: translate3d(0, -12px, 0) rotate(0deg); opacity: 0; }
      15% { opacity: 0.75; }
      85% { opacity: 0.65; }
      100% { transform: translate3d(26px, 140px, 0) rotate(220deg); opacity: 0; }
    }
    @keyframes rvFlipDigit {
      0% { transform: perspective(360px) rotateX(-75deg); opacity: 0.45; }
      100% { transform: perspective(360px) rotateX(0deg); opacity: 1; }
    }
    @keyframes rvPulseGlow {
      0% { transform: scale(1); text-shadow: none; }
      45% { transform: scale(1.08); text-shadow: 0 0 14px rgba(212,175,55,0.75); }
      100% { transform: scale(1); text-shadow: none; }
    }
    @keyframes rvBorderPulse {
      0%, 100% { box-shadow: 0 4px 16px rgba(212,175,55,0.16); }
      50% { box-shadow: 0 8px 28px rgba(212,175,55,0.45), 0 0 0 2px rgba(212,175,55,0.35); }
    }

    /* ===== Opening Gates — data-gate ===== */
    @keyframes rvDoorsOpenLeft {
      0% { transform: perspective(1200px) rotateY(0deg); opacity: 1; }
      100% { transform: perspective(1200px) rotateY(-110deg); opacity: 0; }
    }
    @keyframes rvDoorsOpenRight {
      0% { transform: perspective(1200px) rotateY(0deg); opacity: 1; }
      100% { transform: perspective(1200px) rotateY(110deg); opacity: 0; }
    }
    @keyframes rvCurtainPartLeft {
      0% { transform: translateX(0); opacity: 1; }
      100% { transform: translateX(-105%); opacity: 0; }
    }
    @keyframes rvCurtainPartRight {
      0% { transform: translateX(0); opacity: 1; }
      100% { transform: translateX(105%); opacity: 0; }
    }
    @keyframes rvArchBloom {
      0% { transform: scaleY(0) scaleX(0.3); opacity: 0; transform-origin: bottom center; }
      40% { transform: scaleY(1.05) scaleX(0.95); opacity: 0.9; transform-origin: bottom center; }
      100% { transform: scaleY(1) scaleX(1); opacity: 1; transform-origin: bottom center; }
    }
    @keyframes rvDustFloat {
      0%, 100% { transform: translateY(0) translateX(0); opacity: 0.4; }
      50% { transform: translateY(-40px) translateX(20px); opacity: 0.8; }
    }
    @keyframes rvLotusUnfold {
      0% { transform: scale(0) rotate(-45deg); opacity: 0; }
      60% { transform: scale(1.1) rotate(10deg); opacity: 0.9; }
      100% { transform: scale(1) rotate(0deg); opacity: 1; }
    }
    @keyframes rvPearlsPull {
      0% { transform: translateY(100%); opacity: 1; }
      100% { transform: translateY(-10%); opacity: 0; }
    }
    @keyframes rvWaxBreak {
      0% { transform: scale(1) rotate(0); opacity: 1; }
      50% { transform: scale(1.15) rotate(12deg); opacity: 1; }
      100% { transform: scale(0.85) rotate(-8deg); opacity: 0; }
    }
    @keyframes rvEnvelopeOpen {
      0% { transform: translateY(0) rotateX(0); }
      100% { transform: translateY(-60px) rotateX(60deg); opacity: 0; }
    }

    /* ===== Hero Entrance — data-hero-anim ===== */
    @keyframes rvHeroBgZoom {
      0% { transform: scale(1.06); opacity: 0.95; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes rvHeroFrameRise {
      0% { transform: translateY(40px) scale(0.95); opacity: 0; filter: drop-shadow(0 20px 40px rgba(0,0,0,0.3)); }
      100% { transform: translateY(0) scale(1); opacity: 1; filter: drop-shadow(0 0 30px rgba(197, 160, 89, 0.35)); }
    }
    @keyframes rvHeroTextFade {
      0% { opacity: 0; transform: translateY(12px); }
      100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes rvHeroNamesReveal {
      0% { opacity: 0; transform: translateY(10px) scale(0.95); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); }
      50% { filter: drop-shadow(0 0 12px rgba(197, 160, 89, 0.6)); }
      100% { opacity: 1; transform: translateY(0) scale(1); filter: drop-shadow(0 0 0 rgba(0,0,0,0)); }
    }
    @keyframes rvHeroDetailsSlide {
      0% { opacity: 0; transform: translateX(-16px); }
      100% { opacity: 1; transform: translateX(0); }
    }
    @keyframes rvHeroCtaPop {
      0% { opacity: 0; transform: scale(0.85); }
      80% { transform: scale(1.05); }
      100% { opacity: 1; transform: scale(1); }
    }

    /* ===== Card Reveal Styles — data-card-reveal ===== */
    @keyframes rvCard3dFlip {
      0% { transform: perspective(900px) rotateY(-95deg); opacity: 0; }
      100% { transform: perspective(900px) rotateY(0deg); opacity: 1; }
    }
    @keyframes rvCardCurtainSplit {
      0% { clip-path: inset(0 50% 0 50%); opacity: 0; }
      100% { clip-path: inset(0 0 0 0); opacity: 1; }
    }
    @keyframes rvCardWaxPop {
      0% { transform: scale(1.18); filter: blur(4px); opacity: 0; }
      100% { transform: scale(1); filter: blur(0); opacity: 1; }
    }
    @keyframes rvCardScrollUnroll {
      0% { transform: scaleY(0); opacity: 0; }
      100% { transform: scaleY(1); opacity: 1; }
    }
    @keyframes rvCardVelvetSlide {
      0% { transform: translateX(-108%); opacity: 0; }
      100% { transform: translateX(0); opacity: 1; }
    }
    @keyframes rvCardLotusBloom {
      0% { transform: scale(0) rotate(-20deg); opacity: 0; }
      60% { transform: scale(1.08) rotate(5deg); opacity: 0.95; }
      100% { transform: scale(1) rotate(0deg); opacity: 1; }
    }

    /* ===== Ambient Particles — data-particles ===== */
    @keyframes rvParticleFloat {
      0% { transform: translateY(0) translateX(0) rotateX(0) rotateY(0) rotateZ(0); opacity: 0; }
      10% { opacity: 0.9; }
      50% { transform: translateY(-40px) translateX(15px) rotateX(20deg) rotateY(15deg) rotateZ(90deg); opacity: 0.6; }
      90% { opacity: 0.9; }
      100% { transform: translateY(-120px) translateX(-15px) rotateX(-20deg) rotateY(-15deg) rotateZ(-90deg); opacity: 0; }
    }

    /* ===== Card Accent Effects — data-accent ===== */
    @keyframes rvGoldSheen {
      0% { transform: translateX(-120%); }
      40%, 60% { transform: translateX(120%); }
      100% { transform: translateX(-120%); }
    }

    /* ===== Background Ambience — data-ambience ===== */
    @keyframes rvAmbienceBreathe {
      0%, 100% { transform: scale(1); opacity: 0.25; }
      50% { transform: scale(1.15); opacity: 0.55; }
    }

    /* ===== Section Transitions — data-section-trans ===== */
    @keyframes rvSecPulseRoyal {
      0% { opacity: 0; transform: scaleX(0); background: linear-gradient(90deg, rgba(15,76,92,0.38), rgba(197,160,89,0.35), rgba(15,76,92,0.38)); }
      35% { opacity: 0.85; transform: scaleX(1); }
      100% { opacity: 0; transform: scaleX(1.05); }
    }
    @keyframes rvSecPulseMarigold {
      0% { opacity: 0; transform: scaleX(0); background: linear-gradient(90deg, transparent, rgba(245,130,32,0.42), transparent); }
      35% { opacity: 0.85; transform: scaleX(1); }
      100% { opacity: 0; transform: scaleX(1.05); }
    }

    /* ===== Countdown Tick — data-countdown-anim ===== */
    @keyframes rvCdMarigold {
      0% { transform: scale(0.8); opacity: 0.5; filter: hue-rotate(0deg); }
      100% { transform: scale(1); opacity: 1; filter: hue-rotate(360deg); }
    }
  `;
}

export function applyAnimationsToElement(
  element: HTMLElement,
  variant: keyof typeof ANIMATION_VARIANTS,
  index: number,
  intensity: AnimationIntensity,
  speed: AnimationSpeed,
  options: { delay?: number; duration?: number; stagger?: number } = {}
): void {
  const config = ANIMATION_VARIANTS[variant];
  if (!config) return;

  const delay = (options.delay ?? 0) + index * (options.stagger ?? config.stagger);
  const duration = options.duration ?? getModifiedDuration(config.duration, intensity, speed);

  element.style.animation = `${config.animation} ${duration}s ${config.easing} ${delay}s forwards`;
  element.style.opacity = '0';
}

export function observeAndAnimate(
  root: HTMLElement,
  selector: string,
  variant: keyof typeof ANIMATION_VARIANTS,
  intensity: AnimationIntensity,
  speed: AnimationSpeed,
  options: { stagger?: number; threshold?: number; once?: boolean } = {}
): IntersectionObserver | null {
  if (typeof window === 'undefined') return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    root.querySelectorAll(selector).forEach((el) => {
      (el as HTMLElement).style.opacity = '1';
      (el as HTMLElement).style.transform = 'none';
    });
    return null;
  }

  const elements = Array.from(root.querySelectorAll(selector)) as HTMLElement[];
  if (elements.length === 0) return null;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const index = elements.indexOf(entry.target as HTMLElement);
          applyAnimationsToElement(
            entry.target as HTMLElement,
            variant,
            index,
            intensity,
            speed,
            { stagger: options.stagger }
          );
          if (options.once !== false) {
            observer.unobserve(entry.target);
          }
        }
      });
    },
    { threshold: options.threshold ?? 0.1, rootMargin: '0px 0px -50px 0px' }
  );

  elements.forEach((el) => observer.observe(el));
  return observer;
}

export function replayAnimations(root: HTMLElement, _intensity: AnimationIntensity, _speed: AnimationSpeed): void {
  const animatedElements = root.querySelectorAll('[style*="animation"]') as NodeListOf<HTMLElement>;
  animatedElements.forEach((el) => {
    el.style.animation = 'none';
    el.style.opacity = '0';
    el.offsetHeight;
    const animationValue = el.style.getPropertyValue('animation');
    if (animationValue) {
      el.style.animation = animationValue;
    }
  });
}

export function resetAnimations(root: HTMLElement): void {
  const animatedElements = root.querySelectorAll('[style*="animation"], [style*="opacity"]') as NodeListOf<HTMLElement>;
  animatedElements.forEach((el) => {
    el.style.animation = '';
    el.style.opacity = '';
    if (!el.hasAttribute('data-rv-drag')) {
      el.style.transform = '';
    }
  });
}

export function injectAnimationStylesheet(stylesheet: string, id: string = 'rv-animation-styles'): void {
  if (typeof document === 'undefined') return;

  let styleEl = document.getElementById(id) as HTMLStyleElement;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = id;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = stylesheet;
}

export function removeAnimationStylesheet(id: string = 'rv-animation-styles'): void {
  if (typeof document === 'undefined') return;
  const styleEl = document.getElementById(id);
  if (styleEl) styleEl.remove();
}

export function createAnimationEngine(options: AnimationEngineOptions): {
  observers: IntersectionObserver[];
  replay: () => void;
  reset: () => void;
  destroy: () => void;
} {
  const { root, animations, intensity, speed, reducedMotion, onComplete: _onComplete } = options;

  if (reducedMotion) {
    return {
      observers: [],
      replay: () => {},
      reset: () => {},
      destroy: () => {},
    };
  }

  const stylesheet = generateAnimationStylesheet(animations, intensity, speed);
  injectAnimationStylesheet(stylesheet);

  const observers: IntersectionObserver[] = [];

  const sectionSelectors: Record<string, { selector: string; variant: keyof typeof ANIMATION_VARIANTS }[]> = {
    hero: [
      { selector: '[data-rv-drag="hero-blessing"]', variant: 'fadeUp' },
      { selector: '[data-rv-drag="hero-location"]', variant: 'fadeUp' },
      { selector: '[data-rv-drag="hero-garland"]', variant: 'drawLine' },
      { selector: '[data-rv-drag="hero-groom-arch"]', variant: 'scaleIn' },
      { selector: '[data-rv-drag="hero-bride-arch"]', variant: 'scaleIn' },
      { selector: '[data-rv-drag="hero-crest"]', variant: 'rotateIn' },
      { selector: '[data-rv-drag="hero-names"]', variant: 'fadeUp' },
      { selector: '[data-rv-drag="hero-date"]', variant: 'fadeUp' },
      { selector: '[data-rv-drag="hero-venue"]', variant: 'fadeUp' },
    ],
    blessings: [
      { selector: '[data-rv-section="blessings"] h2', variant: 'fadeUp' },
      { selector: '[data-rv-section="blessings"] .rv-hindi', variant: 'drawLine' },
      { selector: '[data-rv-section="blessings"] .rv-crest', variant: 'rotateIn' },
    ],
    couple: [
      { selector: '[data-rv-section="couple"] .rv-portrait', variant: 'scaleIn' },
      { selector: '[data-rv-section="couple"] h3', variant: 'fadeUp' },
      { selector: '[data-rv-section="couple"] p', variant: 'fadeUp' },
    ],
    events: [
      { selector: '[data-rv-section="events"] .rv-event-card', variant: 'fadeUp' },
      { selector: '[data-rv-section="events"] .rv-event-img', variant: 'scaleIn' },
    ],
    venue: [
      { selector: '[data-rv-section="venue"] h2', variant: 'fadeUp' },
      { selector: '[data-rv-section="venue"] .rv-card-box', variant: 'scaleIn' },
    ],
    countdown: [
      { selector: '[data-rv-section="countdown"] .rv-cd-box', variant: 'scaleIn' },
      { selector: '[data-rv-section="countdown"] .rv-cd-box span', variant: 'flipDigit' },
    ],
    moments: [
      { selector: '[data-rv-section="moments"] .ud-polaroid', variant: 'scaleIn' },
      { selector: '[data-rv-section="moments"] .ud-polaroid-cap', variant: 'fadeUp' },
    ],
    family: [
      { selector: '[data-rv-section="family"] .rv-card-box', variant: 'slideInLeft' },
      { selector: '[data-rv-section="family"] .rv-family-names', variant: 'fadeUp' },
    ],
    footer: [
      { selector: '[data-rv-section="footer"] h2', variant: 'fadeUp' },
      { selector: '[data-rv-section="footer"] .rv-couple-sm', variant: 'scaleIn' },
    ],
  };

  Object.entries(sectionSelectors).forEach(([_sectionId, selectors]) => {
    selectors.forEach(({ selector, variant }) => {
      const observer = observeAndAnimate(root, selector, variant, intensity, speed, { once: true });
      if (observer) observers.push(observer);
    });
  });

  return {
    observers,
    replay: () => replayAnimations(root, intensity, speed),
    reset: () => {
      resetAnimations(root);
      removeAnimationStylesheet();
    },
    destroy: () => {
      observers.forEach((obs) => obs.disconnect());
      removeAnimationStylesheet();
    },
  };
}