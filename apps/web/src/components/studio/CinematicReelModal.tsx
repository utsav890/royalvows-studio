import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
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
}

export const REEL_PRESETS: ReelPreset[] = [
  {
    id: 'royal-palace',
    label: 'Royal Palace Reel',
    tagline: 'Palace doors · 3D flip · Gold sparkles',
    gradient: 'linear-gradient(160deg, #1b0b12 0%, #4f0e1c 50%, #21070d 100%)',
    accent: '#d4af37',
  },
  {
    id: 'udaipur-courtyard',
    label: 'Udaipur Courtyard Reel',
    tagline: 'Marigold arch · Curtain split · Petals',
    gradient: 'linear-gradient(160deg, #0f1c30 0%, #286fd1 52%, #13284a 100%)',
    accent: '#fbbf24',
  },
  {
    id: 'rose-velvet',
    label: 'Rose Velvet Reel',
    tagline: 'Pull pearls · Wax seal · Rose petals',
    gradient: 'linear-gradient(160deg, #2e0f1c 0%, #6d1f3a 50%, #220a14 100%)',
    accent: '#f4c2c2',
  },
  {
    id: 'midnight-starlight',
    label: 'Midnight Starlight Reel',
    tagline: 'Lotus bloom · Mandala · Floating diyas',
    gradient: 'linear-gradient(160deg, #09101d 0%, #152642 52%, #0a1426 100%)',
    accent: '#f5d061',
  },
];

const SCENES: {
  id: string;
  label: string;
  sectionId: string;
}[] = [
  { id: 'hero', label: 'Hero', sectionId: 'hero' },
  { id: 'blessings', label: 'Blessings', sectionId: 'blessings' },
  { id: 'couple', label: 'Couple Introduction', sectionId: 'couple' },
  { id: 'moments', label: 'Our Moments', sectionId: 'moments' },
  { id: 'events', label: 'Celebration Schedule', sectionId: 'events' },
  { id: 'venue', label: 'Venue & Countdown', sectionId: 'venue' },
  { id: 'closing', label: 'Grand Closing', sectionId: 'footer' },
];

const DURATION_OPTIONS = [15, 30, 45, 60] as const;

interface CinematicReelModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  onApplyReelAnimations: (animations: AnimationSettings) => void;
  onNavigateToRender?: (projectId: string, durationSec: number) => void;
}

export function CinematicReelModal({
  open,
  onClose,
  project,
  theme,
  content,
  onApplyReelAnimations: _onApplyReelAnimations,
  onNavigateToRender,
}: CinematicReelModalProps) {
  const defaultPresetId =
    theme.templateId === 'udaipur-blue-city' ? 'udaipur-courtyard' : 'royal-palace';
  const [presetId] = useState<string>(defaultPresetId);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [durationSec, setDurationSec] = useState(30);
  const [isMuted, setIsMuted] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sceneTimerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const preset = useMemo(
    () => REEL_PRESETS.find((p) => p.id === presetId) || REEL_PRESETS[0],
    [presetId]
  );

  const animations: AnimationSettings = content.animations || {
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
  const totalScenes = SCENES.length;
  const perSceneMs = Math.round((durationSec * 1000) / totalScenes);
  const progressStep = 100 / totalScenes;

  // Heading / body font CSS variables for the reel player
  const headingFont = {
    fontFamily: `'${theme.headingFont || 'Cormorant Garamond'}', Georgia, serif`,
  };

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

  // --- Lifecycle: reset when modal opens / preset changes ---
  useEffect(() => {
    if (!open) {
      setSceneIndex(0);
      setIsPlaying(false);
      clearTimers();
      return;
    }
    setSceneIndex(0);
    setIsPlaying(true);
    startSceneTimer();
  }, [open, presetId, durationSec]);

  // --- Audio ---
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (open && isPlaying && !isMuted && content.musicUrl) {
      audio.play().catch(() => undefined);
    } else {
      audio.pause();
    }
  }, [open, isPlaying, isMuted, content.musicUrl]);

  const clearTimers = () => {
    if (sceneTimerRef.current) window.clearInterval(sceneTimerRef.current);
    if (progressTimerRef.current) window.clearInterval(progressTimerRef.current);
    sceneTimerRef.current = null;
    progressTimerRef.current = null;
  };

  const startSceneTimer = () => {
    clearTimers();
    if (!isPlaying) return;
    let elapsed = 0;
    sceneTimerRef.current = window.setInterval(() => {
      elapsed += 100;
      if (elapsed >= perSceneMs) {
        elapsed = 0;
        setSceneIndex((prev) => (prev + 1) % totalScenes);
      }
    }, 100);
    progressTimerRef.current = window.setInterval(() => {
      // no-op; progress is derived from sceneIndex in render
    }, 100);
  };

  const goToScene = (idx: number) => {
    setSceneIndex(((idx % totalScenes) + totalScenes) % totalScenes);
    // Restart timer so new scene gets full duration
    if (isPlaying) startSceneTimer();
  };

  const previousScene = () => goToScene(sceneIndex - 1);
  const nextScene = () => goToScene(sceneIndex + 1);

  const handlePlayPause = () => {
    setIsPlaying((p) => {
      const next = !p;
      if (next) startSceneTimer();
      else clearTimers();
      return next;
    });
  };

  const handleRestart = () => {
    setSceneIndex(0);
    setIsPlaying(true);
    startSceneTimer();
  };

  const handleDurationChange = (sec: number) => {
    setDurationSec(sec);
    if (isPlaying) startSceneTimer();
  };

  const handleMuteToggle = () => setIsMuted((m) => !m);

  const handleTap = (e: React.MouseEvent, side: 'left' | 'right') => {
    e.stopPropagation();
    if (side === 'left') previousScene();
    else nextScene();
  };

  // --- Export / share readiness ---
  const handleDownloadReelHtml = () => {
    const reelContent: WebsiteContentConfig = {
      ...content,
      enableVeilIntro: true,
      enableFloatingPetals: animations.ambientParticles !== 'off',
      animations,
    };
    const html = generateStandaloneHtml(project, theme, reelContent);
    const slug = `${project.groom_name}-${project.bride_name}-reel`.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    triggerFileDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${slug}.html`);
  };

  const handleExportToRender = () => {
    setIsExporting(true);
    setExportProgress(0);
    const interval = window.setInterval(() => {
      setExportProgress((p) => {
        if (p >= 95) {
          window.clearInterval(interval);
          return 95;
        }
        return p + 5;
      });
    }, 150);
    // Route to /render with project ID and duration pre-selected
    setTimeout(() => {
      setIsExporting(false);
      setExportProgress(100);
      if (onNavigateToRender) {
        onNavigateToRender(project.id, durationSec);
      } else {
        window.location.href = `/render/${project.id}?reelDuration=${durationSec}`;
      }
    }, 1200);
  };

  const currentScene = SCENES[sceneIndex];
  const progressFilled = Math.min(100, ((sceneIndex + 1) / totalScenes) * 100);

  // --- Render a single scene ---
  const renderScene = () => {
    switch (currentScene.id) {
      case 'hero': {
        const blessing = content.hindiBlessing || 'श्री गणेशाय नमः';
        return (
          <>
            <div
              className="w-16 h-16 mx-auto rounded-full border-2 flex items-center justify-center text-2xl shadow-lg mb-3"
              style={{ borderColor: preset.accent, backgroundColor: 'rgba(255,255,255,0.08)' }}
            >
              ॐ
            </div>
            <p className="rv-reel-text text-xs tracking-[0.22em] uppercase rv-reel-accent mb-2">
              {blessing}
            </p>
            <h3 className="rv-reel-heading text-2xl font-semibold italic leading-tight mb-2">
              {content.announcement || 'Together with their families'}
            </h3>
            <p className="rv-reel-text text-xs opacity-80">{content.blessingSubtitle}</p>
          </>
        );
      }
      case 'blessings': {
        return (
          <>
            <div className="grid grid-cols-2 gap-3 items-center mb-3">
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
                <p className="rv-reel-text text-xs font-semibold rv-reel-accent">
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
                <p className="rv-reel-text text-xs font-semibold rv-reel-accent">
                  {project.bride_name}
                </p>
              </div>
            </div>
            <h3 className="rv-reel-heading text-2xl font-semibold italic mb-1">
              {project.groom_name} &amp; {project.bride_name}
            </h3>
            <p className="rv-reel-text text-[11px] opacity-85 line-clamp-2">
              {content.brideIntro}
            </p>
          </>
        );
      }
      case 'couple': {
        return (
          <>
            <p className="rv-reel-text text-[11px] uppercase tracking-[0.26em] rv-reel-accent mb-2">
              Save The Date
            </p>
            <h3 className="rv-reel-heading text-2xl font-semibold mb-1">
              {project.wedding_date || '18 November 2026'}
            </h3>
            <p className="rv-reel-text text-xs opacity-85">
              {project.wedding_time || '7:00 PM Onwards'}
            </p>
            <div
              className="p-3 rounded-2xl border bg-black/25 mt-3"
              style={{ borderColor: `${preset.accent}88` }}
            >
              <p className="rv-reel-text text-sm font-semibold rv-reel-accent">
                {project.venue_name || 'Taj Lake Palace, Udaipur'}
              </p>
              <p className="rv-reel-text text-[11px] opacity-80">{project.venue_address}</p>
            </div>
          </>
        );
      }
      case 'moments': {
        return (
          <>
            <p className="rv-reel-text text-[11px] uppercase tracking-[0.26em] rv-reel-accent mb-3">
              Royal Festivities
            </p>
            <div className="space-y-2 text-left w-full">
              {featuredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl border bg-black/25"
                  style={{ borderColor: `${preset.accent}88` }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="rv-reel-text text-xs font-semibold rv-reel-accent">
                      {ev.name}
                    </span>
                    <span className="rv-reel-text text-[10px] opacity-75">{ev.time}</span>
                  </div>
                  <p className="rv-reel-text text-[10px] opacity-80 truncate">{ev.venue}</p>
                </div>
              ))}
            </div>
          </>
        );
      }
      case 'events': {
        // Celebration schedule — reuse featured events if available
        return (
          <>
            <p className="rv-reel-text text-[11px] uppercase tracking-[0.26em] rv-reel-accent mb-3">
              Celebration Schedule
            </p>
            <div className="space-y-2 text-left w-full">
              {featuredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl border bg-black/25"
                  style={{ borderColor: `${preset.accent}88` }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="rv-reel-text text-xs font-semibold rv-reel-accent">
                      {ev.name}
                    </span>
                    <span className="rv-reel-text text-[10px] opacity-75">{ev.time}</span>
                  </div>
                  <p className="rv-reel-text text-[10px] opacity-80 truncate">{ev.venue}</p>
                </div>
              ))}
            </div>
          </>
        );
      }
      case 'venue': {
        return (
          <>
            <p className="rv-reel-text text-[11px] uppercase tracking-[0.26em] rv-reel-accent mb-2">
              Venue &amp; Countdown
            </p>
            <h3 className="rv-reel-heading text-2xl font-semibold mb-1">
              {project.venue_name || 'Royal Venue'}
            </h3>
            <p className="rv-reel-text text-xs opacity-85">
              {project.venue_address || 'Celebrate with us in royal splendour'}
            </p>
            <div className="mt-4 flex justify-center gap-2 text-xs font-mono text-antique-gold-950">
              <span className="bg-white/10 px-2 py-1 rounded">DD</span>
              <span className="text-[10px] opacity-70">:</span>
              <span className="bg-white/10 px-2 py-1 rounded">HH</span>
              <span className="text-[10px] opacity-70">:</span>
              <span className="bg-white/10 px-2 py-1 rounded">MM</span>
              <span className="text-[10px] opacity-70">:</span>
              <span className="bg-white/10 px-2 py-1 rounded">SS</span>
            </div>
          </>
        );
      }
      case 'closing': {
        return (
          <>
            {momentImg && (
              <div
                className="w-36 h-36 mx-auto rounded-2xl overflow-hidden border-2 shadow-xl mb-3"
                style={{ borderColor: preset.accent }}
              >
                <img src={momentImg} alt="Our Moments" className="w-full h-full object-cover" />
              </div>
            )}
            <h3 className="rv-reel-heading text-2xl font-semibold italic mb-2">
              {content.rsvpHeading || 'Kindly RSVP'}
            </h3>
            <p className="rv-reel-text text-xs opacity-85 line-clamp-3">
              {content.closingBlessing || 'We cannot wait to celebrate this joyous milestone with you.'}
            </p>
          </>
        );
      }
      default:
        return null;
    }
  };

  // --- Particle layer based on ambientParticles setting ---
  const renderParticles = () => {
    const type = animations.ambientParticles || 'subtle-glow';
    const count = 12;
    const particles = [];
    for (let i = 0; i < count; i++) {
      const left = 10 + (i * 37) % 85;
      const top = 10 + (i * 53) % 85;
      const size = 6 + (i % 8);
      const delay = -(i % 6);
      let color: string;
      let animClass = 'rv-reel-particle';
      switch (type) {
        case 'gold-sparkles':
          color = 'radial-gradient(circle, #F5D061 0%, #C5A059 70%, transparent 100%)';
          animClass += ' rv-particle-sparkle';
          break;
        case 'marigold-petals':
          color = i % 2 === 0 ? '#E89B2D' : '#C94B5A';
          animClass += ' rv-particle-petal';
          break;
        case 'rose-petals':
          color = i % 2 === 0 ? '#F4C2C2' : '#E879F9';
          animClass += ' rv-particle-petal';
          break;
        case 'diya-lights':
          color = 'radial-gradient(circle, #FDE047 0%, #F59E0B 70%, transparent 100%)';
          animClass += ' rv-particle-diya';
          break;
        default:
          color = 'radial-gradient(circle, rgba(197,160,89,0.3) 0%, transparent 100%)';
          animClass += ' rv-particle-glow';
      }
      particles.push(
        <span
          key={i}
          className={animClass}
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: `${size}px`,
            height: `${size}px`,
            background: color,
            animationDelay: `${delay}s`,
          }}
        />
      );
    }
    return <div className="rv-reel-particles" aria-hidden="true">{particles}</div>;
  };

  if (!open) return null;

  return (
    <div
      className="rv-reel-player"
      role="dialog"
      aria-modal="true"
      aria-label="Cinematic Wedding Reel"
      onClick={handleCloseBackground}
    >
      {content.musicUrl && (
        <audio ref={audioRef} src={content.musicUrl} loop preload="none" />
      )}
      <div className="rv-reel-overlay" />

      {/* Top-right export / share readiness */}
      <div className="rv-reel-export-wrap">
        <button
          type="button"
          onClick={handleExportToRender}
          disabled={isExporting}
          className="rv-reel-btn rv-reel-btn-icon secondary"
          title="Export to Video Render"
        >
          <ExternalLink className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleDownloadReelHtml}
          className="rv-reel-btn rv-reel-btn-icon secondary"
          title="Download Reel HTML"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>

      {/* Export progress indicator */}
      {isExporting && (
        <div className="rv-reel-progress-indicator">
          {exportProgress >= 100 ? 'Redirecting to render…' : `Preparing reel ${exportProgress}%…`}
        </div>
      )}

      {/* Reel stage — 9:16 vertical frame */}
      <div className="rv-reel-stage" ref={stageRef}>
        {/* Ken Burns background */}
        {heroBg && (
          <div
            className="rv-reel-kb-bg"
            style={{ backgroundImage: `url('${heroBg}')` }}
            aria-hidden="true"
          />
        )}

        {/* Tap zones — left = previous, right = next */}
        <div
          className="absolute inset-0 z-20"
          onPointerDown={(e) => {
            if (!stageRef.current) return;
            const rect = stageRef.current.getBoundingClientRect();
            const midX = rect.left + rect.width / 2;
            handleTap(e, e.clientX < midX ? 'left' : 'right');
          }}
        />

        {/* Scene label */}
        <div className="rv-reel-scene-label">{currentScene.label}</div>

        {/* Scene content with crossfade */}
        <div className="rv-reel-scenes">
          {SCENES.map((scene, i) => (
            <div
              key={scene.id}
              className={`rv-reel-scene ${i === sceneIndex ? 'active' : i === sceneIndex - 1 || i === totalScenes - 1 ? 'exit' : ''}`}
              style={{ zIndex: i === sceneIndex ? 2 : 1 }}
            >
              {i === sceneIndex && renderScene()}
            </div>
          ))}
        </div>

        {/* Particle layer */}
        {renderParticles()}

        {/* Segmented progress bar */}
        <div className="rv-reel-progress-wrap">
          {SCENES.map((_, i) => (
            <div
              key={i}
              className="rv-reel-progress-segment"
              onClick={() => goToScene(i)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') goToScene(i);
              }}
            >
              <div
                className="rv-reel-progress-fill"
                style={{
                  width: i < sceneIndex ? '100%' : i === sceneIndex ? `${Math.min(100, progressFilled - i * progressStep)}%` : '0%',
                }}
              />
            </div>
          ))}
        </div>

        {/* Playback controls */}
        <div className="rv-reel-controls">
          {/* Duration selector */}
          <div className="rv-reel-duration-wrap">
            {DURATION_OPTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleDurationChange(sec)}
                className={`rv-reel-duration-btn ${durationSec === sec ? 'active' : ''}`}
                title={`${sec}s reel`}
              >
                {sec}s
              </button>
            ))}
          </div>

          {/* Mute toggle */}
          {content.musicUrl && (
            <div className="rv-reel-mute-wrap">
              <button
                type="button"
                onClick={handleMuteToggle}
                className="rv-reel-mute-btn"
                title={isMuted ? 'Unmute music' : 'Mute music'}
              >
                {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                <span>{isMuted ? 'Muted' : 'Sound'}</span>
              </button>
            </div>
          )}

          <div className="rv-reel-control-row">
            <button
              type="button"
              onClick={handleRestart}
              className="rv-reel-btn rv-reel-btn-icon secondary"
              title="Restart Reel"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handlePlayPause}
              className="rv-reel-btn"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 z-30 p-2 rounded-lg bg-black/40 hover:bg-black/60 text-white"
        aria-label="Close Reel"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );

  function handleCloseBackground(e: React.MouseEvent) {
    // Only close if clicking the backdrop, not inner content
    if (e.target === e.currentTarget) onClose();
  }
}
