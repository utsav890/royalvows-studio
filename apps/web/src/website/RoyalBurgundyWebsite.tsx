import { useEffect, useRef, useState } from 'react';
import type { Project, WebsiteThemeConfig, WebsiteContentConfig, WebsiteSectionId } from '@/types';
import { LayoutRenderer } from './LayoutRenderer';
import { VeilIntroOverlay, FloatingCornerControls } from './CinematicElements';

interface RoyalBurgundyWebsiteProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  isPreview?: boolean;
  veilReplayKey?: number;
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
}

export function RoyalBurgundyWebsite({
  project,
  theme,
  content,
  isMobilePreview = false,
  isPreview = false,
  veilReplayKey = 0,
  selectedSection = null,
  onSelectSection,
}: RoyalBurgundyWebsiteProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [veilLifted, setVeilLifted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const veilEnabled = Boolean(content.enableVeilIntro);

  // Reset veil state when replayed or toggled on
  useEffect(() => {
    if (veilEnabled) {
      setVeilLifted(false);
    }
  }, [veilEnabled, veilReplayKey]);

  // Scroll-reveal & veiled-card IntersectionObserver
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const targets = root.querySelectorAll('.rv-reveal, .rv-card-veil');
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => {
        el.classList.add('is-visible');
        if (el.classList.contains('rv-card-veil')) el.classList.add('rv-card-veil--lifted');
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.classList.contains('rv-card-veil')) {
              entry.target.classList.add('rv-card-veil--lifted');
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [theme.layoutVariant, content.sections, content.events, content.enableCardVeil]);

  const handleLiftVeil = () => {
    setVeilLifted(true);
    if (content.musicUrl && audioRef.current) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const handleToggleMusic = () => {
    if (!content.musicUrl || !audioRef.current) {
      setIsPlaying((p) => !p);
      return;
    }
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const handleJumpToSection = (id: WebsiteSectionId) => {
    const target = containerRef.current?.querySelector(`[data-rv-section="${id}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const textColor = theme.textColor || '#291711';
  const bodyStyle = { fontFamily: `'${theme.bodyFont}', sans-serif` };
  const cssVars = {
    '--rv-primary': theme.primaryColor,
    '--rv-secondary': theme.secondaryColor,
    '--rv-bg': theme.backgroundColor,
    '--rv-accent': theme.accentColor,
    '--rv-text': textColor,
  } as React.CSSProperties;

  const enabledSections = content.sections
    .filter((s) => s.enabled && s.id !== 'moments')
    .map((s) => ({ id: s.id, label: s.label }));

  return (
    <div
      ref={containerRef}
      data-template={theme.templateId}
      data-layout={theme.layoutVariant}
      className="relative w-full min-h-full rounded-xl overflow-hidden shadow-inner border border-champagne-200"
      style={{ ...bodyStyle, ...cssVars, backgroundColor: theme.backgroundColor, color: textColor }}
    >
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      {veilEnabled && (
        <VeilIntroOverlay
          project={project}
          theme={theme}
          content={content}
          isLifted={veilLifted}
          isPreview={isPreview}
          onLift={handleLiftVeil}
        />
      )}

      <LayoutRenderer
        project={project}
        theme={theme}
        content={content}
        isMobilePreview={isMobilePreview}
        selectedSection={selectedSection}
        onSelectSection={onSelectSection}
      />

      <FloatingCornerControls
        hasMusic={Boolean(content.musicUrl)}
        isPlaying={isPlaying}
        onToggleMusic={handleToggleMusic}
        sections={enabledSections}
        isPreview={isPreview}
        onJumpToSection={handleJumpToSection}
      />
    </div>
  );
}
