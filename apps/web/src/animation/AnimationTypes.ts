export type AnimationTrackType = 'entrance' | 'exit' | 'continuous' | 'transition';

export type AnimationEasing =
  | 'linear'
  | 'ease-in'
  | 'ease-out'
  | 'ease-in-out'
  | 'cubic-out'
  | 'back-out';

export interface AnimationKeyframe {
  /** Progress from 0 to 100 (%) within the track duration */
  progress: number;
  opacity?: number;
  translateX?: number;
  translateY?: number;
  scaleX?: number;
  scaleY?: number;
  rotate?: number;
  blur?: number;
}

export interface AnimationTrack {
  id: string;
  elementId: string;
  pageId: string;
  label: string;
  type: AnimationTrackType;
  effect: string;
  startTime: number; // seconds
  duration: number;  // seconds
  delay: number;     // seconds
  easing: AnimationEasing;
  iterations: number; // 1 = once, 0 = infinite
  direction: 'normal' | 'reverse' | 'alternate';
  fillMode: 'none' | 'forwards' | 'backwards' | 'both';
  keyframes: AnimationKeyframe[];
  enabled: boolean;
  locked?: boolean;
}

export interface AnimationTimelineDocument {
  version: 1;
  presetId: string;
  totalDuration: number; // seconds
  tracks: AnimationTrack[];
}

export interface EvaluatedFrame {
  opacity: number;
  translateX: number;
  translateY: number;
  scaleX: number;
  scaleY: number;
  rotate: number;
  blur: number;
}
