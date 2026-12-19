import type { AnimationTimelineDocument, AnimationTrack } from './AnimationTypes';
import { evaluateTrackAtTime, frameToCss } from './AnimationEffects';

type TimeListener = (timeSec: number, isPlaying: boolean) => void;

/**
 * Centralized requestAnimationFrame playback engine.
 * Drives live invitation DOM elements directly from a single deterministic clock.
 */
export class AnimationPlayer {
  private root: HTMLElement | null;
  private doc: AnimationTimelineDocument;
  private currentTime = 0;
  private speed = 1;
  private playing = false;
  private rafId: number | null = null;
  private lastTick = 0;
  private listeners = new Set<TimeListener>();
  private savedInlineStyles = new Map<HTMLElement, { transform: string; opacity: string; filter: string }>();

  constructor(root: HTMLElement | null, doc: AnimationTimelineDocument) {
    this.root = root;
    this.doc = doc;
  }

  public setRoot(root: HTMLElement | null) {
    this.restoreAll();
    this.root = root;
    if (this.playing || this.currentTime > 0) {
      this.renderFrame(this.currentTime);
    }
  }

  public setDocument(doc: AnimationTimelineDocument) {
    this.doc = doc;
    this.currentTime = Math.min(this.currentTime, this.getDuration());
    if (!this.playing && this.currentTime === 0) {
      this.restoreAll();
    } else {
      this.renderFrame(this.currentTime);
    }
    this.emit();
  }

  public subscribe(listener: TimeListener): () => void {
    this.listeners.add(listener);
    listener(this.currentTime, this.playing);
    return () => this.listeners.delete(listener);
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.currentTime, this.playing));
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public getDuration(): number {
    return Math.max(1, this.doc.totalDuration || 6);
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public setSpeed(speed: number) {
    this.speed = Math.max(0.25, Math.min(4, speed));
  }

  public play() {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      this.seek(this.getDuration());
      return;
    }
    if (this.currentTime >= this.getDuration()) {
      this.currentTime = 0;
    }
    if (this.playing) return;
    this.playing = true;
    this.lastTick = performance.now();
    this.emit();
    this.scheduleNextTick();
  }

  public resume() {
    this.play();
  }

  public pause() {
    this.playing = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.emit();
  }

  public stop() {
    this.pause();
    this.currentTime = 0;
    this.restoreAll();
    this.emit();
  }

  public replay() {
    this.pause();
    this.currentTime = 0;
    this.renderFrame(0);
    this.play();
  }

  public seek(timeSec: number) {
    this.currentTime = Math.max(0, Math.min(this.getDuration(), timeSec));
    this.renderFrame(this.currentTime);
    this.emit();
  }

  private scheduleNextTick() {
    if (!this.playing) return;
    this.rafId = requestAnimationFrame((now) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastTick) / 1000));
      this.lastTick = now;
      this.currentTime += dt * this.speed;

      if (this.currentTime >= this.getDuration()) {
        this.currentTime = this.getDuration();
        this.renderFrame(this.currentTime);
        this.pause();
        return;
      }

      this.renderFrame(this.currentTime);
      this.emit();
      this.scheduleNextTick();
    });
  }

  private findTarget(track: AnimationTrack): HTMLElement | null {
    if (!this.root) return null;
    const esc = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(track.elementId) : track.elementId;
    return (
      this.root.querySelector<HTMLElement>(`[data-rv-drag="${esc}"]`) ||
      this.root.querySelector<HTMLElement>(`[data-rv-section="${esc}"]`)
    );
  }

  public renderFrame(timeSec: number) {
    if (!this.root) return;
    this.doc.tracks.forEach((track) => {
      const el = this.findTarget(track);
      if (!el) return;
      if (!this.savedInlineStyles.has(el)) {
        this.savedInlineStyles.set(el, {
          transform: el.style.transform,
          opacity: el.style.opacity,
          filter: el.style.filter,
        });
      }
      if (!track.enabled) {
        const orig = this.savedInlineStyles.get(el);
        if (orig) {
          el.style.transform = orig.transform;
          el.style.opacity = orig.opacity;
          el.style.filter = orig.filter;
        }
        return;
      }
      const frame = evaluateTrackAtTime(track, timeSec);
      const css = frameToCss(frame);
      el.style.transform = css.transform;
      el.style.opacity = css.opacity;
      el.style.filter = css.filter;
    });
  }

  private restoreAll() {
    this.savedInlineStyles.forEach((orig, el) => {
      el.style.transform = orig.transform;
      el.style.opacity = orig.opacity;
      el.style.filter = orig.filter;
    });
  }

  public destroy() {
    this.pause();
    this.restoreAll();
    this.savedInlineStyles.clear();
    this.listeners.clear();
    this.root = null;
  }
}
