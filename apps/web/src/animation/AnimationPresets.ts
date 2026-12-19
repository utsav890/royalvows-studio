import type { WebsiteContentConfig } from '@/types';
import type { AnimationTimelineDocument, AnimationTrack } from './AnimationTypes';
import { ANIMATION_EFFECTS } from './AnimationEffects';

/**
 * Generate a complete, real timeline document for any of the 5 global presets.
 * Preserves stable section IDs and never uses arbitrary text selectors.
 */
export function buildTimelineForPreset(
  presetId: string,
  content: WebsiteContentConfig,
  speed: 'slow' | 'normal' | 'fast' = 'normal'
): AnimationTimelineDocument {
  const speedMult = speed === 'slow' ? 1.35 : speed === 'fast' ? 0.72 : 1;
  const enabledSections = content.sections.filter((s) => s.enabled);

  const effectOrderByPreset: Record<string, { main: string; easing: AnimationTrack['easing']; step: number; dur: number }> = {
    'royal-cinematic': { main: 'blur-reveal', easing: 'cubic-out', step: 1.0, dur: 1.4 },
    'traditional-grace': { main: 'slide-up', easing: 'ease-out', step: 0.9, dur: 1.1 },
    'floral-romance': { main: 'floating', easing: 'ease-in-out', step: 0.85, dur: 1.8 },
    'minimal-elegant': { main: 'fade-in', easing: 'ease-out', step: 0.65, dur: 0.85 },
    'golden-celebration': { main: 'zoom-in', easing: 'back-out', step: 0.75, dur: 1.0 },
  };

  const cfg = effectOrderByPreset[presetId] || effectOrderByPreset['royal-cinematic'];
  const tracks: AnimationTrack[] = [];

  enabledSections.forEach((sec, idx) => {
    const chosenEffect =
      idx === 0
        ? presetId === 'golden-celebration'
          ? 'zoom-in'
          : presetId === 'royal-cinematic'
            ? 'blur-reveal'
            : 'fade-in'
        : sec.id === 'couple'
          ? 'zoom-in'
          : sec.id === 'events'
            ? 'slide-up'
            : sec.id === 'moments'
              ? 'slide-left'
              : sec.id === 'footer'
                ? 'fade-in'
                : cfg.main;

    const def = ANIMATION_EFFECTS[chosenEffect] || ANIMATION_EFFECTS['fade-in'];
    const startTime = Number((idx * cfg.step * speedMult).toFixed(2));
    const duration = Number((cfg.dur * speedMult).toFixed(2));

    tracks.push({
      id: `trk-${sec.id}`,
      elementId: sec.id,
      pageId: sec.id,
      label: sec.label,
      type: def.category === 'continuous' ? 'continuous' : 'entrance',
      effect: chosenEffect,
      startTime,
      duration,
      delay: 0,
      easing: cfg.easing,
      iterations: def.category === 'continuous' ? 0 : 1,
      direction: def.category === 'continuous' ? 'alternate' : 'normal',
      fillMode: 'both',
      keyframes: def.keyframes.map((k) => ({ ...k })),
      enabled: true,
    });
  });

  const maxEnd = tracks.reduce(
    (acc, t) => Math.max(acc, t.startTime + t.delay + Math.max(t.duration, 1)),
    6
  );

  return {
    version: 1,
    presetId,
    totalDuration: Number((maxEnd + 0.5).toFixed(2)),
    tracks,
  };
}
