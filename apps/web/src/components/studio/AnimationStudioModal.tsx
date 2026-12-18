import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Wand2,
  RotateCcw,
  Play,
  Pause,
  RefreshCw,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Target,
  Layers,
  Minus,
  Plus,
  Check,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AnimationSettings,
  AnimationPresetId,
  AnimationIntensity,
  AnimationSpeed,
  AnimationScope,
  AnimationStudioConfig,
  DecorativeEffectId,
  OpeningGateStyle,
  Project,
  ScrollEntranceStyle,
  SectionTransitionStyle,
  TextAnimationStyle,
  WebsiteContentConfig,
  WebsiteThemeConfig,
  WebsiteSectionId,
} from '@/types';
import {
  ANIMATION_PRESET_LABELS,
  autoMapAnimations,
  getPresetAnimations,
} from '@/website/animationPresets';
import { createAnimationEngine } from '@/website/animationEngine';
import { DEFAULT_ANIMATION_STUDIO_CONFIG } from '@/website/defaults';

interface AnimationStudioModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  selectedSection: WebsiteSectionId | null;
  onApplyAnimations: (animations: AnimationSettings, studioConfig: AnimationStudioConfig) => void;
  onPreviewAnimation: () => void;
  onReplayAnimation: () => void;
  onResetAnimations: () => void;
  previewRootRef: React.RefObject<HTMLDivElement>;
}

const OPENING_STYLES: { value: OpeningGateStyle; label: string }[] = [
  { value: 'wax-envelope', label: 'Royal Envelope Opening' },
  { value: 'royal-doors', label: 'Palace Doors Opening' },
  { value: 'marigold-arch', label: 'Wedding Curtains Opening' },
  { value: 'lotus-bloom', label: 'Floral Reveal' },
  { value: 'skip', label: 'Simple Cinematic Fade' },
];

const DECORATIVE_EFFECTS: { id: DecorativeEffectId; label: string }[] = [
  { id: 'gold-particles', label: 'Floating Gold Particles' },
  { id: 'rose-petals', label: 'Rose Petals' },
  { id: 'marigold-petals', label: 'Marigold Petals' },
  { id: 'floating-diyas', label: 'Floating Diyas' },
  { id: 'gold-shimmer', label: 'Gold Shimmer' },
  { id: 'mandala-reveal', label: 'Mandala Reveal' },
  { id: 'floral-corners', label: 'Floral Corners' },
  { id: 'light-rays', label: 'Background Light Rays' },
];

const TEXT_ANIMATIONS: { value: TextAnimationStyle; label: string }[] = [
  { value: 'char-reveal', label: 'Character-by-Character' },
  { value: 'word-reveal', label: 'Word-by-Word' },
  { value: 'fade-in', label: 'Fade In' },
  { value: 'slide-in', label: 'Slide In' },
  { value: 'typewriter', label: 'Typewriter' },
  { value: 'blur-reveal', label: 'Blur Reveal' },
  { value: 'scale-reveal', label: 'Scale Reveal' },
  { value: 'svg-draw', label: 'SVG Ornamental Draw' },
];

const SECTION_CONTROL_LIST: { id: string; label: string }[] = [
  { id: 'opening', label: 'Opening' },
  { id: 'hero', label: 'Hero' },
  { id: 'blessings', label: 'Blessing' },
  { id: 'couple', label: 'Couple' },
  { id: 'events', label: 'Events' },
  { id: 'venue', label: 'Venue' },
  { id: 'countdown', label: 'Countdown' },
  { id: 'family', label: 'Family' },
  { id: 'footer', label: 'Closing' },
];

const INTENSITY_OPTIONS: { value: AnimationIntensity; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'subtle', label: 'Subtle', icon: <Minus className="w-4 h-4" />, description: 'Gentle motion' },
  { value: 'balanced', label: 'Balanced', icon: <SlidersHorizontal className="w-4 h-4" />, description: 'Default elegant' },
  { value: 'cinematic', label: 'Cinematic', icon: <Plus className="w-4 h-4" />, description: 'Rich & dramatic' },
];

const SPEED_OPTIONS: { value: AnimationSpeed; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'slow', label: 'Slow', icon: <Minus className="w-4 h-4" />, description: '1.5x graceful' },
  { value: 'normal', label: 'Normal', icon: <Target className="w-4 h-4" />, description: 'Standard pace' },
  { value: 'fast', label: 'Fast', icon: <Plus className="w-4 h-4" />, description: '0.7x snappy' },
];

const SCOPE_OPTIONS: { value: AnimationScope; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'all', label: 'Entire Invitation', icon: <Layers className="w-4 h-4" />, description: 'All sections' },
  { value: 'selected', label: 'Selected Section', icon: <Target className="w-4 h-4" />, description: 'Current only' },
  { value: 'except-selected', label: 'Except Selected', icon: <Minus className="w-4 h-4" />, description: 'Skip current' },
];

type AdvancedSubTab = 'opening' | 'effects' | 'text' | 'sections' | 'timing';

export function AnimationStudioModal({
  open,
  onClose,
  project,
  theme,
  content,
  selectedSection,
  onApplyAnimations,
  onPreviewAnimation,
  onReplayAnimation,
  onResetAnimations,
  previewRootRef,
}: AnimationStudioModalProps) {
  const [studioConfig, setStudioConfig] = useState<AnimationStudioConfig>({
    ...DEFAULT_ANIMATION_STUDIO_CONFIG,
    ...(content.animationStudio || {}),
  });
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isAutoAnimating, setIsAutoAnimating] = useState(false);
  const [activePreset, setActivePreset] = useState<AnimationPresetId>(studioConfig.preset || 'royal-cinematic');
  const [previewEngine, setPreviewEngine] = useState<ReturnType<typeof createAnimationEngine> | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advTab, setAdvTab] = useState<AdvancedSubTab>('opening');
  const [openingReplayNonce, setOpeningReplayNonce] = useState(0);
  const [openingOpened, setOpeningOpened] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollStageRef = useRef<HTMLDivElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (open && content.animationStudio) {
      const safePreset =
        content.animationStudio.preset && ANIMATION_PRESET_LABELS[content.animationStudio.preset]
          ? content.animationStudio.preset
          : 'royal-cinematic';
      setStudioConfig({ ...DEFAULT_ANIMATION_STUDIO_CONFIG, ...content.animationStudio, preset: safePreset });
      setActivePreset(safePreset);
    } else if (open) {
      setStudioConfig(DEFAULT_ANIMATION_STUDIO_CONFIG);
      setActivePreset('royal-cinematic');
    }
  }, [open, content.animationStudio]);

  useEffect(() => {
    if (!open) return;
    setOpeningOpened(false);
    const t = window.setTimeout(() => setOpeningOpened(true), 700);
    return () => window.clearTimeout(t);
  }, [open, openingReplayNonce, studioConfig.openingStyle]);

  useEffect(() => {
    if (!open) return;
    if (content.musicUrl && !audioRef.current) {
      audioRef.current = new Audio(content.musicUrl);
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
    }
    return () => {
      if (audioRef.current) audioRef.current.pause();
    };
  }, [open, content.musicUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.3;
    }
  }, [content.musicUrl]);

  useEffect(() => {
    if (!open || !isPreviewing) return;

    if (audioRef.current && !isMuted) {
      audioRef.current.play().catch(() => undefined);
    }

    if (previewRootRef.current) {
      const engine = createAnimationEngine({
        root: previewRootRef.current,
        animations: getPresetAnimations(activePreset),
        intensity: studioConfig.intensity,
        speed: studioConfig.speed,
        reducedMotion: studioConfig.reducedMotion,
      });
      setPreviewEngine(engine);
    }
  }, [isPreviewing, activePreset, studioConfig.intensity, studioConfig.speed, studioConfig.reducedMotion, open]);

  useEffect(() => {
    return () => {
      if (previewEngine) previewEngine.destroy();
    };
  }, [previewEngine]);

  const buildMergedAnimations = (): AnimationSettings => {
    const base = getPresetAnimations(activePreset);
    const effects = studioConfig.decorativeEffects || [];
    const mappedParticles = effects.includes('marigold-petals')
      ? 'marigold-petals'
      : effects.includes('rose-petals')
        ? 'rose-petals'
        : effects.includes('floating-diyas')
          ? 'diya-lights'
          : effects.includes('gold-particles')
            ? 'gold-sparkles'
            : base.ambientParticles;
    return {
      ...base,
      openingGate: studioConfig.openingStyle || base.openingGate,
      ambientParticles: mappedParticles,
      cardAccentEffect: effects.includes('gold-shimmer') ? 'gold-shimmer' : base.cardAccentEffect,
      sectionTransition: studioConfig.transitionStyle || base.sectionTransition,
      scrollEntrance: studioConfig.scrollRevealStyle || base.scrollEntrance,
    };
  };

  const handleAutoAnimate = async () => {
    setIsAutoAnimating(true);
    await new Promise((resolve) => setTimeout(resolve, 450));

    const sectionAnimations = autoMapAnimations(
      content,
      activePreset,
      studioConfig.intensity,
      studioConfig.speed,
      studioConfig.scope,
      selectedSection
    );

    const mergedAnimations = buildMergedAnimations();
    const newStudioConfig: AnimationStudioConfig = {
      ...studioConfig,
      enabled: true,
      preset: activePreset,
      sectionAnimations,
      lastAutoAnimated: new Date().toISOString(),
    };

    onApplyAnimations(mergedAnimations, newStudioConfig);
    setStudioConfig(newStudioConfig);
    setIsAutoAnimating(false);
    setIsPreviewing(true);
    setOpeningReplayNonce((n) => n + 1);
    onPreviewAnimation();
  };

  const handlePreviewToggle = () => {
    setIsPreviewing((p) => {
      const next = !p;
      if (next) onPreviewAnimation();
      else if (audioRef.current) audioRef.current.pause();
      return next;
    });
  };

  const handleReplay = () => {
    if (scrollStageRef.current) scrollStageRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    setOpeningReplayNonce((n) => n + 1);
    setIsPreviewing(true);
    if (previewEngine) previewEngine.replay();
    onReplayAnimation();
  };

  const handleReset = () => {
    if (previewEngine) {
      previewEngine.destroy();
      setPreviewEngine(null);
    }
    setIsPreviewing(false);
    setStudioConfig({ ...DEFAULT_ANIMATION_STUDIO_CONFIG, enabled: false });
    setActivePreset('royal-cinematic');
    onResetAnimations();
  };

  const handleApply = () => {
    const mergedAnimations = buildMergedAnimations();
    const newStudioConfig: AnimationStudioConfig = {
      ...studioConfig,
      enabled: true,
      preset: activePreset,
    };
    onApplyAnimations(mergedAnimations, newStudioConfig);
    setStudioConfig(newStudioConfig);
    onClose();
  };

  const toggleEffect = (id: DecorativeEffectId) => {
    setStudioConfig((prev) => {
      const cur = prev.decorativeEffects || [];
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      return { ...prev, decorativeEffects: next };
    });
  };

  const toggleSectionDisabled = (secId: string) => {
    setStudioConfig((prev) => {
      const cur = prev.disabledSections || [];
      const next = cur.includes(secId) ? cur.filter((x) => x !== secId) : [...cur, secId];
      return { ...prev, disabledSections: next };
    });
  };

  const particleCount = useMemo(() => {
    if (studioConfig.reducedMotion) return 0;
    const d = studioConfig.particleDensity || 'medium';
    return d === 'low' ? 4 : d === 'high' ? 12 : 7;
  }, [studioConfig.particleDensity, studioConfig.reducedMotion]);

  if (!open) return null;

  const activePresetMeta = ANIMATION_PRESET_LABELS[activePreset] || ANIMATION_PRESET_LABELS['royal-cinematic'];
  const groomName = project.groom_name || 'Groom';
  const brideName = project.bride_name || 'Bride';
  const groomInitial = groomName.trim().charAt(0) || 'G';
  const brideInitial = brideName.trim().charAt(0) || 'B';
  const groomPhoto =
    content.groomPhotoUrl ||
    (theme.templateId === 'udaipur-blue-city' ? '/assets/templates/udaipur-groom.jpg' : '');
  const bridePhoto =
    content.bridePhotoUrl ||
    (theme.templateId === 'udaipur-blue-city' ? '/assets/templates/udaipur-bride.jpg' : '');
  const effects = studioConfig.decorativeEffects || [];
  const disabledSet = new Set(studioConfig.disabledSections || []);
  const textAnim = studioConfig.textAnimation || 'word-reveal';
  const textDur = studioConfig.textDuration ?? 0.7;
  const textDelay = studioConfig.textDelay ?? 0.1;

  const renderAnimatedText = (text: string) => {
    if (studioConfig.reducedMotion) return text;
    if (textAnim === 'char-reveal') {
      return text.split('').map((ch, idx) => (
        <span
          key={idx}
          style={{
            display: 'inline-block',
            animation: `rvFadeUp ${textDur}s ease ${textDelay + idx * 0.03}s both`,
          }}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ));
    }
    if (textAnim === 'word-reveal') {
      return text.split(' ').map((word, idx) => (
        <span
          key={idx}
          style={{
            display: 'inline-block',
            marginRight: '0.28em',
            animation: `rvFadeUp ${textDur}s ease ${textDelay + idx * 0.08}s both`,
          }}
        >
          {word}
        </span>
      ));
    }
    return (
      <span
        style={{
          display: 'inline-block',
          animation: `${
            textAnim === 'blur-reveal'
              ? 'rvBlurReveal'
              : textAnim === 'scale-reveal'
                ? 'rvScaleIn'
                : textAnim === 'slide-in'
                  ? 'rvSlideInLeft'
                  : 'rvFadeIn'
          } ${textDur}s ease ${textDelay}s both`,
        }}
      >
        {text}
      </span>
    );
  };

  const scrollToPreviewSection = (secId: string) => {
    const el = scrollStageRef.current?.querySelector(`[data-modal-sec="${secId}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Animation Studio"
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      <div className="bg-white rounded-3xl border border-antique-gold-200 max-w-5xl w-full overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-[380px_1fr] max-h-[92vh]">
        {/* Left: Live Scrollable Invitation Preview Stage */}
        <div className="bg-neutral-950 p-4 flex flex-col items-center justify-center relative border-r border-antique-gold-200">
          <div
            className="relative w-full max-w-[340px] aspect-[9/16] rounded-[1.5rem] overflow-hidden shadow-2xl border-2 flex flex-col justify-between text-center select-none"
            style={{
              background: activePresetMeta.gradient,
              borderColor: '#d4af37',
              color: '#faf6ef',
            }}
            ref={previewRootRef}
            data-rv-reduced-motion={studioConfig.reducedMotion ? '1' : undefined}
          >
            {/* Background Light Rays */}
            {!studioConfig.reducedMotion && effects.includes('light-rays') && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-25"
                style={{
                  background:
                    'conic-gradient(from 180deg at 50% 0%, transparent 0deg, rgba(247,229,176,0.45) 22deg, transparent 48deg, rgba(247,229,176,0.3) 74deg, transparent 110deg)',
                }}
              />
            )}

            {/* Floral Corners */}
            {effects.includes('floral-corners') && (
              <div aria-hidden="true" className="absolute inset-2 pointer-events-none border border-[#f3e5c8]/30 rounded-2xl" />
            )}

            {/* Decorative Particles */}
            {!studioConfig.reducedMotion && particleCount > 0 && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden z-10" aria-hidden="true">
                {Array.from({ length: particleCount }).map((_, i) => (
                  <span
                    key={i}
                    className="absolute rounded-full animate-pulse"
                    style={{
                      width: effects.includes('rose-petals') || effects.includes('marigold-petals') ? '7px' : '5px',
                      height: effects.includes('rose-petals') || effects.includes('marigold-petals') ? '7px' : '5px',
                      left: `${(i * 19 + 8) % 92}%`,
                      top: `${(i * 23 + 12) % 88}%`,
                      backgroundColor: effects.includes('rose-petals')
                        ? '#f4a4b8'
                        : effects.includes('marigold-petals')
                          ? '#fbbf24'
                          : '#f7e5b0',
                      opacity: 0.65,
                      animationDuration: `${2.2 + (i % 4) * 0.6}s`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Opening Gate Overlay (replays on openingStyle change or Replay) */}
            {!studioConfig.reducedMotion && studioConfig.openingStyle !== 'skip' && !openingOpened && (
              <div
                key={`gate-${openingReplayNonce}`}
                className="absolute inset-0 z-30 flex items-center justify-center bg-[#2a0710]/95 backdrop-blur-sm transition-opacity duration-700"
              >
                <div className="text-center space-y-2 px-6">
                  <span className="inline-block px-3 py-1 rounded-full border border-[#d4af37] text-[10px] uppercase tracking-[0.25em] text-[#f7e5b0]">
                    {OPENING_STYLES.find((o) => o.value === studioConfig.openingStyle)?.label || 'Opening Gate'}
                  </span>
                  <p className="text-xl font-semibold italic text-[#faf6ef]" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}>
                    {groomName} &amp; {brideName}
                  </p>
                </div>
              </div>
            )}

            {/* Top Header & Animation Progress Bar */}
            <div className="relative z-20 px-4 pt-3 pb-2 bg-black/25 backdrop-blur-sm border-b border-white/10 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f7e5b0] truncate">
                  {activePresetMeta.label}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#f3e5c8]/80">{Math.round(scrollProgress)}%</span>
                  {content.musicUrl && (
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="p-1 rounded-full bg-black/40 hover:bg-black/60 text-[#faf6ef]"
                      title={isMuted ? 'Unmute music' : 'Mute music'}
                    >
                      {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
              <div className="h-1 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{ width: `${Math.max(12, scrollProgress)}%`, backgroundColor: '#d4af37' }}
                />
              </div>
            </div>

            {/* Scrollable Multi-Section Invitation Preview */}
            <div
              ref={scrollStageRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const max = el.scrollHeight - el.clientHeight;
                setScrollProgress(max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 100);
              }}
              className="relative z-10 flex-1 overflow-y-auto px-4 py-4 space-y-5 text-center"
            >
              {/* Hero & Blessing */}
              <div data-modal-sec="hero" data-rv-section="hero" className={`space-y-2.5 ${disabledSet.has('hero') ? 'opacity-60' : ''}`}>
                <div
                  className="w-12 h-12 mx-auto rounded-full border-2 flex items-center justify-center text-lg shadow-lg text-[#f7e5b0]"
                  style={{ borderColor: '#d4af37', backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  ॐ
                </div>
                <p data-rv-drag="hero-blessing" className="text-[11px] tracking-[0.22em] uppercase text-[#f7e5b0]">
                  {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
                </p>
                <h3
                  data-rv-drag="hero-names"
                  key={`names-${openingReplayNonce}-${textAnim}`}
                  className="text-xl font-semibold italic leading-tight text-[#faf6ef]"
                  style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}
                >
                  {renderAnimatedText(`${groomName} & ${brideName}`)}
                </h3>
                <p className="text-xs text-[#f3e5c8]/90">
                  {content.announcement || 'Together with their families, invite you to celebrate their wedding'}
                </p>
              </div>

              {/* Couple Section */}
              <div data-modal-sec="couple" data-rv-section="couple" className="pt-3 border-t border-white/15 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#f7e5b0]">The Couple</p>
                <div className="grid grid-cols-2 gap-3 items-center">
                  <div className="space-y-1">
                    <div
                      data-rv-drag="hero-groom-arch"
                      className="w-20 h-24 mx-auto rounded-t-full overflow-hidden border-2 shadow-md bg-white/10 flex items-center justify-center"
                      style={{ borderColor: '#d4af37' }}
                    >
                      {groomPhoto ? (
                        <img src={groomPhoto} alt={groomName} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-lg font-semibold text-[#f7e5b0]">{groomInitial}</span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#f7e5b0]">{groomName}</p>
                  </div>
                  <div className="space-y-1">
                    <div
                      data-rv-drag="hero-bride-arch"
                      className="w-20 h-24 mx-auto rounded-t-full overflow-hidden border-2 shadow-md bg-white/10 flex items-center justify-center"
                      style={{ borderColor: '#d4af37' }}
                    >
                      {bridePhoto ? (
                        <img src={bridePhoto} alt={brideName} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-lg font-semibold text-[#f7e5b0]">{brideInitial}</span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[#f7e5b0]">{brideName}</p>
                  </div>
                </div>
              </div>

              {/* Events */}
              <div data-modal-sec="events" data-rv-section="events" className="pt-3 border-t border-white/15 space-y-2">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#f7e5b0]">Celebrations</p>
                {(content.events || []).length > 0 ? (
                  <div className="space-y-1.5 text-left">
                    {content.events.slice(0, 3).map((ev) => (
                      <div key={ev.id} className="p-2 rounded-xl bg-black/30 border border-[#d4af37]/40">
                        <div className="flex justify-between text-xs font-semibold text-[#f7e5b0]">
                          <span>{ev.name}</span>
                          <span className="text-[10px] text-[#f3e5c8]/80">{ev.time}</span>
                        </div>
                        <p className="text-[10px] text-[#faf6ef]/80 truncate">{ev.venue}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#f3e5c8]/70 italic">No events added yet</p>
                )}
              </div>

              {/* Venue & Countdown */}
              <div data-modal-sec="venue" data-rv-section="venue" className="pt-3 border-t border-white/15 space-y-1">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#f7e5b0]">Venue &amp; Date</p>
                <p className="text-sm font-semibold text-[#faf6ef]">
                  {project.venue_name || 'Venue to be announced'}
                </p>
                <p className="text-[11px] text-[#f3e5c8]/85">
                  {project.wedding_date || 'Wedding date coming soon'} · {project.wedding_time || ''}
                </p>
              </div>

              {/* Family & Closing */}
              <div data-modal-sec="footer" data-rv-section="footer" className="pt-3 border-t border-white/15 space-y-1 pb-2">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#f7e5b0]">With Warm Blessings</p>
                <p className="text-xs text-[#faf6ef]/90">
                  {content.brideFamily} &amp; {content.groomFamily}
                </p>
                <p className="text-[11px] text-[#f3e5c8]/80 italic">{content.thankYouMessage}</p>
              </div>
            </div>

            {/* Single Clean Bottom Playback Bar */}
            <div className="relative z-20 flex items-center justify-center gap-3 px-4 py-2.5 bg-black/30 border-t border-white/10">
              <button
                type="button"
                onClick={handlePreviewToggle}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-white shadow-lg"
                style={{ backgroundColor: theme.primaryColor || '#4f0e1c', border: '1px solid #d4af37' }}
              >
                {isPreviewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPreviewing ? 'Pause' : 'Play Preview'}</span>
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-neutral-950 shadow-lg"
                style={{ backgroundColor: '#d4af37' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Animation Studio Controls */}
        <div className="p-5 sm:p-6 flex flex-col overflow-y-auto space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-burgundy-50 text-burgundy-900 text-[11px] font-semibold mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                Animation Studio
              </div>
              <h2 className="font-heading text-2xl font-semibold text-burgundy-950">
                Global Animation Designer
              </h2>
              <p className="text-xs text-dark-brown-600 mt-0.5">
                Pick a preset or customize opening gates, decorative effects, text reveal, and per-section motion.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-champagne-100 text-dark-brown-600"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Preset Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-burgundy-900">
                Choose Animation Style
              </p>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-burgundy-800 hover:text-burgundy-950"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showAdvanced ? 'Hide Advanced' : 'Advanced Controls'}</span>
                {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(ANIMATION_PRESET_LABELS) as AnimationPresetId[]).map((presetId) => {
                const preset = ANIMATION_PRESET_LABELS[presetId];
                const selected = activePreset === presetId;
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => {
                      setActivePreset(presetId);
                      setStudioConfig((prev) => ({ ...prev, preset: presetId }));
                      setOpeningReplayNonce((n) => n + 1);
                    }}
                    className={`p-2.5 rounded-xl border-2 text-left transition-all relative overflow-hidden ${
                      selected
                        ? 'border-burgundy-950 bg-burgundy-50/70 shadow-sm'
                        : 'border-champagne-200 hover:border-antique-gold-400 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border shrink-0"
                        style={{ background: preset.gradient, borderColor: '#d4af37' }}
                      />
                      <span className="text-xs font-semibold text-burgundy-950">{preset.label}</span>
                    </div>
                    <p className="text-[11px] text-champagne-700 mt-0.5 truncate">{preset.description}</p>
                    {selected && (
                      <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-burgundy-950 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Advanced Controls Tabs */}
          {showAdvanced && (
            <div className="space-y-3 pt-3 border-t border-champagne-200">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'opening', label: 'Opening' },
                    { id: 'effects', label: 'Effects' },
                    { id: 'text', label: 'Text Reveal' },
                    { id: 'sections', label: 'Per-Section' },
                    { id: 'timing', label: 'Timing & Motion' },
                  ] as { id: AdvancedSubTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAdvTab(t.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                      advTab === t.id
                        ? 'bg-burgundy-950 text-white'
                        : 'bg-champagne-100 text-dark-brown-700 hover:bg-champagne-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {advTab === 'opening' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {OPENING_STYLES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setStudioConfig((p) => ({ ...p, openingStyle: opt.value }));
                        setOpeningReplayNonce((n) => n + 1);
                      }}
                      className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-colors ${
                        (studioConfig.openingStyle || 'royal-doors') === opt.value
                          ? 'border-burgundy-950 bg-burgundy-50 text-burgundy-950'
                          : 'border-champagne-200 text-dark-brown-700 hover:border-antique-gold-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {advTab === 'effects' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {DECORATIVE_EFFECTS.map((eff) => {
                      const active = effects.includes(eff.id);
                      return (
                        <button
                          key={eff.id}
                          type="button"
                          onClick={() => toggleEffect(eff.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-burgundy-950 bg-burgundy-950 text-white'
                              : 'border-champagne-200 bg-white text-dark-brown-700 hover:border-antique-gold-400'
                          }`}
                        >
                          {eff.label}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-burgundy-900 mb-1">Particle Density</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['low', 'medium', 'high'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setStudioConfig((p) => ({ ...p, particleDensity: d }))}
                          className={`py-1.5 rounded-lg border text-xs font-medium capitalize ${
                            (studioConfig.particleDensity || 'medium') === d
                              ? 'border-burgundy-950 bg-burgundy-50 text-burgundy-950'
                              : 'border-champagne-200 text-dark-brown-700'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {advTab === 'text' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {TEXT_ANIMATIONS.map((ta) => (
                      <button
                        key={ta.value}
                        type="button"
                        onClick={() => {
                          setStudioConfig((p) => ({ ...p, textAnimation: ta.value }));
                          setOpeningReplayNonce((n) => n + 1);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] font-medium ${
                          textAnim === ta.value
                            ? 'border-burgundy-950 bg-burgundy-50 text-burgundy-950'
                            : 'border-champagne-200 text-dark-brown-700'
                        }`}
                      >
                        {ta.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="text-[11px] text-dark-brown-700">
                      Duration (s)
                      <input
                        type="number"
                        min="0.2"
                        max="3"
                        step="0.1"
                        className="input-field py-1 text-xs mt-0.5"
                        value={textDur}
                        onChange={(e) => setStudioConfig((p) => ({ ...p, textDuration: Number(e.target.value) || 0.7 }))}
                      />
                    </label>
                    <label className="text-[11px] text-dark-brown-700">
                      Delay (s)
                      <input
                        type="number"
                        min="0"
                        max="2"
                        step="0.1"
                        className="input-field py-1 text-xs mt-0.5"
                        value={textDelay}
                        onChange={(e) => setStudioConfig((p) => ({ ...p, textDelay: Number(e.target.value) || 0 }))}
                      />
                    </label>
                    <label className="text-[11px] text-dark-brown-700">
                      Direction
                      <select
                        className="input-field py-1 text-xs mt-0.5"
                        value={studioConfig.textDirection || 'up'}
                        onChange={(e) =>
                          setStudioConfig((p) => ({
                            ...p,
                            textDirection: e.target.value as AnimationStudioConfig['textDirection'],
                          }))
                        }
                      >
                        <option value="up">Up</option>
                        <option value="down">Down</option>
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {advTab === 'sections' && (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {SECTION_CONTROL_LIST.map((sec) => {
                    const isDisabled = disabledSet.has(sec.id);
                    return (
                      <div
                        key={sec.id}
                        className="flex items-center justify-between gap-2 p-2 rounded-xl border border-champagne-200 bg-champagne-50/40"
                      >
                        <button
                          type="button"
                          onClick={() => scrollToPreviewSection(sec.id)}
                          className="text-xs font-semibold text-burgundy-950 hover:underline text-left"
                        >
                          {sec.label}
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSectionDisabled(sec.id)}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              isDisabled
                                ? 'bg-rose-100 text-rose-700'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {isDisabled ? 'Disabled' : 'Animated'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {advTab === 'timing' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    {INTENSITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStudioConfig((p) => ({ ...p, intensity: opt.value }))}
                        className={`p-2 rounded-xl border text-center ${
                          studioConfig.intensity === opt.value
                            ? 'border-burgundy-950 bg-burgundy-50'
                            : 'border-champagne-200'
                        }`}
                      >
                        <div className="text-xs font-semibold text-burgundy-950">{opt.label}</div>
                        <div className="text-[10px] text-champagne-600">{opt.description}</div>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStudioConfig((p) => ({ ...p, speed: opt.value }))}
                        className={`p-2 rounded-xl border text-center ${
                          studioConfig.speed === opt.value
                            ? 'border-burgundy-950 bg-burgundy-50'
                            : 'border-champagne-200'
                        }`}
                      >
                        <div className="text-xs font-semibold text-burgundy-950">{opt.label}</div>
                        <div className="text-[10px] text-champagne-600">{opt.description}</div>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {SCOPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStudioConfig((p) => ({ ...p, scope: opt.value }))}
                        className={`p-2 rounded-xl border text-center ${
                          studioConfig.scope === opt.value
                            ? 'border-burgundy-950 bg-burgundy-50'
                            : 'border-champagne-200'
                        }`}
                      >
                        <div className="text-xs font-semibold text-burgundy-950">{opt.label}</div>
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-dark-brown-700">
                      Stagger Timing ({studioConfig.staggerMs ?? 80}ms)
                      <input
                        type="range"
                        min="20"
                        max="240"
                        step="20"
                        className="w-full accent-burgundy-950"
                        value={studioConfig.staggerMs ?? 80}
                        onChange={(e) => setStudioConfig((p) => ({ ...p, staggerMs: Number(e.target.value) }))}
                      />
                    </label>
                    <label className="text-[11px] text-dark-brown-700">
                      Transition Style
                      <select
                        className="input-field py-1 text-xs mt-0.5"
                        value={studioConfig.transitionStyle || 'royal-curtain'}
                        onChange={(e) =>
                          setStudioConfig((p) => ({
                            ...p,
                            transitionStyle: e.target.value as SectionTransitionStyle,
                          }))
                        }
                      >
                        <option value="royal-curtain">Royal Curtain</option>
                        <option value="marigold-wipe">Marigold Wipe</option>
                        <option value="peacock-fan">Peacock Fan</option>
                        <option value="lotus-bloom-transition">Lotus Bloom</option>
                        <option value="none">None</option>
                      </select>
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-2 items-center">
                    <label className="text-[11px] text-dark-brown-700">
                      Scroll Reveal
                      <select
                        className="input-field py-1 text-xs mt-0.5"
                        value={studioConfig.scrollRevealStyle || 'fade-up'}
                        onChange={(e) =>
                          setStudioConfig((p) => ({
                            ...p,
                            scrollRevealStyle: e.target.value as ScrollEntranceStyle,
                          }))
                        }
                      >
                        <option value="fade-up">Fade Up</option>
                        <option value="zoom-soft">Zoom Soft</option>
                        <option value="alternating-slide">Alternating Slide</option>
                        <option value="stagger-rise">Stagger Rise</option>
                        <option value="blur-reveal">Blur Reveal</option>
                        <option value="none">None</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-medium text-burgundy-950 pt-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={studioConfig.reducedMotion}
                        onChange={(e) => setStudioConfig((p) => ({ ...p, reducedMotion: e.target.checked }))}
                        className="w-4 h-4 accent-burgundy-950"
                      />
                      Reduced Motion
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-3 border-t border-champagne-200 space-y-2 mt-auto">
            <button
              type="button"
              onClick={handleAutoAnimate}
              disabled={isAutoAnimating}
              className="btn-primary w-full py-2.5 text-xs justify-center gap-2"
              style={{ background: 'linear-gradient(135deg, #4f0e1c, #8a1c33)' }}
            >
              <Wand2 className="w-4 h-4" />
              {isAutoAnimating ? 'Auto Animating...' : 'Auto Animate My Invitation'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost w-full py-2 text-xs justify-center gap-1.5 border border-champagne-200 hover:border-rose-400 hover:text-rose-600"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="btn-primary w-full py-2 text-xs justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Apply &amp; Save</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
