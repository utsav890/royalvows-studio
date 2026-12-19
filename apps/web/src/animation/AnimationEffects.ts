import type { AnimationEasing, AnimationKeyframe, AnimationTrack, EvaluatedFrame } from './AnimationTypes';

export const DEFAULT_FRAME: EvaluatedFrame = {
  opacity: 1,
  translateX: 0,
  translateY: 0,
  scaleX: 1,
  scaleY: 1,
  rotate: 0,
  blur: 0,
};

/** Pure easing curves — deterministic across both live DOM & Remotion frame rendering */
export function applyEasing(t: number, easing: AnimationEasing): number {
  const x = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'ease-in':
      return x * x;
    case 'ease-out':
      return 1 - (1 - x) * (1 - x);
    case 'ease-in-out':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'cubic-out':
      return 1 - Math.pow(1 - x, 3);
    case 'back-out': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    case 'linear':
    default:
      return x;
  }
}

/** Reusable Keyframe Effect Library (Entrance, Exit, Continuous, Transitions) */
export const ANIMATION_EFFECTS: Record<string, { label: string; category: string; keyframes: AnimationKeyframe[] }> = {
  // Entrance
  'fade-in': {
    label: 'Fade In',
    category: 'entrance',
    keyframes: [{ progress: 0, opacity: 0 }, { progress: 100, opacity: 1 }],
  },
  'slide-up': {
    label: 'Slide Up',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, translateY: 36 },
      { progress: 100, opacity: 1, translateY: 0 },
    ],
  },
  'slide-down': {
    label: 'Slide Down',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, translateY: -36 },
      { progress: 100, opacity: 1, translateY: 0 },
    ],
  },
  'slide-left': {
    label: 'Slide Left',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, translateX: 40 },
      { progress: 100, opacity: 1, translateX: 0 },
    ],
  },
  'slide-right': {
    label: 'Slide Right',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, translateX: -40 },
      { progress: 100, opacity: 1, translateX: 0 },
    ],
  },
  'zoom-in': {
    label: 'Zoom In',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, scaleX: 0.85, scaleY: 0.85 },
      { progress: 100, opacity: 1, scaleX: 1, scaleY: 1 },
    ],
  },
  'zoom-out': {
    label: 'Zoom Out',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, scaleX: 1.15, scaleY: 1.15 },
      { progress: 100, opacity: 1, scaleX: 1, scaleY: 1 },
    ],
  },
  'rotate-in': {
    label: 'Rotate In',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, rotate: -6, scaleX: 0.94, scaleY: 0.94 },
      { progress: 100, opacity: 1, rotate: 0, scaleX: 1, scaleY: 1 },
    ],
  },
  'blur-reveal': {
    label: 'Blur Reveal',
    category: 'entrance',
    keyframes: [
      { progress: 0, opacity: 0, blur: 10, scaleX: 1.03, scaleY: 1.03 },
      { progress: 100, opacity: 1, blur: 0, scaleX: 1, scaleY: 1 },
    ],
  },
  // Exit
  'fade-out': {
    label: 'Fade Out',
    category: 'exit',
    keyframes: [{ progress: 0, opacity: 1 }, { progress: 100, opacity: 0 }],
  },
  'slide-out': {
    label: 'Slide Out',
    category: 'exit',
    keyframes: [
      { progress: 0, opacity: 1, translateY: 0 },
      { progress: 100, opacity: 0, translateY: -30 },
    ],
  },
  'blur-out': {
    label: 'Blur Out',
    category: 'exit',
    keyframes: [
      { progress: 0, opacity: 1, blur: 0 },
      { progress: 100, opacity: 0, blur: 8 },
    ],
  },
  // Continuous
  floating: {
    label: 'Floating',
    category: 'continuous',
    keyframes: [
      { progress: 0, translateY: 0 },
      { progress: 50, translateY: -8 },
      { progress: 100, translateY: 0 },
    ],
  },
  'gentle-sway': {
    label: 'Gentle Sway',
    category: 'continuous',
    keyframes: [
      { progress: 0, rotate: -2 },
      { progress: 50, rotate: 2 },
      { progress: 100, rotate: -2 },
    ],
  },
  pulse: {
    label: 'Pulse',
    category: 'continuous',
    keyframes: [
      { progress: 0, scaleX: 1, scaleY: 1 },
      { progress: 50, scaleX: 1.04, scaleY: 1.04 },
      { progress: 100, scaleX: 1, scaleY: 1 },
    ],
  },
  'slow-zoom': {
    label: 'Slow Zoom',
    category: 'continuous',
    keyframes: [
      { progress: 0, scaleX: 1, scaleY: 1 },
      { progress: 100, scaleX: 1.08, scaleY: 1.08 },
    ],
  },
  // Transitions
  crossfade: {
    label: 'Crossfade',
    category: 'transition',
    keyframes: [{ progress: 0, opacity: 0 }, { progress: 100, opacity: 1 }],
  },
  wipe: {
    label: 'Cinematic Wipe',
    category: 'transition',
    keyframes: [
      { progress: 0, opacity: 0, translateX: -24 },
      { progress: 100, opacity: 1, translateX: 0 },
    ],
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Deterministic keyframe interpolation at exact timestamp `timeSec` */
export function evaluateTrackAtTime(track: AnimationTrack, timeSec: number): EvaluatedFrame {
  if (!track.enabled || track.keyframes.length === 0 || track.duration <= 0) {
    return { ...DEFAULT_FRAME };
  }

  const start = track.startTime + (track.delay || 0);
  const elapsed = timeSec - start;

  if (elapsed < 0) {
    if (track.fillMode === 'backwards' || track.fillMode === 'both') {
      return keyframeToFrame(track.keyframes[0]);
    }
    return { ...DEFAULT_FRAME };
  }

  const totalRun = track.iterations === 0 ? Infinity : track.duration * Math.max(1, track.iterations);
  let localProgress: number;

  if (elapsed >= totalRun) {
    if (track.fillMode === 'forwards' || track.fillMode === 'both') {
      return keyframeToFrame(track.keyframes[track.keyframes.length - 1]);
    }
    return { ...DEFAULT_FRAME };
  } else {
    const cycle = elapsed / track.duration;
    const cycleIndex = Math.floor(cycle);
    let raw = cycle - cycleIndex;
    if (track.direction === 'reverse' || (track.direction === 'alternate' && cycleIndex % 2 === 1)) {
      raw = 1 - raw;
    }
    localProgress = applyEasing(raw, track.easing) * 100;
  }

  const sorted = [...track.keyframes].sort((a, b) => a.progress - b.progress);
  let prev = sorted[0];
  let next = sorted[sorted.length - 1];

  for (let i = 0; i < sorted.length - 1; i++) {
    if (localProgress >= sorted[i].progress && localProgress <= sorted[i + 1].progress) {
      prev = sorted[i];
      next = sorted[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, next.progress - prev.progress);
  const f = Math.max(0, Math.min(1, (localProgress - prev.progress) / span));

  return {
    opacity: lerp(prev.opacity ?? 1, next.opacity ?? 1, f),
    translateX: lerp(prev.translateX ?? 0, next.translateX ?? 0, f),
    translateY: lerp(prev.translateY ?? 0, next.translateY ?? 0, f),
    scaleX: lerp(prev.scaleX ?? 1, next.scaleX ?? 1, f),
    scaleY: lerp(prev.scaleY ?? 1, next.scaleY ?? 1, f),
    rotate: lerp(prev.rotate ?? 0, next.rotate ?? 0, f),
    blur: lerp(prev.blur ?? 0, next.blur ?? 0, f),
  };
}

function keyframeToFrame(kf: AnimationKeyframe): EvaluatedFrame {
  return {
    opacity: kf.opacity ?? 1,
    translateX: kf.translateX ?? 0,
    translateY: kf.translateY ?? 0,
    scaleX: kf.scaleX ?? 1,
    scaleY: kf.scaleY ?? 1,
    rotate: kf.rotate ?? 0,
    blur: kf.blur ?? 0,
  };
}

/** Convert an EvaluatedFrame into inline CSS transform/opacity/filter strings */
export function frameToCss(frame: EvaluatedFrame): { transform: string; opacity: string; filter: string } {
  const parts: string[] = [];
  if (Math.abs(frame.translateX) > 0.01 || Math.abs(frame.translateY) > 0.01) {
    parts.push(`translate(${frame.translateX.toFixed(2)}px, ${frame.translateY.toFixed(2)}px)`);
  }
  if (Math.abs(frame.scaleX - 1) > 0.001 || Math.abs(frame.scaleY - 1) > 0.001) {
    parts.push(`scale(${frame.scaleX.toFixed(3)}, ${frame.scaleY.toFixed(3)})`);
  }
  if (Math.abs(frame.rotate) > 0.01) {
    parts.push(`rotate(${frame.rotate.toFixed(2)}deg)`);
  }
  return {
    transform: parts.join(' '),
    opacity: frame.opacity.toFixed(3),
    filter: frame.blur > 0.05 ? `blur(${frame.blur.toFixed(2)}px)` : '',
  };
}
