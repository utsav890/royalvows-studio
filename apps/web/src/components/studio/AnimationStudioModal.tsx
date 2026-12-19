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
  previewRootRef: _previewRootRef,
}: AnimationStudioModalProps) {
  const [studioConfig, setStudioConfig] = useState<AnimationStudioConfig>(content.animationStudio || DEFAULT_ANIMATION_STUDIO_CONFIG);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isAutoAnimating, setIsAutoAnimating] = useState(false);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [autoPlayNonce, setAutoPlayNonce] = useState(0);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('mobile');
  const modalPreviewRef = useRef<HTMLDivElement>(null);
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
    setAutoPlayNonce((n) => n + 1);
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

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Animation Studio"
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      <div className="bg-white rounded-3xl border border-antique-gold-200 max-w-6xl w-full overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-[460px_1fr] max-h-[92vh]">
        {/* Left: Real Selected Template Live Preview Stage */}
        <div className="bg-[#1B0D12] p-3 sm:p-4 flex flex-col border-r border-antique-gold-200 min-h-0 max-h-[92vh]">
          {/* Preview Header Controls */}
          <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0" style={{ borderColor: '#C8A45D' }}>
                <Sparkles className="w-3 h-3 text-[#C8A45D]" />
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E8CFA0] truncate">
                {activePresetMeta.label} · Live Template
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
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
            </div>
          </div>

          {/* Scrollable Actual Selected Invitation Renderer */}
          <div className="flex-1 min-h-[380px] max-h-[78vh] overflow-y-auto overflow-x-clip rounded-2xl border-2 border-[#C8A45D]/60 bg-white shadow-inner">
            <div
              ref={modalPreviewRef}
              className={previewDevice === 'mobile' ? 'w-full max-w-[390px] mx-auto' : 'w-full'}
            >
              <RoyalBurgundyWebsite
                project={project}
                theme={theme}
                content={content}
                isPreview
                isMobilePreview={previewDevice === 'mobile'}
              />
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

            {/* Real Interactive RAF Timeline Editor wired directly to actual modal template preview */}
            <AnimationTimelinePanel
              doc={timelineDoc}
              previewRootRef={modalPreviewRef}
              onChange={setTimelineDoc}
              autoPlayNonce={autoPlayNonce}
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