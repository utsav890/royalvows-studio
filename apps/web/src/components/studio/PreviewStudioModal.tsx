import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Monitor,
  Tablet,
  Smartphone,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { RoyalBurgundyWebsite } from '@/website/RoyalBurgundyWebsite';
import { VeilIntroOverlay } from '@/website/CinematicElements';

interface PreviewStudioModalProps {
  open: boolean;
  onClose: () => void;
  onOpenStandalone?: () => void;
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  animFocus?: { section?: WebsiteSectionId; kind?: string; nonce: number };
  replayKey?: number;
}

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export function PreviewStudioModal({
  open,
  onClose,
  onOpenStandalone,
  project,
  theme,
  content,
  animFocus,
  replayKey,
}: PreviewStudioModalProps) {
  const [device, setDevice] = useState<DeviceMode>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.5 | 2>(1);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [showGate, setShowGate] = useState(false);
  const [gateKey, setGateKey] = useState(0);
  const [introComplete, setIntroComplete] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const introTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (replayKey !== undefined) {
      setGateKey(replayKey);
    }
  }, [replayKey]);

  const enabledSections = useMemo(
    () => content.sections.filter((s) => s.enabled),
    [content.sections]
  );

  // Jump to selected scene inside preview scroll container
  const scrollToScene = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(enabledSections.length - 1, idx));
    setSceneIdx(safeIdx);
    if (!scrollRef.current) return;
    // Scene 1 (Hero) must always frame at the very top (scrollTop = 0)
    if (safeIdx === 0) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const sec = enabledSections[safeIdx];
    const target = scrollRef.current.querySelector<HTMLElement>(
      `[data-rv-section="${CSS.escape(sec.id)}"]`
    );
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Sequential cinematic playback timer — paused while intro gate is active
  useEffect(() => {
    if (!open || !isPlaying || showGate || enabledSections.length <= 1) return;
    const msPerScene = Math.round(4200 / speed);
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => {
        const next = prev + 1;
        if (next >= enabledSections.length) {
          setIsPlaying(false);
          return prev;
        }
        const sec = enabledSections[next];
        if (sec && scrollRef.current) {
          const el = scrollRef.current.querySelector<HTMLElement>(
            `[data-rv-section="${CSS.escape(sec.id)}"]`
          );
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return next;
      });
    }, msPerScene);
    return () => window.clearInterval(timer);
  }, [open, isPlaying, showGate, speed, enabledSections]);

  // Auto-complete intro overlay after a deterministic timer (fallback so it never freezes)
  useEffect(() => {
    if (!showGate || introComplete) return;
    introTimerRef.current = window.setTimeout(() => {
      setShowGate(false);
      setIntroComplete(true);
      setIsPlaying(true);
      setSceneIdx(0);
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
    }, 5000);
    return () => {
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
    };
  }, [showGate, introComplete]);

  // Sync optional background music
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !content.musicUrl) return;
    audio.muted = muted;
    if (open && isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [open, isPlaying, muted, content.musicUrl]);

  // Scene indicator sync via IntersectionObserver rooted at the scroll container.
  // Picks the section with the highest intersection ratio so the badge/dots
  // always match the visible scene. Includes bottom-of-scroll fallback.
  useEffect(() => {
    if (!open || !scrollRef.current) return;
    const root = scrollRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        if (showGate) return;
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const secId = visible[0].target.getAttribute('data-rv-section');
          if (secId) {
            const idx = enabledSections.findIndex((s) => s.id === secId);
            if (idx >= 0 && idx !== sceneIdx) {
              setSceneIdx(idx);
            }
          }
        }
      },
      { root, rootMargin: '-20% 0px -45% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] }
    );

    enabledSections.forEach((sec) => {
      const el = root.querySelector<HTMLElement>(`[data-rv-section="${CSS.escape(sec.id)}"]`);
      if (el) observer.observe(el);
    });

    // Bottom-of-scroll fallback: force final scene when near the bottom
    const onScroll = () => {
      if (showGate) return;
      const { scrollTop, clientHeight, scrollHeight } = root;
      if (scrollTop + clientHeight >= scrollHeight - 24) {
        const lastIdx = enabledSections.length - 1;
        if (sceneIdx !== lastIdx) setSceneIdx(lastIdx);
      }
    };
    root.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      root.removeEventListener('scroll', onScroll);
    };
  }, [open, showGate, sceneIdx, enabledSections]);

  useEffect(() => {
    if (!open) {
      setIsPlaying(false);
      setSceneIdx(0);
      setShowGate(false);
      return;
    }
    // Auto-play the active Opening Gate (Edit Content → Animations) when
    // Preview Studio opens, before revealing Scene 1 (Hero). Mirrors the
    // effective-gate resolution used by the template renderer (unset gate
    // falls back to royal-doors, or skip for the Udaipur Blue City layout),
    // so auto-play matches what "Play Intro" would show.
    const gate =
      content.animations?.openingGate ||
      (theme.layoutVariant === 'udaipur-blue-city' ? 'skip' : 'royal-doors');
    if (gate !== 'skip') {
      setGateKey((k) => k + 1);
      setShowGate(true);
      setIsPlaying(false);
      setSceneIdx(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep the preview pinned to the top while the intro gate overlay is active
  useEffect(() => {
    if (showGate && scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [showGate]);

  const handleGateLift = () => {
    setShowGate(false);
    setIsPlaying(true);
    setSceneIdx(0);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  if (!open) return null;

  const frameWidth =
    device === 'mobile' ? 'w-[390px] max-w-full' : device === 'tablet' ? 'w-[768px] max-w-full' : 'w-full max-w-5xl';

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#140A0D]/92 backdrop-blur-md flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Preview Studio"
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      {/* Top Studio Control Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#240B13] border-b border-[#C8A45D]/40 text-[#F8EBD5] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-heading text-base font-semibold tracking-wide text-[#E8CFA0] truncate">
            Preview Studio · {project.title}
          </span>
          <span className="hidden sm:inline-flex text-[11px] px-2 py-0.5 rounded-full bg-white/10 text-[#F8EBD5]/90">
            Scene {Math.min(sceneIdx + 1, enabledSections.length)}/{enabledSections.length}:{' '}
            {enabledSections[sceneIdx]?.label || 'Hero'}
          </span>
        </div>

        {/* Device Frame Switcher */}
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/30 border border-[#C8A45D]/30">
          {([
            { id: 'desktop' as const, label: 'Desktop', Icon: Monitor },
            { id: 'tablet' as const, label: 'Tablet', Icon: Tablet },
            { id: 'mobile' as const, label: 'Mobile', Icon: Smartphone },
          ]).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setDevice(id)}
              title={`${label} frame`}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                device === id
                  ? 'bg-[#C8A45D] text-[#240B13]'
                  : 'text-[#F8EBD5]/80 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{label}</span>
            </button>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {onOpenStandalone && (
            <button
              type="button"
              onClick={onOpenStandalone}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-medium text-[#F8EBD5]"
              title="Open standalone HTML in new tab"
            >
              Open HTML
            </button>
          )}
          {content.musicUrl && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F8EBD5]"
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#F8EBD5]"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-[#F8EBD5]"
          >
            <X className="w-4 h-4" />
            Close
          </button>
        </div>
      </header>

      {/* Main Preview Viewport */}
      <div className="flex-1 min-h-0 relative">
        <div
          ref={scrollRef}
          className={`absolute inset-0 overflow-y-auto overflow-x-clip flex justify-center ${
            showGate ? 'rv-scroll-lock' : ''
          } ${isFullscreen ? 'p-0' : 'p-4 sm:p-6'}`}
        >
          <div
            className={`${frameWidth} transition-all duration-300 mx-auto ${
              device === 'mobile'
                ? 'rounded-[2rem] border-[6px] border-[#291711] shadow-2xl overflow-hidden bg-white h-fit relative'
                : device === 'tablet'
                  ? 'rounded-2xl border-4 border-[#291711] shadow-2xl overflow-hidden bg-white h-fit relative'
                  : 'rounded-xl shadow-2xl overflow-hidden bg-white h-fit relative'
            }`}
          >
            <RoyalBurgundyWebsite
              project={project}
              theme={theme}
              content={content}
              isPreview
              isMobilePreview={device === 'mobile'}
              veilReplayKey={gateKey}
              animFocus={animFocus}
              onReplayAnimations={() => {
                setGateKey((k) => k + 1);
                setIsPlaying(false);
                setSceneIdx(0);
              }}
            />
          </div>
        </div>
        {/* Intro gate pinned to the visible preview-frame viewport (not the
            full scrollable template height) */}
        {showGate && (
          <div className="rv-gate-layer">
            <div className={`rv-gate-frame ${frameWidth}`}>
              <VeilIntroOverlay
                key={gateKey}
                project={project}
                theme={theme}
                content={content}
                isLifted={false}
                isPreview
                onLift={handleGateLift}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Cinematic Playback Scrubber */}
      <footer className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#240B13] border-t border-[#C8A45D]/40 text-[#F8EBD5] shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollToScene(sceneIdx - 1)}
            disabled={sceneIdx === 0}
            className="p-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40"
            title="Previous scene"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          {content.animations?.openingGate !== 'skip' && !showGate && (
            <button
              type="button"
              onClick={() => {
                setGateKey((k) => k + 1);
                setShowGate(true);
                setSceneIdx(0);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C8A45D] text-[#240B13] text-xs font-bold"
              title="Play opening gate intro"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Play Intro</span>
            </button>
          )}
          {(!content.animations?.openingGate || content.animations?.openingGate === 'skip' || showGate) && (
            <button
              type="button"
              onClick={() => {
                if (showGate) return;
                if (sceneIdx >= enabledSections.length - 1 && !isPlaying) {
                  scrollToScene(0);
                }
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C8A45D] text-[#240B13] text-xs font-bold"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Pause' : 'Play Invitation'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              scrollToScene(0);
            }}
            className="p-1.5 rounded bg-white/10 hover:bg-white/20"
            title="Restart"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToScene(sceneIdx + 1)}
            disabled={sceneIdx >= enabledSections.length - 1}
            className="p-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-40"
            title="Next scene"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Scene dots */}
        <div className="hidden md:flex items-center gap-1.5 overflow-x-auto max-w-md">
          {enabledSections.map((sec, idx) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToScene(idx)}
              title={sec.label}
              className={`h-2 rounded-full transition-all ${
                idx === sceneIdx ? 'w-6 bg-[#C8A45D]' : 'w-2 bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>

        {/* Speed selector */}
        <div className="flex items-center gap-1 text-[11px]">
          <span className="opacity-75 mr-1">Speed:</span>
          {([0.75, 1, 1.5, 2] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSpeed(s)}
              className={`px-2 py-0.5 rounded font-semibold ${
                speed === s ? 'bg-[#C8A45D] text-[#240B13]' : 'bg-white/10 text-[#F8EBD5]/80 hover:bg-white/20'
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
}
