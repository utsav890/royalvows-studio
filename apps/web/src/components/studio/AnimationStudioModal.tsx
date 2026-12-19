import { useEffect, useRef, useState } from 'react';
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
  onApplyAnimations: (animations: AnimationSettings, studioConfig: AnimationStudioConfig) => void;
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
  previewRootRef,
}: AnimationStudioModalProps) {
  const [studioConfig, setStudioConfig] = useState<AnimationStudioConfig>(content.animationStudio || DEFAULT_ANIMATION_STUDIO_CONFIG);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isAutoAnimating, setIsAutoAnimating] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [timelineDoc, setTimelineDoc] = useState<AnimationTimelineDocument>(() =>
    buildTimelineForPreset(
      content.animationStudio?.preset || 'royal-cinematic',
      content,
      content.animationStudio?.speed || 'normal'
    )
  );
  const [activePreset, setActivePreset] = useState<AnimationPresetId>(studioConfig.preset || 'royal-cinematic');
  const [previewEngine, setPreviewEngine] = useState<ReturnType<typeof createAnimationEngine> | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [timelineSec, setTimelineSec] = useState(0);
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

    onApplyAnimations(mergedAnimations, newStudioConfig);
    setStudioConfig(newStudioConfig);
    setTimelineDoc(buildTimelineForPreset(activePreset, content, studioConfig.speed));
    setIsAutoAnimating(false);
    setIsPreviewing(true);
    setAppliedBanner(`Applied ${activePreset.replace(/-/g, ' ')} (${studioConfig.intensity}, ${studioConfig.speed}) — timeline ready!`);
    onPreviewAnimation();
  };

  const handlePreview = () => {
    if (isPreviewing) {
      if (previewEngine) {
        previewEngine.destroy();
        setPreviewEngine(null);
      }
      if (audioRef.current) audioRef.current.pause();
      setIsPreviewing(false);
      return;
    }
    setIsPreviewing(true);
    onPreviewAnimation();
  };

  const handleReplay = () => {
    if (previewEngine) {
      previewEngine.destroy();
      setPreviewEngine(null);
    }
    setIsPreviewing(false);
    window.setTimeout(() => {
      setIsPreviewing(true);
      onReplayAnimation();
    }, 30);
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
    onApplyAnimations(baseAnimations, newStudioConfig);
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

  if (!open) return null;

  const activePresetMeta = ANIMATION_PRESET_LABELS[activePreset] || ANIMATION_PRESET_LABELS['royal-cinematic'];
  const groomInitial = (project.groom_name || 'G').trim().charAt(0) || 'G';
  const brideInitial = (project.bride_name || 'B').trim().charAt(0) || 'B';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Animation Studio"
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      <div className="bg-white rounded-3xl border border-antique-gold-200 max-w-5xl w-full overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-[380px_1fr] max-h-[92vh]">
        {/* Left: Live Preview Stage */}
        <div className="bg-neutral-950 p-4 flex flex-col items-center justify-center relative border-r border-antique-gold-200">
          <div
            className="relative w-full max-w-[340px] aspect-[9/16] rounded-[1.5rem] overflow-hidden shadow-2xl border-2 flex flex-col justify-between p-5 text-center select-none"
            style={{
              background: activePresetMeta.gradient,
              borderColor: theme.secondaryColor,
              color: '#faf6ef',
            }}
            ref={previewRootRef}
            data-rv-section="hero"
          >
            {/* Floating Shimmer Particles */}
            {!studioConfig.reducedMotion && (
              <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
                {[12, 28, 46, 67, 84].map((left, i) => (
                  <span
                    key={left}
                    className="absolute w-1.5 h-1.5 rounded-full animate-pulse"
                    style={{
                      left: `${left}%`,
                      top: `${15 + i * 16}%`,
                      backgroundColor: theme.secondaryColor,
                      opacity: 0.55,
                      animationDuration: `${3 + i * 0.5}s`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Top Progress Indicator */}
            <div className="relative z-10 flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full border-2 flex items-center justify-center" style={{ borderColor: theme.secondaryColor }}>
                  <Sparkles className="w-3 h-3" style={{ color: theme.secondaryColor }} />
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.secondaryColor }}>
                  {activePresetMeta.label}
                </span>
              </div>
              {content.musicUrl && (
                <button
                  type="button"
                  onClick={() => setIsMuted((m) => !m)}
                  className="p-1.5 rounded-full bg-black/30 hover:bg-black/50 text-white"
                  title={isMuted ? 'Unmute music' : 'Mute music'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              )}
            </div>

            {/* Preview Content */}
            <div className="relative z-10 my-auto space-y-4 animate-fade-in">
              <div
                className="w-14 h-14 mx-auto rounded-full border-2 flex items-center justify-center text-xl shadow-lg"
                style={{ borderColor: theme.secondaryColor, backgroundColor: 'rgba(255,255,255,0.08)' }}
              >
                ॐ
              </div>
              <p data-rv-drag="hero-blessing" className="text-xs tracking-[0.22em] uppercase" style={{ color: theme.secondaryColor }}>
                {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
              </p>
              <h3 className="text-xl font-semibold italic leading-tight" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}>
                {content.announcement || 'Together with their families'}
              </h3>
              <p className="text-xs opacity-80">{content.blessingSubtitle}</p>

              <div className="grid grid-cols-2 gap-3 items-center mt-2">
                <div className="space-y-1">
                  <div
                    data-rv-drag="hero-groom-arch"
                    className="w-20 h-24 mx-auto rounded-t-full overflow-hidden border-2 shadow-md bg-white/10 flex items-center justify-center"
                    style={{ borderColor: theme.secondaryColor }}
                  >
                    {content.groomPhotoUrl ? (
                      <img src={content.groomPhotoUrl} alt={project.groom_name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg font-semibold" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}>
                        {groomInitial}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryColor }}>
                    {project.groom_name}
                  </p>
                </div>
                <div className="space-y-1">
                  <div
                    data-rv-drag="hero-bride-arch"
                    className="w-20 h-24 mx-auto rounded-t-full overflow-hidden border-2 shadow-md bg-white/10 flex items-center justify-center"
                    style={{ borderColor: theme.secondaryColor }}
                  >
                    {content.bridePhotoUrl ? (
                      <img src={content.bridePhotoUrl} alt={project.bride_name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-lg font-semibold" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}>
                        {brideInitial}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryColor }}>
                    {project.bride_name}
                  </p>
                </div>
              </div>
              <h3 data-rv-drag="hero-names" className="text-xl font-semibold italic" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}>
                {project.groom_name} &amp; {project.bride_name}
              </h3>

              <div data-rv-drag="hero-date" className="pt-2 border-t" style={{ borderColor: `rgba(212,175,55,0.3)` }}>
                <p className="text-[11px] uppercase tracking-[0.26em]" style={{ color: theme.secondaryColor }}>
                  Save The Date
                </p>
                <h3 className="text-xl font-semibold" style={{ fontFamily: `'${theme.headingFont}', Georgia, serif` }}>
                  {project.wedding_date || '18 November 2026'}
                </h3>
                <p className="text-xs opacity-85">{project.wedding_time || '7:00 PM Onwards'}</p>
              </div>
            </div>

            {/* Bottom Playback Controls */}
            <div className="relative z-10 flex items-center justify-center gap-3 mt-4">
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-neutral-950 shadow-lg"
                style={{ backgroundColor: theme.secondaryColor }}
                disabled={!isPreviewing}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
              <button
                type="button"
                onClick={handlePreview}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white shadow-lg"
                style={{ backgroundColor: theme.primaryColor }}
                disabled={isPreviewing}
              >
                {isPreviewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPreviewing ? 'Pause' : 'Preview'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Animation Studio Controls */}
        <div className="p-5 sm:p-6 flex flex-col overflow-y-auto space-y-5">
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
              {(Object.keys(ANIMATION_PRESET_LABELS) as AnimationPresetId[]).map((presetId) => {
                const preset = ANIMATION_PRESET_LABELS[presetId];
                const selected = activePreset === presetId;
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => handlePresetSelect(presetId)}
                    className={`p-3 rounded-xl border-2 text-left transition-all relative overflow-hidden ${
                      selected
                        ? 'border-burgundy-950 bg-burgundy-50/70 shadow-sm'
                        : 'border-champagne-200 hover:border-antique-gold-400 bg-white'
                    }`}
                  >
                    <div
                      className="absolute inset-0 opacity-10"
                      style={{ background: preset.gradient }}
                    />
                    <div className="relative flex items-center gap-2">
                      <span
                        className="w-5 h-5 rounded-full border shrink-0 relative z-10"
                        style={{ background: preset.gradient, borderColor: theme.secondaryColor }}
                      />
                      <span className="text-xs font-semibold text-burgundy-950 relative z-10">{preset.label}</span>
                    </div>
                    <p className="text-[11px] text-champagne-700 mt-1 relative z-10">{preset.description}</p>
                    {selected && (
                      <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-burgundy-950 text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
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
              {/* Interactive Animation Timeline */}
              <div className="p-3 rounded-xl border border-champagne-200 bg-champagne-50/50 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wider text-burgundy-900">
                    Animation Timeline
                  </span>
                  <span className="font-mono text-[11px] text-burgundy-800">{timelineSec.toFixed(1)}s / 8.0s</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="8"
                  step="0.2"
                  value={timelineSec}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    setTimelineSec(t);
                    if (t > 0 && !isPreviewing) setIsPreviewing(true);
                  }}
                  className="w-full accent-burgundy-950"
                />
                <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                  {[
                    { id: 'opening', label: 'Opening Gate', start: 0, dur: 1.2 },
                    { id: 'hero', label: 'Hero & Names', start: 0.8, dur: 1.4 },
                    { id: 'blessings', label: 'Ganesh Blessing', start: 1.8, dur: 1.2 },
                    { id: 'couple', label: 'Couple Frames', start: 2.6, dur: 1.4 },
                    { id: 'events', label: 'Events Timeline', start: 3.8, dur: 1.6 },
                    { id: 'venue', label: 'Venue & Map', start: 5.0, dur: 1.2 },
                    { id: 'countdown', label: 'Countdown', start: 5.8, dur: 1.0 },
                    { id: 'footer', label: 'Grand Closing', start: 6.6, dur: 1.4 },
                  ].map((track) => {
                    const active = timelineSec >= track.start && timelineSec <= track.start + track.dur;
                    return (
                      <div key={track.id} className="grid grid-cols-[96px_1fr] items-center gap-2 text-[10px]">
                        <span className={`truncate font-medium ${active ? 'text-burgundy-950 font-semibold' : 'text-dark-brown-600'}`}>
                          {track.label}
                        </span>
                        <div className="h-2.5 rounded-full bg-champagne-200 relative overflow-hidden">
                          <div
                            className="absolute top-0 bottom-0 rounded-full transition-colors"
                            style={{
                              left: `${(track.start / 8) * 100}%`,
                              width: `${(track.dur / 8) * 100}%`,
                              backgroundColor: active ? '#4f0e1c' : '#c8a45d',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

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

          {/* Action Buttons */}
          <div className="pt-4 border-t border-champagne-200 space-y-2.5">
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

            {/* Real Interactive RAF Timeline Editor */}
            <AnimationTimelinePanel
              doc={timelineDoc}
              previewRootRef={previewRootRef}
              onChange={setTimelineDoc}
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handlePreview}
                className="btn-secondary w-full py-2 text-xs justify-center gap-1.5"
              >
                {isPreviewing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPreviewing ? 'Pause' : 'Preview'}</span>
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="btn-secondary w-full py-2 text-xs justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            </div>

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