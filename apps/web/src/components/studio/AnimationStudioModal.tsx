import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Wand2,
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
  Monitor,
  Smartphone,
} from 'lucide-react';
import type {
  AnimationSettings,
  AnimationPresetId,
  AnimationIntensity,
  AnimationSpeed,
  AnimationScope,
  AnimationStudioConfig,
  Project,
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
import { AnimationTimelinePanel } from './AnimationTimelinePanel';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import { VeilIntroOverlay } from '@/website/CinematicElements';
import { buildTimelineForPreset } from '@/animation/AnimationPresets';
import type { AnimationTimelineDocument } from '@/animation/AnimationTypes';
import { DEFAULT_ANIMATION_STUDIO_CONFIG } from '@/website/defaults';

interface AnimationStudioModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  selectedSection: WebsiteSectionId | null;
  onApplyAnimations: (
    animations: AnimationSettings,
    studioConfig: AnimationStudioConfig,
    timeline?: AnimationTimelineDocument
  ) => void;
  onPreviewAnimation: () => void;
  onReplayAnimation: () => void;
  onResetAnimations: () => void;
  previewRootRef: React.RefObject<HTMLDivElement>;
}

const INTENSITY_OPTIONS: { value: AnimationIntensity; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'subtle', label: 'Subtle', icon: <Minus className="w-4 h-4" />, description: 'Gentle motion, reduced particles' },
  { value: 'balanced', label: 'Balanced', icon: <SlidersHorizontal className="w-4 h-4" />, description: 'Default elegant motion' },
  { value: 'cinematic', label: 'Cinematic', icon: <Plus className="w-4 h-4" />, description: 'Rich motion, more particles, longer durations' },
];

const SPEED_OPTIONS: { value: AnimationSpeed; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'slow', label: 'Slow', icon: <Minus className="w-4 h-4" />, description: '1.5x duration, graceful pace' },
  { value: 'normal', label: 'Normal', icon: <Target className="w-4 h-4" />, description: 'Standard timing' },
  { value: 'fast', label: 'Fast', icon: <Plus className="w-4 h-4" />, description: '0.7x duration, snappy' },
];

const SCOPE_OPTIONS: { value: AnimationScope; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'all', label: 'Entire Invitation', icon: <Layers className="w-4 h-4" />, description: 'Apply to all enabled sections' },
  { value: 'selected', label: 'Selected Section', icon: <Target className="w-4 h-4" />, description: 'Apply only to current section' },
  { value: 'except-selected', label: 'All Except Selected', icon: <Minus className="w-4 h-4" />, description: 'Apply to all but current section' },
];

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
  previewRootRef: _previewRootRef,
}: AnimationStudioModalProps) {
  const [studioConfig, setStudioConfig] = useState<AnimationStudioConfig>(content.animationStudio || DEFAULT_ANIMATION_STUDIO_CONFIG);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isAutoAnimating, setIsAutoAnimating] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [autoPlayNonce, setAutoPlayNonce] = useState(0);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('mobile');
  const [showGatePreview, setShowGatePreview] = useState(false);
  const [gateReplayKey, setGateReplayKey] = useState(0);
  const [gateLifted, setGateLifted] = useState(false);
  const modalPreviewRef = useRef<HTMLDivElement>(null);
  const animScrollRef = useRef<HTMLDivElement>(null);
  const [timelineDoc, setTimelineDoc] = useState<AnimationTimelineDocument>(() =>
    content.animationTimeline && content.animationTimeline.tracks?.length
      ? content.animationTimeline
      : buildTimelineForPreset(
          content.animationStudio?.preset || 'royal-cinematic',
          content,
          content.animationStudio?.speed || 'normal'
        )
  );
  const [activePreset, setActivePreset] = useState<AnimationPresetId>(studioConfig.preset || 'royal-cinematic');
  const [previewEngine, setPreviewEngine] = useState<ReturnType<typeof createAnimationEngine> | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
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

    if (content.musicUrl && !audioRef.current) {
      audioRef.current = new Audio(content.musicUrl);
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [open, content.musicUrl]);

  useEffect(() => {
    if (!open || !isPreviewing) return;

    if (audioRef.current && !isMuted) {
      audioRef.current.play().catch(() => undefined);
    }
  }, [isPreviewing, activePreset, studioConfig.intensity, studioConfig.speed, studioConfig.reducedMotion, open]);

  useEffect(() => {
    return () => {
      if (previewEngine) {
        previewEngine.destroy();
      }
    };
  }, [previewEngine]);

  const handleAutoAnimate = async () => {
    setIsAutoAnimating(true);

    await new Promise((resolve) => setTimeout(resolve, 500));

    const sectionAnimations = autoMapAnimations(
      content,
      activePreset,
      studioConfig.intensity,
      studioConfig.speed,
      studioConfig.scope,
      selectedSection
    );

    const baseAnimations = getPresetAnimations(activePreset);
    const mergedAnimations: AnimationSettings = {
      ...baseAnimations,
    };

    const newStudioConfig: AnimationStudioConfig = {
      ...studioConfig,
      enabled: true,
      preset: activePreset,
      sectionAnimations,
      lastAutoAnimated: new Date().toISOString(),
    };

    const nextTimeline = buildTimelineForPreset(activePreset, content, studioConfig.speed);
    onApplyAnimations(mergedAnimations, newStudioConfig, nextTimeline);
    setStudioConfig(newStudioConfig);
    setTimelineDoc(nextTimeline);
    setAutoPlayNonce((n) => n + 1);
    setIsAutoAnimating(false);
    setIsPreviewing(true);
    setAppliedBanner(`Applied ${activePreset.replace(/-/g, ' ')} (${studioConfig.intensity}, ${studioConfig.speed}) — timeline ready!`);
    onPreviewAnimation();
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
    const baseAnimations = getPresetAnimations(activePreset);
    const newStudioConfig: AnimationStudioConfig = {
      ...studioConfig,
      enabled: true,
      preset: activePreset,
    };
    onApplyAnimations(baseAnimations, newStudioConfig, timelineDoc);
    setStudioConfig(newStudioConfig);
    onClose();
  };

  const handlePresetSelect = (presetId: AnimationPresetId) => {
    setActivePreset(presetId);
    setStudioConfig((prev) => ({ ...prev, preset: presetId }));
  };

  const handleIntensityChange = (intensity: AnimationIntensity) => {
    setStudioConfig((prev) => ({ ...prev, intensity }));
  };

  const handleSpeedChange = (speed: AnimationSpeed) => {
    setStudioConfig((prev) => ({ ...prev, speed }));
  };

  const handleScopeChange = (scope: AnimationScope) => {
    setStudioConfig((prev) => ({ ...prev, scope }));
  };

  const handleReducedMotionToggle = (enabled: boolean) => {
    setStudioConfig((prev) => ({ ...prev, reducedMotion: enabled }));
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = 0.3;
    }
  }, [content.musicUrl]);

  // Keep the latest onClose without re-running the listener effect: the studio
  // page passes a new inline closure on every render, and a parent re-render
  // triggered during keydown dispatch (its own global handler calls setState)
  // would otherwise remove + re-add this listener mid-dispatch, so the event
  // is lost and Escape never closes the modal.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Close on Escape so the modal never traps the user.
  // Capture phase + stable deps ([open] only) => the listener runs before any
  // bubble-phase handler can trigger a re-render, and is never swapped out
  // from under the in-flight event.
  useLayoutEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open]);

  // Lock the preview scroll while the intro gate overlay is active so the
  // gate, CTA and Skip Intro stay centered and visible together.
  useEffect(() => {
    if (showGatePreview && animScrollRef.current) {
      animScrollRef.current.scrollTop = 0;
    }
  }, [showGatePreview]);

  // Lift the pinned intro gate: play the lift-out animation, start the music,
  // then unmount the overlay and release the scroll lock.
  const handleIntroGateLift = () => {
    setGateLifted(true);
    if (content.musicUrl && audioRef.current) {
      audioRef.current.play().catch(() => undefined);
    }
    window.setTimeout(() => {
      setShowGatePreview(false);
      setGateLifted(false);
    }, 1150);
  };

  if (!open) return null;

  const activePresetMeta = ANIMATION_PRESET_LABELS[activePreset] || ANIMATION_PRESET_LABELS['royal-cinematic'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Animation Studio"
      onClick={onClose}
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      <div
        className={`bg-white rounded-3xl border border-antique-gold-200 max-w-6xl w-full overflow-hidden shadow-2xl grid grid-cols-1 ${previewDevice === 'desktop' ? 'lg:grid-cols-[560px_1fr]' : 'lg:grid-cols-[380px_1fr]'} max-h-[92vh]`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Real Selected Template Live Preview Stage */}
        <div className="bg-[#1B0D12] p-3 sm:p-4 flex flex-col border-r border-antique-gold-200 min-h-0 max-h-[92vh]" style={{ transition: 'width 200ms ease' }}>
          {/* Preview Header Controls */}
          <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0" style={{ borderColor: '#C8A45D' }}>
                <Sparkles className="w-3 h-3 text-[#C8A45D]" />
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E8CFA0]">
                {activePresetMeta.label} · Live Template
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGateLifted(false);
                  setShowGatePreview(true);
                  setGateReplayKey((k) => k + 1);
                }}
                title="Replay opening gate intro"
                className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#E8CFA0] text-[10px] font-semibold uppercase tracking-wider"
              >
                Intro
              </button>
              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-black/40 border border-white/15">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  title="Mobile preview"
                  className={`p-1 rounded ${previewDevice === 'mobile' ? 'bg-[#C8A45D] text-[#240B13]' : 'text-[#F8EBD5]/75 hover:text-white'}`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  title="Desktop preview"
                  className={`p-1 rounded ${previewDevice === 'desktop' ? 'bg-[#C8A45D] text-[#240B13]' : 'text-[#F8EBD5]/75 hover:text-white'}`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
              </div>
              {content.musicUrl && (
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F8EBD5]"
                  title={isMuted ? 'Unmute music' : 'Mute music'}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rv-modal-close"
                title="Close Animation Studio"
                aria-label="Close Animation Studio"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Actual Selected Invitation Renderer */}
          <div className="relative flex-1 min-h-[380px] max-h-[78vh] flex flex-col rounded-2xl overflow-hidden">
            <div
              ref={animScrollRef}
              className={`flex-1 overflow-y-auto overflow-x-clip rounded-2xl border-2 border-[#C8A45D]/60 bg-white shadow-inner relative ${
                showGatePreview ? 'rv-scroll-lock' : ''
              }`}
            >
              <div
                ref={modalPreviewRef}
                className={`w-full mx-auto relative ${previewDevice === 'mobile' ? 'max-w-[390px]' : 'max-w-[700px]'}`}
              >
                <RoyalBurgundyWebsite
                  project={project}
                  theme={theme}
                  content={content}
                  isPreview
                  showOpeningGate={false}
                  isMobilePreview={previewDevice === 'mobile'}
                  onReplayAnimations={onReplayAnimation}
                />
              </div>
            </div>
            {/* Intro gate pinned to the visible preview-frame viewport — the
                gate, its CTA and Skip Intro stay centered without scrolling */}
            {showGatePreview && (
              <div className="rv-gate-layer">
                <div className={`rv-gate-frame ${previewDevice === 'mobile' ? 'w-full max-w-[390px]' : 'w-full'}`}>
                  <VeilIntroOverlay
                    key={`intro-${gateReplayKey}`}
                    project={project}
                    theme={theme}
                    content={content}
                    isLifted={gateLifted}
                    isPreview
                    onLift={handleIntroGateLift}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Animation Studio Controls */}
        <div className="p-5 sm:p-6 flex flex-col h-full min-h-0 overflow-hidden space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-burgundy-50 text-burgundy-900 text-[11px] font-semibold mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Animation Studio
              </div>
              <h2 className="font-heading text-2xl font-semibold text-burgundy-950">
                Global Animation Designer
              </h2>
              <p className="text-xs text-dark-brown-600 mt-0.5">
                Design coordinated motion for your entire wedding invitation. Choose a preset, adjust intensity, and auto-animate all sections.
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

          {/* Scrollable body */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-5">
            {/* Preset Selection */}
            <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-burgundy-900">
                Choose Animation Style
              </p>
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="inline-flex items-center gap-1 text-xs text-champagne-600 hover:text-burgundy-900"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showAdvanced ? 'Hide Advanced' : 'Advanced Controls'}</span>
                {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(ANIMATION_PRESET_LABELS) as AnimationPresetId[]).map((presetId, index, arr) => {
                const preset = ANIMATION_PRESET_LABELS[presetId];
                const selected = activePreset === presetId;
                const isLast = index === arr.length - 1;
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => handlePresetSelect(presetId)}
                    className={`transition-all relative overflow-hidden ${isLast ? 'sm:col-span-full h-auto min-h-[72px] flex flex-col justify-between p-4 rounded-xl border-2' : 'p-3 rounded-xl border-2 text-left'} ${
                      selected
                        ? 'border-burgundy-950 bg-burgundy-50/70 shadow-sm'
                        : isLast
                          ? 'border-champagne-200 hover:border-antique-gold-400 bg-white'
                          : 'border-champagne-200 hover:border-antique-gold-400 bg-white'
                    }`}
                  >
                    <div
                      className={`absolute inset-0 opacity-10 ${isLast ? 'relative z-0 h-auto' : ''}`}
                      style={{ background: preset.gradient }}
                    />
                    <div className="relative flex items-center gap-2 z-10">
                      <span
                        className="w-5 h-5 rounded-full border shrink-0 relative z-10"
                        style={{ background: preset.gradient, borderColor: theme.secondaryColor }}
                      />
                      <span className="text-xs font-semibold text-burgundy-950 relative z-10">{preset.label}</span>
                    </div>
                    {!isLast && (
                      <p className="text-[11px] text-champagne-700 mt-1 relative z-10">{preset.description}</p>
                    )}
                    {selected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-burgundy-950 text-white flex items-center justify-center z-10">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                    {isLast && (
                      <div className="mt-4 flex items-center justify-between gap-3 z-10">
                        <div className="flex-1 min-w-0 overflow-hidden">
                          <p className="text-[10px] text-burgundy-900 font-medium leading-snug">
                            Cinematic confetti, golden sparkles, and celebratory fanfare across every section.
                          </p>
                        </div>
                        {/* Plain span: the wrapping preset button already selects the
                            preset on click — a nested <button> here is invalid HTML
                            (button-in-button) and triggers React validateDOMNesting. */}
                        <span className="text-xs font-semibold text-burgundy-950 hover:text-burgundy-800 uppercase tracking-wider">
                          Apply
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Advanced Controls */}
          {showAdvanced && (
            <div className="space-y-4 pt-4 border-t border-champagne-200 animate-slide-down">
              {/* Intensity */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-burgundy-900 mb-2">Intensity</p>
                <div className="grid grid-cols-3 gap-2">
                  {INTENSITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleIntensityChange(opt.value)}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${
                        studioConfig.intensity === opt.value
                          ? 'border-burgundy-950 bg-burgundy-50/70'
                          : 'border-champagne-200 hover:border-antique-gold-400'
                      }`}
                    >
                      <div className="mb-1" style={{ color: theme.secondaryColor }}>{opt.icon}</div>
                      <div className="text-xs font-semibold text-burgundy-950">{opt.label}</div>
                      <div className="text-[10px] text-champagne-600">{opt.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Speed */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-burgundy-900 mb-2">Speed</p>
                <div className="grid grid-cols-3 gap-2">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSpeedChange(opt.value)}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${
                        studioConfig.speed === opt.value
                          ? 'border-burgundy-950 bg-burgundy-50/70'
                          : 'border-champagne-200 hover:border-antique-gold-400'
                      }`}
                    >
                      <div className="mb-1" style={{ color: theme.secondaryColor }}>{opt.icon}</div>
                      <div className="text-xs font-semibold text-burgundy-950">{opt.label}</div>
                      <div className="text-[10px] text-champagne-600">{opt.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Scope */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-burgundy-900 mb-2">Scope</p>
                <div className="grid grid-cols-3 gap-2">
                  {SCOPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleScopeChange(opt.value)}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${
                        studioConfig.scope === opt.value
                          ? 'border-burgundy-950 bg-burgundy-50/70'
                          : 'border-champagne-200 hover:border-antique-gold-400'
                      }`}
                    >
                      <div className="mb-1" style={{ color: theme.secondaryColor }}>{opt.icon}</div>
                      <div className="text-xs font-semibold text-burgundy-950">{opt.label}</div>
                      <div className="text-[10px] text-champagne-600">{opt.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Reduced Motion */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-champagne-200 bg-champagne-50/50">
                <div>
                  <p className="text-xs font-semibold text-burgundy-950">Respect Reduced Motion</p>
                  <p className="text-[11px] text-champagne-600">Disable animations for users who prefer reduced motion</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={studioConfig.reducedMotion}
                    onChange={(e) => handleReducedMotionToggle(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-champagne-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-burgundy-950 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-antique-gold-400 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-burgundy-950"></div>
                </label>
              </div>
            </div>
          )}

          </div>
          {/* Action Buttons */}
          <div className="pt-4 border-t border-champagne-200 space-y-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleAutoAnimate}
              disabled={isAutoAnimating}
              className="btn-primary w-full py-2.5 text-xs justify-center gap-2"
              style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})` }}
            >
              <Wand2 className="w-4 h-4" />
              {isAutoAnimating ? (
                <>
                  <span className="animate-spin">✦</span>
                  Auto Animating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Auto Animate
                </>
              )}
            </button>

            {appliedBanner && (
              <p className="text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5 text-center">
                ✓ {appliedBanner}
              </p>
            )}

            {/* Real Interactive RAF Timeline Editor wired directly to actual modal template preview */}
            <AnimationTimelinePanel
              doc={timelineDoc}
              previewRootRef={modalPreviewRef}
              onChange={setTimelineDoc}
              autoPlayNonce={autoPlayNonce}
            />

            <div className="bg-white/95 backdrop-blur border-t border-champagne-200 px-4 py-3 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="btn-ghost w-full py-2 text-xs justify-center gap-1.5 border-champagne-200 hover:border-rose-400 hover:text-rose-600"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={handleApply}
                  className="btn-primary w-full py-2.5 text-xs justify-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Apply & Save</span>
                </button>
              </div>
            </div>

            <p className="text-[11px] text-center text-champagne-600 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-antique-gold-950" />
              Auto Animate applies coordinated animations to all sections based on the selected preset, intensity, speed, and scope.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}