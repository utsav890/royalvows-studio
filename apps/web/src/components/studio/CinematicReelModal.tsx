import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clapperboard,
  Download,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AnimationSettings,
  Project,
  WebsiteContentConfig,
  WebsiteThemeConfig,
} from '@/types';
import { generateStandaloneHtml, triggerFileDownload } from '@/website/exporter';

export interface ReelPreset {
  id: string;
  label: string;
  tagline: string;
  gradient: string;
  accent: string;
  animations: AnimationSettings;
}

export const REEL_PRESETS: ReelPreset[] = [
  {
    id: 'royal-palace',
    label: 'Royal Palace Reel',
    tagline: 'Palace doors · 3D flip · Gold sparkles',
    gradient: 'linear-gradient(160deg, #1b0b12 0%, #4f0e1c 50%, #21070d 100%)',
    accent: '#d4af37',
    animations: {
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
  },
  {
    id: 'udaipur-courtyard',
    label: 'Udaipur Courtyard Reel',
    tagline: 'Marigold arch · Curtain split · Petals',
    gradient: 'linear-gradient(160deg, #0f1c30 0%, #286fd1 52%, #13284a 100%)',
    accent: '#fbbf24',
    animations: {
      openingGate: 'marigold-arch',
      heroEntrance: 'arch-rise',
      cardRevealStyle: 'curtain-split',
      scrollEntrance: 'stagger-rise',
      cardAccentEffect: 'gold-shimmer',
      ambientParticles: 'marigold-petals',
      countdownTick: 'flip-digit',
      sectionTransition: 'marigold-wipe',
      backgroundAmbience: 'marigold-aura',
    },
  },
  {
    id: 'rose-velvet',
    label: 'Rose Velvet Reel',
    tagline: 'Pull pearls · Wax seal · Rose petals',
    gradient: 'linear-gradient(160deg, #2e0f1c 0%, #6d1f3a 50%, #220a14 100%)',
    accent: '#f4c2c2',
    animations: {
      openingGate: 'pull-pearls',
      heroEntrance: 'royal-glide',
      cardRevealStyle: 'wax-seal-pop',
      scrollEntrance: 'zoom-soft',
      cardAccentEffect: 'lift-glow',
      ambientParticles: 'rose-petals',
      countdownTick: 'pulse-glow',
      sectionTransition: 'peacock-fan',
      backgroundAmbience: 'subtle-glow',
    },
  },
  {
    id: 'midnight-starlight',
    label: 'Midnight Starlight Reel',
    tagline: 'Lotus bloom · Mandala · Floating diyas',
    gradient: 'linear-gradient(160deg, #09101d 0%, #152642 52%, #0a1426 100%)',
    accent: '#f5d061',
    animations: {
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
  },
];

interface CinematicReelModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  onApplyReelAnimations: (animations: AnimationSettings) => void;
}

const SCENE_DURATION_MS = 3600;
const TOTAL_SCENES = 5;

export function CinematicReelModal({
  open,
  onClose,
  project,
  theme,
  content,
  onApplyReelAnimations,
}: CinematicReelModalProps) {
  const defaultPresetId =
    theme.templateId === 'udaipur-blue-city' ? 'udaipur-courtyard' : 'royal-palace';
  const [presetId, setPresetId] = useState<string>(defaultPresetId);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const preset = useMemo(
    () => REEL_PRESETS.find((p) => p.id === presetId) || REEL_PRESETS[0],
    [presetId]
  );

  useEffect(() => {
    if (!open) return;
    setSceneIndex(0);
    setIsPlaying(true);
  }, [open, presetId]);

  useEffect(() => {
    if (!open || !isPlaying) return;
    const timer = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % TOTAL_SCENES);
    }, SCENE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [open, isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (open && isPlaying && !isMuted && content.musicUrl) {
      audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [open, isPlaying, isMuted, content.musicUrl]);

  if (!open) return null;

  const headingFont = { fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif` };
  const groomImg =
    content.groomPhotoUrl ||
    (theme.templateId === 'udaipur-blue-city' ? '/assets/templates/udaipur-groom.jpg' : '');
  const brideImg =
    content.bridePhotoUrl ||
    (theme.templateId === 'udaipur-blue-city' ? '/assets/templates/udaipur-bride.jpg' : '');
  const heroBg =
    content.heroBgUrl ||
    (theme.templateId === 'udaipur-blue-city' ? '/assets/templates/udaipur-courtyard-bg.jpg' : '');
  const featuredEvents = (content.events || []).slice(0, 3);
  const momentImg =
    content.couplePhotoUrl ||
    content.moments?.[0]?.imageUrl ||
    (theme.templateId === 'udaipur-blue-city' ? '/assets/templates/udaipur-mandap-bg.jpg' : '');

  const handleDownloadReelHtml = () => {
    const reelContent: WebsiteContentConfig = {
      ...content,
      enableVeilIntro: true,
      enableFloatingPetals: true,
      animations: preset.animations,
    };
    const html = generateStandaloneHtml(project, theme, reelContent);
    const slug = `${project.groom_name}-${project.bride_name}-reel`.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    triggerFileDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${slug}.html`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic Wedding Reel"
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      <div className="bg-white rounded-3xl border border-antique-gold-200 max-w-4xl w-full overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-[340px_1fr] max-h-[92vh]">
        {/* Left: 9:16 Vertical Reel Stage */}
        <div className="bg-neutral-950 p-4 flex flex-col items-center justify-center relative">
          <div
            className="relative w-full max-w-[290px] aspect-[9/16] rounded-[2rem] overflow-hidden shadow-2xl border-2 flex flex-col justify-between p-5 text-center select-none"
            style={{
              background: preset.gradient,
              borderColor: preset.accent,
              color: '#faf6ef',
            }}
          >
            {heroBg && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center opacity-20 pointer-events-none transition-transform duration-1000"
                style={{
                  backgroundImage: `url('${heroBg}')`,
                  transform: `scale(${1 + sceneIndex * 0.04})`,
                }}
              />
            )}

            {/* Floating Shimmer Particles */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
              {[12, 28, 46, 67, 84].map((left, i) => (
                <span
                  key={left}
                  className="absolute w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{
                    left: `${left}%`,
                    top: `${15 + i * 16}%`,
                    backgroundColor: preset.accent,
                    opacity: 0.55,
                  }}
                />
              ))}
            </div>

            {/* Top Instagram-Style Story Progress Bars */}
            <div className="relative z-10 space-y-2">
              <div className="grid grid-cols-5 gap-1">
                {Array.from({ length: TOTAL_SCENES }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSceneIndex(i)}
                    aria-label={`Jump to scene ${i + 1}`}
                    className="h-1 rounded-full overflow-hidden bg-white/25"
                  >
                    <div
                      className="h-full transition-all duration-500"
                      style={{
                        width: i <= sceneIndex ? '100%' : '0%',
                        backgroundColor: preset.accent,
                      }}
                    />
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] opacity-80">
                <span>Reel Scene {sceneIndex + 1}/{TOTAL_SCENES}</span>
                {content.musicUrl && (
                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    className="p-1 rounded-full bg-black/30 hover:bg-black/50"
                    title={isMuted ? 'Unmute music' : 'Mute music'}
                  >
                    {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  </button>
                )}
              </div>
            </div>

            {/* Scene Content */}
            <div key={sceneIndex} className="relative z-10 my-auto space-y-3 animate-fade-in">
              {sceneIndex === 0 && (
                <>
                  <div
                    className="w-16 h-16 mx-auto rounded-full border-2 flex items-center justify-center text-2xl shadow-lg"
                    style={{ borderColor: preset.accent, backgroundColor: 'rgba(255,255,255,0.08)' }}
                  >
                    ॐ
                  </div>
                  <p className="text-xs tracking-[0.22em] uppercase" style={{ color: preset.accent }}>
                    {content.hindiBlessing || 'ॐ श्री गणेशाय नमः'}
                  </p>
                  <h3 className="text-2xl font-semibold italic leading-tight" style={headingFont}>
                    {content.announcement || 'Together with their families'}
                  </h3>
                  <p className="text-xs opacity-80">{content.blessingSubtitle}</p>
                </>
              )}

              {sceneIndex === 1 && (
                <>
                  <div className="grid grid-cols-2 gap-2.5 items-center">
                    <div className="space-y-1">
                      <div
                        className="w-24 h-28 mx-auto rounded-t-full overflow-hidden border-2 shadow-md bg-white/10 flex items-center justify-center"
                        style={{ borderColor: preset.accent }}
                      >
                        {groomImg ? (
                          <img src={groomImg} alt={project.groom_name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl font-semibold" style={headingFont}>
                            {project.groom_name[0]}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold" style={{ color: preset.accent }}>
                        {project.groom_name}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <div
                        className="w-24 h-28 mx-auto rounded-t-full overflow-hidden border-2 shadow-md bg-white/10 flex items-center justify-center"
                        style={{ borderColor: preset.accent }}
                      >
                        {brideImg ? (
                          <img src={brideImg} alt={project.bride_name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xl font-semibold" style={headingFont}>
                            {project.bride_name[0]}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold" style={{ color: preset.accent }}>
                        {project.bride_name}
                      </p>
                    </div>
                  </div>
                  <h3 className="text-2xl font-semibold italic" style={headingFont}>
                    {project.groom_name} &amp; {project.bride_name}
                  </h3>
                  <p className="text-[11px] opacity-85 line-clamp-2">{content.brideIntro}</p>
                </>
              )}

              {sceneIndex === 2 && (
                <>
                  <p className="text-[11px] uppercase tracking-[0.26em]" style={{ color: preset.accent }}>
                    Save The Date
                  </p>
                  <h3 className="text-2xl font-semibold" style={headingFont}>
                    {project.wedding_date || '18 November 2026'}
                  </h3>
                  <p className="text-xs opacity-85">{project.wedding_time || '7:00 PM Onwards'}</p>
                  <div
                    className="p-3 rounded-2xl border bg-black/25 space-y-1"
                    style={{ borderColor: preset.accent }}
                  >
                    <p className="text-sm font-semibold" style={{ color: preset.accent }}>
                      {project.venue_name || 'Taj Lake Palace, Udaipur'}
                    </p>
                    <p className="text-[11px] opacity-80">{project.venue_address}</p>
                  </div>
                </>
              )}

              {sceneIndex === 3 && (
                <>
                  <p className="text-[11px] uppercase tracking-[0.26em]" style={{ color: preset.accent }}>
                    Royal Festivities
                  </p>
                  <div className="space-y-2 text-left">
                    {featuredEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-2.5 rounded-xl border bg-black/25"
                        style={{ borderColor: `${preset.accent}88` }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold" style={{ color: preset.accent }}>
                            {ev.name}
                          </span>
                          <span className="text-[10px] opacity-75">{ev.time}</span>
                        </div>
                        <p className="text-[10px] opacity-80 truncate">{ev.venue}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {sceneIndex === 4 && (
                <>
                  {momentImg && (
                    <div
                      className="w-36 h-36 mx-auto rounded-2xl overflow-hidden border-2 shadow-xl"
                      style={{ borderColor: preset.accent }}
                    >
                      <img src={momentImg} alt="Our Moments" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <h3 className="text-2xl font-semibold italic" style={headingFont}>
                    {content.rsvpHeading || 'Kindly RSVP'}
                  </h3>
                  <p className="text-xs opacity-85 line-clamp-3">
                    {content.closingBlessing || 'We cannot wait to celebrate this joyous milestone with you.'}
                  </p>
                </>
              )}
            </div>

            {/* Bottom Playback Bar */}
            <div className="relative z-10 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold text-neutral-950 shadow-lg"
                style={{ backgroundColor: preset.accent }}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSceneIndex(0);
                  setIsPlaying(true);
                }}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
                title="Restart Reel"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Reel Style Presets & Convert Actions */}
        <div className="p-5 sm:p-6 flex flex-col justify-between overflow-y-auto space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-burgundy-50 text-burgundy-900 text-[11px] font-semibold mb-1.5">
                  <Clapperboard className="w-3.5 h-3.5" />
                  Instagram &amp; WhatsApp Reel Converter
                </div>
                <h2 className="font-heading text-2xl font-semibold text-burgundy-950">
                  Convert Template to Animated Reel
                </h2>
                <p className="text-xs text-dark-brown-600 mt-0.5">
                  Preview your edited wedding invitation as a vertical multi-scene reel, then apply these rich reel animations to your live site or export.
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

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-burgundy-900">
                Choose Reel Animation Style
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {REEL_PRESETS.map((item) => {
                  const selected = item.id === preset.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPresetId(item.id)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        selected
                          ? 'border-burgundy-950 bg-burgundy-50/70 shadow-sm'
                          : 'border-champagne-200 hover:border-antique-gold-400 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-5 h-5 rounded-full border shrink-0"
                          style={{ background: item.gradient, borderColor: item.accent }}
                        />
                        <span className="text-xs font-semibold text-burgundy-950">{item.label}</span>
                      </div>
                      <p className="text-[11px] text-champagne-700 mt-1">{item.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-champagne-200 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onApplyReelAnimations(preset.animations);
                onClose();
              }}
              className="btn-primary w-full py-2.5 text-xs justify-center"
            >
              <Wand2 className="w-4 h-4" />
              Apply Rich Reel Animations to Website &amp; Save
            </button>
            <button
              type="button"
              onClick={handleDownloadReelHtml}
              className="btn-secondary w-full py-2.5 text-xs justify-center"
            >
              <Download className="w-4 h-4" />
              Download Animated Reel HTML
            </button>
            <p className="text-[11px] text-center text-champagne-600 flex items-center justify-center gap-1">
              <Sparkles className="w-3 h-3 text-antique-gold-950" />
              Applies opening gate, 3D card flips, gold shimmer &amp; ambient particles automatically.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
