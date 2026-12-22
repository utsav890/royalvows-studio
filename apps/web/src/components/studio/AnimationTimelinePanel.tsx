import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Square, Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import type { AnimationTimelineDocument, AnimationTrack } from '@/animation/AnimationTypes';
import { AnimationPlayer } from '@/animation/AnimationPlayer';
import { ANIMATION_EFFECTS } from '@/animation/AnimationEffects';

interface AnimationTimelinePanelProps {
  doc: AnimationTimelineDocument;
  previewRootRef: React.RefObject<HTMLDivElement>;
  onChange: (next: AnimationTimelineDocument) => void;
  autoPlayNonce?: number;
}

export function AnimationTimelinePanel({
  doc,
  previewRootRef,
  onChange,
  autoPlayNonce = 0,
}: AnimationTimelinePanelProps) {
  const playerRef = useRef<AnimationPlayer | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const player = new AnimationPlayer(previewRootRef.current, doc);
    playerRef.current = player;
    const unsub = player.subscribe((t, p) => {
      setTime(t);
      setPlaying(p);
    });
    return () => {
      unsub();
      player.destroy();
      playerRef.current = null;
    };
    // Recreate only on unmount/root mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    playerRef.current?.setRoot(previewRootRef.current);
  }, [previewRootRef]);

  useEffect(() => {
    playerRef.current?.setDocument(doc);
  }, [doc]);

  useEffect(() => {
    if (autoPlayNonce > 0 && playerRef.current) {
      playerRef.current.replay();
    }
  }, [autoPlayNonce]);

  const updateTrack = (id: string, patch: Partial<AnimationTrack>) => {
    const nextTracks = doc.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t));
    const maxEnd = nextTracks.reduce(
      (acc, t) => Math.max(acc, t.startTime + t.delay + Math.max(t.duration, 0.5)),
      6
    );
    onChange({
      ...doc,
      tracks: nextTracks,
      totalDuration: Number((maxEnd + 0.5).toFixed(2)),
    });
  };

  const duration = Math.max(1, doc.totalDuration);
  const playheadPct = Math.min(100, (time / duration) * 100);
  const rulerMarks = Array.from({ length: Math.ceil(duration) + 1 }, (_, i) => i).filter(
    (s) => s % (duration > 10 ? 2 : 1) === 0
  );

  return (
    <div className="rounded-xl border border-antique-gold-300 bg-[#1B0D12] text-[#F8EBD5] p-3 space-y-2.5">
      {/* Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (playing ? playerRef.current?.pause() : playerRef.current?.play())}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#C8A45D] text-[#240B13] text-[11px] font-bold"
          >
            {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            {playing ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={() => playerRef.current?.replay()}
            className="p-1 rounded bg-white/10 hover:bg-white/20"
            title="Replay timeline"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => playerRef.current?.stop()}
            className="p-1 rounded bg-white/10 hover:bg-white/20"
            title="Stop & restore"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
          <span className="ml-2 font-mono text-[11px] text-[#E8CFA0]">
            {time.toFixed(1)}s / {duration.toFixed(1)}s
          </span>
        </div>

        <div className="flex items-center gap-1 text-[10px]">
          <span className="opacity-70">Speed:</span>
          {[0.5, 1, 1.5, 2].map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setSpeed(sp);
                playerRef.current?.setSpeed(sp);
              }}
              className={`px-1.5 py-0.5 rounded font-semibold ${
                speed === sp ? 'bg-[#C8A45D] text-[#240B13]' : 'bg-white/10 hover:bg-white/20'
              }`}
            >
              {sp}×
            </button>
          ))}
        </div>
      </div>

      {/* Playhead Scrubber Ruler (aligned with track lane column) */}
      <div className="grid grid-cols-[160px_1fr_124px] items-center gap-2">
        <span className="text-[9px] uppercase tracking-wider text-[#E8CFA0]/60 font-semibold pl-1">
          Tracks
        </span>
        <div className="space-y-1">
          <div className="relative h-4 flex items-end text-[9px] font-mono text-[#E8CFA0]/75 select-none">
            {rulerMarks.map((s) => (
              <span
                key={s}
                style={{ left: `${Math.min(100, (s / duration) * 100)}%` }}
                className="absolute -translate-x-1/2"
              >
                {s}s
              </span>
            ))}
          </div>
          <input
            type="range"
            min={0}
            max={duration}
            step={0.05}
            value={time}
            onChange={(e) => playerRef.current?.seek(Number(e.target.value))}
            aria-label="Timeline playhead scrubber"
            className="w-full accent-[#C8A45D] h-1.5 cursor-pointer"
          />
        </div>
        <span className="text-[9px] uppercase tracking-wider text-[#E8CFA0]/60 font-semibold text-right pr-1">
          Effect
        </span>
      </div>
      {/* Track rows now use 160px for label column */}

      {/* Element Tracks */}
      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {doc.tracks.map((track) => {
          const leftPct = Math.min(95, (track.startTime / duration) * 100);
          const widthPct = Math.max(8, Math.min(100 - leftPct, (track.duration / duration) * 100));
          return (
            <div
              key={track.id}
              className="grid grid-cols-[160px_1fr_124px] items-center gap-2 text-[10px] py-1 border-b border-white/10 last:border-b-0"
            >
              {/* Track Label + Toggle */}
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => updateTrack(track.id, { enabled: !track.enabled })}
                  className="p-0.5 rounded hover:bg-white/10 shrink-0"
                  title={track.enabled ? 'Disable track' : 'Enable track'}
                >
                  {track.enabled ? (
                    <Eye className="w-3 h-3 text-[#C8A45D]" />
                  ) : (
                    <EyeOff className="w-3 h-3 opacity-40" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => updateTrack(track.id, { locked: !track.locked })}
                  className="p-0.5 rounded hover:bg-white/10 shrink-0"
                  title={track.locked ? 'Unlock track' : 'Lock track'}
                >
                  {track.locked ? (
                    <Lock className="w-2.5 h-2.5 text-amber-400" />
                  ) : (
                    <Unlock className="w-2.5 h-2.5 opacity-40" />
                  )}
                </button>
                <span className="truncate text-[#F8EBD5]/90 font-medium" title={track.label}>
                  {track.label}
                </span>
              </div>

              {/* Clip Track Lane */}
              <div className="relative h-6 rounded bg-white/5 overflow-hidden">
                {/* Playhead line */}
                <div
                  className="absolute inset-y-0 w-px bg-[#F3D882] z-20 pointer-events-none"
                  style={{ left: `${playheadPct}%` }}
                />
                {/* Clip bar */}
                <div
                  className={`absolute top-1 bottom-1 rounded flex items-center justify-between px-1.5 text-[9px] font-semibold overflow-hidden border ${
                    track.enabled
                      ? 'bg-[#641C2D] border-[#C8A45D] text-[#F8EBD5]'
                      : 'bg-white/10 border-white/20 text-white/40'
                  }`}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  title={`${track.effect} (${track.startTime}s → ${(track.startTime + track.duration).toFixed(1)}s)`}
                >
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#F3D882] shrink-0" />
                  <span className="mx-1 whitespace-nowrap overflow-hidden text-ellipsis">{ANIMATION_EFFECTS[track.effect]?.label || track.effect}</span>
                  <span className="w-1.5 h-1.5 rotate-45 bg-[#F3D882] shrink-0" />
                </div>
              </div>

              {/* Inline Start/Duration Edit */}
              <select
                value={track.effect}
                disabled={track.locked}
                onChange={(e) => {
                  const eff = ANIMATION_EFFECTS[e.target.value];
                  if (!eff) return;
                  updateTrack(track.id, {
                    effect: e.target.value,
                    keyframes: eff.keyframes.map((k) => ({ ...k })),
                  });
                }}
                className="bg-black/40 border border-white/15 rounded px-2 py-0.5 text-[9px] text-[#E8CFA0] focus:outline-none"
              >
                {Object.entries(ANIMATION_EFFECTS).map(([k, def]) => (
                  <option key={k} value={k}>
                    {def.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
}
