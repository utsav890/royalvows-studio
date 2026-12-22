import { useEffect, useRef, useState } from 'react';
import type {
  Project,
  WebsiteThemeConfig,
  WebsiteContentConfig,
  WebsiteSectionId,
  ElementStyleConfig,
} from '@/types';
import { LayoutRenderer } from './LayoutRenderer';
import { VeilIntroOverlay, FloatingCornerControls, scopeSectionCss, sanitizeCustomHtml } from './CinematicElements';
import type { CeremonyCanvasApi } from './CeremonyCardCanvas';
import { createAnimationEngine } from './animationEngine';
import { DEFAULT_ANIMATIONS, INTENSITY_MODIFIERS, SPEED_MODIFIERS } from './defaults';
import { resolveElementStyle, resolveElementPosition } from './designDocument';
import { Play, Pause } from 'lucide-react';

// 8-Point Resize Handle Component
type ResizeHandleType = 'tl' | 'tc' | 'tr' | 'ml' | 'mr' | 'bl' | 'bc' | 'br';

function ResizeHandle({
  handle,
  selectedElementId,
  selBox,
  content,
  onUpdateElementStyle,
  onUpdateElementPosition,
  snapToGrid,
  zoom,
  containerRef,
  setSnapLines,
  setResizeTooltip,
}: {
  handle: ResizeHandleType;
  selectedElementId: string;
  selBox: { left: number; top: number; width: number; height: number };
  content: WebsiteContentConfig;
  onUpdateElementStyle?: (id: string, patch: Partial<ElementStyleConfig>) => void;
  onUpdateElementPosition?: (id: string, pos: { x: number; y: number }) => void;
  snapToGrid?: boolean;
  zoom?: number;
  containerRef: React.RefObject<HTMLDivElement | null>;
  setSnapLines: (lines: { type: 'h' | 'v'; pos: number }[]) => void;
  setResizeTooltip: (tip: { x: number; y: number; text: string } | null) => void;
}) {
  if (!onUpdateElementStyle) return null;

  const styles = content.elementStyles?.[selectedElementId] || {};
  const positions = content.elementPositions?.[selectedElementId] || { x: 0, y: 0 };
  const initWidth = styles.width ?? selBox.width;
  const initHeight = styles.height ?? selBox.height;
  const aspectRatio = initHeight / initWidth;
  const scale = (zoom ?? 100) / 100;

  const handlePositions: Record<ResizeHandleType, { x: string; y: string; cursor: string }> = {
    tl: { x: '-left-1.5', y: '-top-1.5', cursor: 'nwse-resize' },
    tc: { x: 'left-1/2 -translate-x-1/2', y: '-top-1.5', cursor: 'ns-resize' },
    tr: { x: '-right-1.5', y: '-top-1.5', cursor: 'nesw-resize' },
    ml: { x: '-left-1.5', y: 'top-1/2 -translate-y-1/2', cursor: 'ew-resize' },
    mr: { x: '-right-1.5', y: 'top-1/2 -translate-y-1/2', cursor: 'ew-resize' },
    bl: { x: '-left-1.5', y: '-bottom-1.5', cursor: 'nesw-resize' },
    bc: { x: 'left-1/2 -translate-x-1/2', y: '-bottom-1.5', cursor: 'ns-resize' },
    br: { x: '-right-1.5', y: '-bottom-1.5', cursor: 'nwse-resize' },
  };

  const pos = handlePositions[handle] || handlePositions.tl;

  const isLeftHandle = (h: ResizeHandleType) => h.startsWith('l') || h === 'tl' || h === 'bl';
  const isRightHandle = (h: ResizeHandleType) => h.startsWith('r') || h === 'tr' || h === 'br';
  const isTopHandle = (h: ResizeHandleType) => h.startsWith('t') || h === 'tl' || h === 'tr';
  const isBottomHandle = (h: ResizeHandleType) => h.startsWith('b') || h === 'bl' || h === 'br';
  const isCornerHandle = (h: ResizeHandleType) => h.length === 2 && !h.includes('c');

  return (
    <div
      onPointerDown={(e) => {
        e.stopPropagation();
        const startX = e.clientX;
        const startY = e.clientY;
        const initW = initWidth;
        const initH = initHeight;
        const initX = positions.x;
        const initY = positions.y;
        const lockAspect = e.shiftKey;
        const fromCenter = e.altKey;

        const onMove = (ev: PointerEvent) => {
          const dx = (ev.clientX - startX) / scale;
          const dy = (ev.clientY - startY) / scale;

          let newW = initW;
          let newH = initH;
          let newX = initX;
          let newY = initY;

          // Horizontal resizing
          if (isLeftHandle(handle) || isRightHandle(handle) || handle === 'tc' || handle === 'bc') {
            if (isLeftHandle(handle)) {
              if (handle !== 'tc' && handle !== 'bc') {
                const deltaW = -dx * (fromCenter ? 2 : 1);
                newW = Math.max(20, initW + deltaW);
                if (!fromCenter) newX = initX - (newW - initW);
              } else {
                newW = Math.max(20, initW + dx * (handle === 'tc' ? -1 : 1));
              }
            } else {
              const deltaW = dx * (fromCenter ? 2 : 1);
              newW = Math.max(20, initW + deltaW);
            }
          }

          // Vertical resizing
          if (isTopHandle(handle) || isBottomHandle(handle) || handle === 'ml' || handle === 'mr') {
            if (isTopHandle(handle)) {
              if (handle !== 'ml' && handle !== 'mr') {
                const deltaH = -dy * (fromCenter ? 2 : 1);
                newH = Math.max(20, initH + deltaH);
                if (!fromCenter) newY = initY - (newH - initH);
              }
            } else {
              const deltaH = dy * (fromCenter ? 2 : 1);
              newH = Math.max(20, initH + deltaH);
            }
          }

          // Apply aspect ratio lock (Shift key)
          if (lockAspect && aspectRatio > 0) {
            if (isCornerHandle(handle) || handle === 'tc' || handle === 'bc') {
              newH = newW * aspectRatio;
              if (handle === 'tl' || handle === 'bl' || handle === 'tc') newY = initY - (newH - initH);
            } else if (handle === 'ml' || handle === 'mr') {
              newW = newH / aspectRatio;
              if (handle === 'ml') newX = initX - (newW - initW);
            }
          }

          // Snap to grid
          if (snapToGrid) {
            newW = Math.round(newW / 8) * 8;
            newH = Math.round(newH / 8) * 8;
            newX = Math.round(newX / 8) * 8;
            newY = Math.round(newY / 8) * 8;
          }

          // Smart alignment snap lines during resize (only when snap toggle is on)
          const snapLines: { type: 'h' | 'v'; pos: number }[] = [];
          if (snapToGrid) {
            const SNAP_THRESHOLD = 6;
            const container = containerRef.current;
            const containerRect = container ? container.getBoundingClientRect() : null;
            const centerX = containerRect ? (containerRect.left + containerRect.width / 2) / scale : 0;
            const centerY = containerRect ? (containerRect.top + containerRect.height / 2) / scale : 0;

            const selWidth = newW;
            const selHeight = newH;

            const siblings: { left: number; right: number; top: number; bottom: number; cx: number; cy: number }[] = [];
            container?.querySelectorAll<HTMLElement>('[data-rv-drag]').forEach((sib: HTMLElement) => {
              const sid = sib.getAttribute('data-rv-drag');
              if (!sid || sid === selectedElementId) return;
              const r = sib.getBoundingClientRect();
              const s = content.elementStyles?.[sid] || {};
              const sW = s.width ?? r.width / scale;
              const sH = s.height ?? r.height / scale;
              const sx = content.elementPositions?.[sid]?.x ?? 0;
              const sy = content.elementPositions?.[sid]?.y ?? 0;
              siblings.push({ left: sx, right: sx + sW, top: sy, bottom: sy + sH, cx: sx + sW / 2, cy: sy + sH / 2 });
            });

            const candLeft = newX;
            const candRight = newX + selWidth;
            const candTop = newY;
            const candBottom = newY + selHeight;
            const candCx = newX + selWidth / 2;
            const candCy = newY + selHeight / 2;

            const snapVal = (val: number, target: number) => Math.abs(val - target) <= SNAP_THRESHOLD ? target : val;

            if (Math.abs(candCx - centerX) <= SNAP_THRESHOLD) { newX = snapVal(candCx, centerX) - selWidth / 2; snapLines.push({ type: 'v', pos: centerX }); }
            if (Math.abs(candCy - centerY) <= SNAP_THRESHOLD) { newY = snapVal(candCy, centerY) - selHeight / 2; snapLines.push({ type: 'h', pos: centerY }); }

            siblings.forEach(s => {
              if (Math.abs(candLeft - s.left) <= SNAP_THRESHOLD) { newX = s.left; snapLines.push({ type: 'v', pos: s.left }); }
              if (Math.abs(candLeft - s.right) <= SNAP_THRESHOLD) { newX = s.right; snapLines.push({ type: 'v', pos: s.right }); }
              if (Math.abs(candLeft - s.cx) <= SNAP_THRESHOLD) { newX = s.cx - selWidth / 2; snapLines.push({ type: 'v', pos: s.cx }); }
              if (Math.abs(candRight - s.left) <= SNAP_THRESHOLD) { newX = s.left - selWidth; snapLines.push({ type: 'v', pos: s.left - selWidth }); }
              if (Math.abs(candRight - s.right) <= SNAP_THRESHOLD) { newX = s.right - selWidth; snapLines.push({ type: 'v', pos: s.right - selWidth }); }
              if (Math.abs(candRight - s.cx) <= SNAP_THRESHOLD) { newX = s.cx - selWidth / 2; snapLines.push({ type: 'v', pos: s.cx - selWidth / 2 }); }
              if (Math.abs(candTop - s.top) <= SNAP_THRESHOLD) { newY = s.top; snapLines.push({ type: 'h', pos: s.top }); }
              if (Math.abs(candTop - s.bottom) <= SNAP_THRESHOLD) { newY = s.bottom; snapLines.push({ type: 'h', pos: s.bottom }); }
              if (Math.abs(candTop - s.cy) <= SNAP_THRESHOLD) { newY = s.cy - selHeight / 2; snapLines.push({ type: 'h', pos: s.cy - selHeight / 2 }); }
              if (Math.abs(candBottom - s.top) <= SNAP_THRESHOLD) { newY = s.top - selHeight; snapLines.push({ type: 'h', pos: s.top - selHeight }); }
              if (Math.abs(candBottom - s.bottom) <= SNAP_THRESHOLD) { newY = s.bottom - selHeight; snapLines.push({ type: 'h', pos: s.bottom - selHeight }); }
              if (Math.abs(candBottom - s.cy) <= SNAP_THRESHOLD) { newY = s.cy - selHeight / 2; snapLines.push({ type: 'h', pos: s.cy - selHeight / 2 }); }
            });
          }

          setSnapLines(snapLines);

          // Show resize tooltip
          const tooltipText = `${Math.round(newW)} × ${Math.round(newH)} px`;
          setResizeTooltip({ x: ev.clientX + 12, y: ev.clientY - 8, text: tooltipText });

          onUpdateElementStyle(selectedElementId, { width: newW, height: newH });
          if (newX !== initX || newY !== initY) {
            onUpdateElementPosition?.(selectedElementId, { x: newX, y: newY });
          }
        };

        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          setSnapLines([]);
          setResizeTooltip(null);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      }}
      title="Drag to resize (Shift: lock aspect, Alt: from center)"
      className={`rv-resize-handle ${handle} pointer-events-auto absolute w-3 h-3 bg-white border-2 border-[#C8A45D] rounded-sm shadow ${pos.cursor}`}
      style={{
        left: pos.x,
        top: pos.y,
      }}
    />
  );
}

interface RoyalBurgundyWebsiteProps {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
  isMobilePreview?: boolean;
  isPreview?: boolean;
  showOpeningGate?: boolean;
  zoom?: number;
  veilReplayKey?: number;
  animFocus?: { section?: WebsiteSectionId; kind?: string; nonce: number };
  selectedSection?: WebsiteSectionId | null;
  onSelectSection?: (id: WebsiteSectionId) => void;
  selectedElementId?: string | null;
  multiSelectedIds?: string[];
  showGrid?: boolean;
  snapToGrid?: boolean;
  showRulers?: boolean;
  showSafeArea?: boolean;
  onDropAsset?: (asset: { id: string; label: string; svg: string }, x: number, y: number) => void;
  onSelectElement?: (id: string | null, additive?: boolean) => void;
  onUpdateElementPosition?: (id: string, pos: { x: number; y: number }) => void;
  onUpdateElementStyle?: (id: string, patch: Partial<ElementStyleConfig>) => void;
  onReportElementIds?: (ids: string[]) => void;
  onReportSelectionBox?: (box: { left: number; top: number; width: number; height: number } | null) => void;
  onDuplicateElement?: (id: string) => void;
  onDeleteElement?: (id: string) => void;
  // Canvas Navigation
  activeTool?: 'select' | 'pan' | 'rectangle' | 'circle' | 'line' | 'pen' | 'text';
  panOffset?: { x: number; y: number };
  onPanOffsetChange?: (offset: { x: number; y: number }) => void;
  // Guides
  guides?: { x: number[]; y: number[] };
  onGuidesChange?: (guides: { x: number[]; y: number[] }) => void;
  // Marquee Selection
  marquee?: { x: number; y: number; width: number; height: number } | null;
  onMarqueeChange?: (marquee: { x: number; y: number; width: number; height: number } | null) => void;
  /** Studio canvas only — enables on-canvas ceremony card editing.
   *  Never set in Preview Studio, Animation Studio or exports. */
  studioEditing?: boolean;
  ceremonyApi?: CeremonyCanvasApi;
  onReplayAnimations?: () => void;
}

// Compute tight bounds for text elements using Range API
function computeTextBounds(el: HTMLElement): DOMRect {
  const range = document.createRange();
  try {
    if (el.firstChild) {
      range.setStart(el.firstChild, 0);
      range.setEnd(el.lastChild || el.firstChild, (el.lastChild?.textContent?.length || 0));
      const rects = range.getClientRects();
      if (rects.length > 0) {
        let minLeft = Infinity, minTop = Infinity, maxRight = -Infinity, maxBottom = -Infinity;
        for (const r of rects) {
          minLeft = Math.min(minLeft, r.left);
          minTop = Math.min(minTop, r.top);
          maxRight = Math.max(maxRight, r.right);
          maxBottom = Math.max(maxBottom, r.bottom);
        }
        return {
          left: minLeft, top: minTop, right: maxRight, bottom: maxBottom,
          width: maxRight - minLeft, height: maxBottom - minTop,
          x: minLeft, y: minTop, toJSON: () => ({})
        } as DOMRect;
      }
    }
  } catch {
    return el.getBoundingClientRect();
  }
  return el.getBoundingClientRect();
}

export function RoyalBurgundyWebsite({
  project,
  theme,
  content,
  isMobilePreview = false,
  isPreview = false,
  showOpeningGate = false,
  zoom = 100,
  veilReplayKey = 0,
  animFocus,
  selectedSection = null,
  onSelectSection,
  selectedElementId = null,
  multiSelectedIds = [],
  showGrid = false,
  snapToGrid = false,
  showRulers = false,
  showSafeArea = false,
  onDropAsset,
  onSelectElement,
  onUpdateElementPosition,
  onUpdateElementStyle,
  onReportElementIds,
  onReportSelectionBox,
  onDuplicateElement,
  onDeleteElement,
  activeTool = 'select',
  panOffset = { x: 0, y: 0 },
  onPanOffsetChange,
  guides = { x: [], y: [] },
  onGuidesChange,
  marquee,
  onMarqueeChange,
  studioEditing = false,
  ceremonyApi,
}: RoyalBurgundyWebsiteProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [veilLifted, setVeilLifted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [isRsvpVisible, setIsRsvpVisible] = useState(false);
  const [transitionPulse, setTransitionPulse] = useState(false);
  const [showCenterGuide, setShowCenterGuide] = useState(false);
  const [selBox, setSelBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [showGuides] = useState(true);
  const [snapToGuides] = useState(true);
  // Smart alignment snap lines
  const [snapLines, setSnapLines] = useState<{ type: 'h' | 'v'; pos: number }[]>([]);
  // Resize tooltip
  const [resizeTooltip, setResizeTooltip] = useState<{ x: number; y: number; text: string } | null>(null);
  // Context menu
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; targetId: string } | null>(null);
  // Clipboard for copy/paste style
  const [clipboardStyle, setClipboardStyle] = useState<Partial<ElementStyleConfig> | null>(null);
  const isUdaipur = theme.layoutVariant === 'udaipur-blue-city';
  const isEditMode = Boolean(onUpdateElementPosition);

  // Reset center guide when edit mode changes or component unmounts
  useEffect(() => {
    if (!isEditMode) {
      setShowCenterGuide(false);
    }
    return () => setShowCenterGuide(false);
  }, [isEditMode]);

  const openingGate = content.animations?.openingGate || (isUdaipur ? 'skip' : 'royal-doors');
  const veilEnabled = showOpeningGate
    ? openingGate !== 'skip'
    : Boolean(content.enableVeilIntro) && openingGate !== 'skip' && !isEditMode && !isPreview;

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
        el.setAttribute('data-rv-visible', '1');
        if (el.classList.contains('rv-card-veil')) {
          el.classList.add('rv-card-veil--lifted');
          el.setAttribute('data-rv-lifted', '1');
        }
      });
      return;
    }

    // Reset card veils when cardRevealStyle or veilReplayKey changes so user can preview the selected animation
    root.querySelectorAll('.rv-card-veil--lifted, .rv-card-veil[data-rv-lifted="1"]').forEach((el) => {
      el.classList.remove('rv-card-veil--lifted');
      el.removeAttribute('data-rv-lifted');
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            entry.target.setAttribute('data-rv-visible', '1');
            if (entry.target.classList.contains('rv-card-veil')) {
              entry.target.classList.add('rv-card-veil--lifted');
              entry.target.setAttribute('data-rv-lifted', '1');
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { root: containerRef.current, threshold: 0.14 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [
    theme.layoutVariant,
    content.sections,
    content.events,
    content.enableCardVeil,
    content.animations?.scrollEntrance,
    content.animations?.cardRevealStyle,
    veilReplayKey,
  ]);

  // Immediate live replay when an animation dropdown changes in Studio
  const lastScrolledSectionRef = useRef<string | null>(null);
  const lastScrollTimeRef = useRef<number>(0);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || !animFocus?.nonce) return;

    const now = performance.now();
    // Cooldown: prevent scrollIntoView more than once every 300ms to avoid jitter
    if (now - lastScrollTimeRef.current < 300) return;

    const targetSecId =
      isUdaipur && animFocus.section === 'countdown' ? 'venue' : animFocus.section;

    // Only scroll if target section isn't already visible and is different from last scrolled
    if (targetSecId && targetSecId !== lastScrolledSectionRef.current) {
      const secEl = root.querySelector<HTMLElement>(`[data-rv-section="${targetSecId}"]`);
      if (secEl) {
        const rect = secEl.getBoundingClientRect();
        const rootRect = root.getBoundingClientRect();
        const isAlreadyVisible =
          rect.top >= 0 &&
          rect.bottom <= rootRect.height &&
          rect.left >= 0 &&
          rect.right <= rootRect.width;
        if (!isAlreadyVisible) {
          secEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          lastScrolledSectionRef.current = targetSecId;
          lastScrollTimeRef.current = now;
        }
      }
    }

    // Only scroll root to top for gate/replay-all if not already at top
    if ((animFocus.kind === 'gate' || animFocus.kind === 'replay-all') && root.scrollTop > 0) {
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setVeilLifted(false);
      setAnimReplayKey((k) => k + 1);
      lastScrollTimeRef.current = now;
    }
    if (animFocus.kind === 'hero' || animFocus.kind === 'replay-all') {
      root.querySelectorAll<HTMLElement>('.rv-hero-card').forEach((el) => {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      });
    } else if (animFocus.kind === 'section-transition') {
      setTransitionPulse(true);
      const tid = window.setTimeout(() => setTransitionPulse(false), 750);
      return () => window.clearTimeout(tid);
    } else if (animFocus.kind === 'scroll') {
      const els = root.querySelectorAll<HTMLElement>('.rv-reveal');
      els.forEach((el) => {
        el.classList.remove('is-visible');
        el.removeAttribute('data-rv-visible');
      });
      const raf = window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          els.forEach((el) => {
            el.classList.add('is-visible');
            el.setAttribute('data-rv-visible', '1');
          });
        }, 60);
      });
      return () => window.cancelAnimationFrame(raf);
    } else if (animFocus.kind === 'card-reveal') {
      const veils = root.querySelectorAll<HTMLElement>('.rv-card-veil');
      veils.forEach((el) => {
        el.classList.remove('rv-card-veil--lifted');
        el.removeAttribute('data-rv-lifted');
      });
      const tid = window.setTimeout(() => {
        veils.forEach((el) => {
          el.classList.add('rv-card-veil--lifted');
          el.setAttribute('data-rv-lifted', '1');
        });
      }, 260);
      return () => window.clearTimeout(tid);
    } else if (animFocus.kind === 'countdown') {
      root.querySelectorAll<HTMLElement>('.rv-cd-flip').forEach((el) => {
        el.classList.remove('rv-cd-flip');
        void el.offsetWidth;
        el.classList.add('rv-cd-flip');
      });
    } else if (animFocus.kind === 'accent') {
      root.querySelectorAll<HTMLElement>('.rv-event-card').forEach((el) => {
        el.classList.add('rv-shimmer-active');
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      });
      const tid = window.setTimeout(() => {
        root.querySelectorAll<HTMLElement>('.rv-event-card').forEach((el) => {
          el.classList.remove('rv-shimmer-active');
        });
      }, 950);
      return () => window.clearTimeout(tid);
    } else if (animFocus.kind === 'particles') {
      root.querySelectorAll<HTMLElement>('.rv-petal').forEach((el) => {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      });
    }
  }, [animFocus?.nonce, animFocus?.kind, animFocus?.section, isUdaipur]);

  // Auto-tag untagged editable elements across ALL templates & custom pages,
  // then apply saved elementPositions, elementStyles, and selection highlight to [data-rv-drag] elements
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    // Ensure every section/footer has a stable data-rv-section id and editable child tags
    const secNodes = root.querySelectorAll<HTMLElement>('section, footer');
    secNodes.forEach((sec, sIdx) => {
      if (!sec.getAttribute('data-rv-section')) {
        sec.setAttribute('data-rv-section', `sec-${sIdx}`);
      }
      const secId = sec.getAttribute('data-rv-section') || `sec-${sIdx}`;
      const tagCounts: Record<string, number> = {};
      sec.querySelectorAll<HTMLElement>('h1, h2, h3, h4, p, blockquote, img').forEach((node) => {
        if (node.getAttribute('aria-hidden') === 'true') return;
        if (node.closest('.rv-card-veil, .rv-sec-bg-overlay, .rv-floating-petals')) return;
        if (node.closest('[data-rv-drag]') && !node.hasAttribute('data-rv-drag')) return;
        if (!node.hasAttribute('data-rv-drag')) {
          const tag = node.tagName.toLowerCase();
          const idx = tagCounts[tag] || 0;
          tagCounts[tag] = idx + 1;
          node.setAttribute('data-rv-drag', `${secId}-${tag}-${idx}`);
        }
      });
    });

    const positions = content.elementPositions || {};
    const styles = content.elementStyles || {};
    const foundIds: string[] = [];
    root.querySelectorAll<HTMLElement>('[data-rv-drag]').forEach((el) => {
      const id = el.getAttribute('data-rv-drag');
      if (!id) return;
      foundIds.push(id);
      const viewport = isMobilePreview ? 'mobile' : 'desktop';
      const rawSt = styles[id];
      const pos = resolveElementPosition(positions[id], rawSt, viewport);
      const st = resolveElementStyle(rawSt, viewport);
      const parts: string[] = [];
      if (pos.x !== 0 || pos.y !== 0) parts.push(`translate(${pos.x}px, ${pos.y}px)`);
      if (st.scale !== undefined && st.scale !== 1) parts.push(`scale(${st.scale})`);
      if (st.flipX) parts.push('scaleX(-1)');
      if (st.flipY) parts.push('scaleY(-1)');
      if (st.rotate !== undefined && st.rotate !== 0) parts.push(`rotate(${st.rotate}deg)`);
      el.style.transform = parts.join(' ');
      el.style.opacity = st.hidden ? '0.15' : st.opacity !== undefined ? String(st.opacity) : '';
      if (!isEditMode && st.hidden) el.style.display = 'none';
      else el.style.display = '';
      el.style.color = st.color || '';
      el.style.backgroundColor = st.bgColor || '';
      el.style.textAlign = st.textAlign || '';
      el.style.fontSize = st.fontSize ? `${st.fontSize}px` : '';
      el.style.fontFamily = st.fontFamily ? `'${st.fontFamily}', Georgia, serif` : '';
      el.style.fontWeight = st.fontWeight || '';
      el.style.letterSpacing = st.letterSpacing !== undefined ? `${st.letterSpacing}em` : '';
      el.style.lineHeight = st.lineHeight !== undefined ? String(st.lineHeight) : '';
      el.style.textTransform = st.textTransform || '';
      el.style.zIndex = st.zIndex !== undefined ? String(st.zIndex) : '';
      if (st.textGradient) {
        el.style.backgroundImage = st.textGradient;
        (el.style as CSSStyleDeclaration & { webkitBackgroundClip?: string; webkitTextFillColor?: string }).webkitBackgroundClip = 'text';
        (el.style as CSSStyleDeclaration & { webkitTextFillColor?: string }).webkitTextFillColor = 'transparent';
      } else {
        el.style.backgroundImage = '';
        (el.style as CSSStyleDeclaration & { webkitBackgroundClip?: string; webkitTextFillColor?: string }).webkitBackgroundClip = '';
        (el.style as CSSStyleDeclaration & { webkitTextFillColor?: string }).webkitTextFillColor = '';
      }
      (el.style as CSSStyleDeclaration & { webkitTextStroke?: string }).webkitTextStroke = st.textOutline || '';

      if (st.textShadow === 'soft') el.style.textShadow = '0 2px 8px rgba(0,0,0,0.25)';
      else if (st.textShadow === 'gold') el.style.textShadow = '0 2px 12px rgba(212,175,55,0.55)';
      else if (st.textShadow === 'strong') el.style.textShadow = '0 3px 14px rgba(0,0,0,0.55)';
      else el.style.textShadow = '';

      if (st.shadow === 'soft') el.style.boxShadow = '0 10px 25px rgba(0,0,0,0.14)';
      else if (st.shadow === 'gold') el.style.boxShadow = '0 8px 28px rgba(212,175,55,0.45)';
      else if (st.shadow === 'dramatic') el.style.boxShadow = '0 20px 40px rgba(0,0,0,0.32)';
      else el.style.boxShadow = '';

      if (st.frameShape === 'circle') {
        el.style.borderRadius = '9999px';
        el.style.clipPath = '';
      } else if (st.frameShape === 'oval') {
        el.style.borderRadius = '50% / 44%';
        el.style.clipPath = '';
      } else if (st.frameShape === 'arch') {
        el.style.borderRadius = '9999px 9999px 12px 12px';
        el.style.clipPath = '';
      } else if (st.frameShape === 'ornamental-arch') {
        el.style.borderRadius = '0';
        el.style.clipPath = 'polygon(50% 0%, 88% 12%, 100% 35%, 100% 100%, 0% 100%, 0% 35%, 12% 12%)';
      } else if (st.frameShape === 'palace-window') {
        el.style.borderRadius = '50% 50% 6px 6px / 32% 32% 6px 6px';
        el.style.clipPath = '';
      } else if (st.frameShape === 'heart') {
        el.style.borderRadius = '0';
        el.style.clipPath = 'polygon(50% 88%, 15% 56%, 5% 36%, 12% 16%, 30% 10%, 50% 28%, 70% 10%, 88% 16%, 95% 36%, 85% 56%)';
      } else if (st.frameShape === 'polaroid') {
        el.style.borderRadius = '4px';
        el.style.clipPath = '';
        el.style.padding = '8px 8px 28px 8px';
        el.style.backgroundColor = '#ffffff';
        el.style.boxShadow = '0 10px 26px rgba(0,0,0,0.22)';
      } else {
        el.style.clipPath = '';
        el.style.borderRadius = st.borderRadius !== undefined ? `${st.borderRadius}px` : '';
      }

      // Width, height, layout spacing, object-fit, and pan for images
      if (st.width !== undefined) el.style.width = `${st.width}px`;
      if (st.height !== undefined) el.style.height = `${st.height}px`;
      el.style.minWidth = st.minWidth !== undefined ? `${st.minWidth}px` : '';
      el.style.maxWidth = st.maxWidth !== undefined ? `${st.maxWidth}px` : '';
      el.style.minHeight = st.minHeight !== undefined ? `${st.minHeight}px` : '';
      el.style.maxHeight = st.maxHeight !== undefined ? `${st.maxHeight}px` : '';
      el.style.margin = st.margin || '';
      el.style.padding = st.padding || '';
      el.style.overflow = st.overflow || '';
      el.style.textDecoration = st.textDecoration || '';
      if (st.objectFit) el.style.objectFit = st.objectFit;
      if (st.objectPosX !== undefined || st.objectPosY !== undefined) {
        el.style.objectPosition = `${st.objectPosX ?? 50}% ${st.objectPosY ?? 50}%`;
      } else {
        el.style.objectPosition = '';
      }

      const filters: string[] = [];
      if (st.filterBrightness !== undefined && st.filterBrightness !== 100) filters.push(`brightness(${st.filterBrightness}%)`);
      if (st.filterContrast !== undefined && st.filterContrast !== 100) filters.push(`contrast(${st.filterContrast}%)`);
      if (st.filterSaturate !== undefined && st.filterSaturate !== 100) filters.push(`saturate(${st.filterSaturate}%)`);
      if (st.filterSepia) filters.push(`sepia(${st.filterSepia}%)`);
      if (st.filterGrayscale) filters.push(`grayscale(${st.filterGrayscale}%)`);
      if (st.filterHueRotate) filters.push(`hue-rotate(${st.filterHueRotate}deg)`);
      if (st.filterBlur) filters.push(`blur(${st.filterBlur}px)`);
      el.style.filter = filters.join(' ');

      if (st.textOverride !== undefined && el.childElementCount === 0) {
        if (!el.hasAttribute('data-rv-orig-text')) {
          el.setAttribute('data-rv-orig-text', el.textContent || '');
        }
        el.textContent = st.textOverride;
      } else if (st.textOverride === undefined && el.hasAttribute('data-rv-orig-text')) {
        el.textContent = el.getAttribute('data-rv-orig-text') || '';
        el.removeAttribute('data-rv-orig-text');
      }

      if (isEditMode && (selectedElementId === id || multiSelectedIds.includes(id))) {
        el.setAttribute('data-rv-selected', '1');
      } else {
        el.removeAttribute('data-rv-selected');
      }
    });
    onReportElementIds?.(foundIds);
    return () => {};
  }, [
    content.elementPositions,
    content.elementStyles,
    content.canvasElements,
    selectedElementId,
    multiSelectedIds,
    isEditMode,
    theme.layoutVariant,
    content.sections,
    zoom,
    isMobilePreview,
  ]);

  // Update selection box after DOM transforms are applied
  // Runs after the first effect applies transforms, using requestAnimationFrame to avoid layout thrashing
  // Throttled to prevent fluctuation: only updates at most every 100ms and only when position changes by >1px
  useEffect(() => {
    if (!isEditMode || !selectedElementId) {
      setSelBox(null);
      onReportSelectionBox?.(null);
      return;
    }
    let rafId: number;
    let lastUpdate = 0;
    let lastLeft = 0;
    let lastTop = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    let initialized = false;
    const run = () => {
      const now = performance.now();
      const root = containerRef.current;
      if (!root) return;
      const selEl = root.querySelector<HTMLElement>(`[data-rv-drag="${CSS.escape(selectedElementId)}"]`);
      const container = containerRef.current;
      if (!selEl || !container) {
        setSelBox(null);
        onReportSelectionBox?.(null);
        return;
      }
      
      // For text elements (h1-h6, p, span, etc.), compute tight bounds around text content
      // instead of the full element bounding box
      const isTextElement = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'SPAN', 'A', 'BLOCKQUOTE'].includes(selEl.tagName);
      const finalRect = isTextElement ? computeTextBounds(selEl) : selEl.getBoundingClientRect();
      
      const scale = zoom / 100;
      const referenceEl = selEl.closest<HTMLElement>('[data-rv-section]') || containerRef.current;
      if (!referenceEl) {
        setSelBox(null);
        onReportSelectionBox?.(null);
        return;
      }
      const referenceRect = referenceEl.getBoundingClientRect();
      
      const left = (finalRect.left - referenceRect.left) / scale;
      const top = (finalRect.top - referenceRect.top) / scale;
      let width = finalRect.width / scale;
      let height = finalRect.height / scale;
      if (width === 0 && selEl.offsetWidth > 0) width = selEl.offsetWidth / scale;
      if (height === 0 && selEl.offsetHeight > 0) height = selEl.offsetHeight / scale;
      const st = content.elementStyles?.[selectedElementId] || {};
      if (width === 0 && st.width) width = st.width;
      if (height === 0 && st.height) height = st.height;
      
      // Throttle: limit updates to ~10fps (100ms) and skip if position hasn't meaningfully changed
      const timeThrottled = now - lastUpdate >= 100;
      const hasMoved =
        !initialized ||
        Math.abs(left - lastLeft) > 1 ||
        Math.abs(top - lastTop) > 1 ||
        Math.abs(width - lastWidth) > 1 ||
        Math.abs(height - lastHeight) > 1;
      
      if (timeThrottled && hasMoved) {
        lastUpdate = now;
        lastLeft = left;
        lastTop = top;
        lastWidth = width;
        lastHeight = height;
        initialized = true;
        const newSelBox = { left, top, width, height };
        setSelBox(newSelBox);
        onReportSelectionBox?.(newSelBox);
      }
      
      rafId = requestAnimationFrame(run);
    };
    rafId = requestAnimationFrame(run);
    return () => cancelAnimationFrame(rafId);
  }, [selectedElementId, content.elementStyles, zoom, isEditMode]);

  // Apply per-page background image/color/gradient and overlay dim to every built-in [data-rv-section]
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const secMap = new Map(content.sections.map((s) => [s.id, s]));
    root.querySelectorAll<HTMLElement>('[data-rv-section]').forEach((el) => {
      const id = el.getAttribute('data-rv-section');
      if (!id || id.startsWith('custom-')) return;
      const meta = secMap.get(id);
      const bg = meta?.background?.trim();
      if (bg) {
        if (bg.startsWith('url(')) {
          el.style.backgroundImage = bg;
          el.style.backgroundSize = 'cover';
          el.style.backgroundPosition = 'center';
          el.style.backgroundRepeat = 'no-repeat';
        } else if (bg.startsWith('/') || bg.startsWith('http') || bg.startsWith('data:image')) {
          el.style.backgroundImage = `url('${bg}')`;
          el.style.backgroundSize = 'cover';
          el.style.backgroundPosition = 'center';
          el.style.backgroundRepeat = 'no-repeat';
        } else {
          el.style.backgroundImage = '';
          el.style.background = bg;
        }
      } else {
        el.style.backgroundImage = '';
        el.style.backgroundSize = '';
        el.style.backgroundPosition = '';
        el.style.backgroundRepeat = '';
      }

      const dim = meta?.overlayOpacity ?? 0;
      let overlay = el.querySelector<HTMLElement>(':scope > .rv-sec-bg-overlay');
      if (dim > 0) {
        if (!el.style.position) el.style.position = 'relative';
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.className = 'rv-sec-bg-overlay';
          overlay.setAttribute('aria-hidden', 'true');
          overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:0;';
          el.insertBefore(overlay, el.firstChild);
        }
        overlay.style.backgroundColor = `rgba(10, 14, 24, ${dim})`;
      } else if (overlay) {
        overlay.remove();
      }

      // Safely append custom HTML inside built-in [data-rv-section] containers
      const customHtml = meta?.customHtml?.trim() || '';
      let htmlSlot = el.querySelector<HTMLElement>(':scope > .rv-custom-html-slot');
      if (customHtml) {
        if (!htmlSlot) {
          htmlSlot = document.createElement('div');
          htmlSlot.className = 'rv-custom-html-slot relative z-10 w-full max-w-4xl mx-auto mt-4';
          htmlSlot.setAttribute('data-rv-custom-html', '1');
          el.appendChild(htmlSlot);
        }
        const safe = sanitizeCustomHtml(customHtml);
        if (htmlSlot.getAttribute('data-rv-raw') !== safe) {
          htmlSlot.innerHTML = safe;
          htmlSlot.setAttribute('data-rv-raw', safe);
        }
      } else if (htmlSlot) {
        htmlSlot.remove();
      }
    });
  }, [content.sections, theme.layoutVariant, theme.backgroundColor, content.heroBgUrl]);

  // Keyboard arrow-key nudging (1px or 10px with Shift) in Studio edit mode
  useEffect(() => {
    if (!isEditMode || !selectedElementId || !onUpdateElementPosition) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const step = e.shiftKey ? 10 : 1;
      const cur = content.elementPositions?.[selectedElementId] || { x: 0, y: 0 };
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onUpdateElementPosition(selectedElementId, { x: cur.x - step, y: cur.y });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onUpdateElementPosition(selectedElementId, { x: cur.x + step, y: cur.y });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        onUpdateElementPosition(selectedElementId, { x: cur.x, y: cur.y - step });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        onUpdateElementPosition(selectedElementId, { x: cur.x, y: cur.y + step });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditMode, selectedElementId, content.elementPositions, onUpdateElementPosition]);

  const handleContainerPointerDown = (e: React.PointerEvent) => {
    if (!isEditMode) return;
    
    const target = e.target as HTMLElement | null;
    const tag = (target?.tagName || '').toLowerCase();
    
    // Pan Tool - Space + drag or middle mouse or H tool
    if (activeTool === 'pan' || e.button === 1 || (e.shiftKey && e.button === 0)) {
      e.preventDefault();
      if (!onPanOffsetChange) return;
      
      const startX = e.clientX;
      const startY = e.clientY;
      const initPanX = panOffset.x;
      const initPanY = panOffset.y;
      
      const onMove = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        onPanOffsetChange({ x: initPanX + dx, y: initPanY + dy });
      };
      
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }
    
    // Marquee Selection (Select tool + drag on empty space)
    if (activeTool === 'select') {
      const marqueeTarget = target?.closest<HTMLElement>('[data-rv-drag]');
      if (!marqueeTarget) {
        // Start marquee selection
        if (!onMarqueeChange) return;
        const startX = e.clientX;
        const startY = e.clientY;
        
        const onMove = (ev: PointerEvent) => {
          const x = Math.min(startX, ev.clientX);
          const y = Math.min(startY, ev.clientY);
          const width = Math.abs(ev.clientX - startX);
          const height = Math.abs(ev.clientY - startY);
          onMarqueeChange({ x, y, width, height });
        };
        
        const onUp = () => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          // Convert marquee to selection
          if (marquee && marquee.width > 10 && marquee.height > 10 && onSelectElement) {
            const scale = zoom / 100;
            const containerRect = containerRef.current?.getBoundingClientRect();
            if (containerRect) {
              const docX = (marquee.x - containerRect.left) / scale;
              const docY = (marquee.y - containerRect.top) / scale;
              const docWidth = marquee.width / scale;
              const docHeight = marquee.height / scale;
              
              // Find elements within marquee
              const elements = content.canvasElements || [];
              const selectedIds: string[] = [];
              elements.forEach((el) => {
                const elPos = content.elementPositions?.[el.id] || { x: 0, y: 0 };
                const elWidth = content.elementStyles?.[el.id]?.width ?? 100;
                const elHeight = content.elementStyles?.[el.id]?.height ?? 100;
                const elX = elPos.x;
                const elY = elPos.y;
                
                if (elX + elWidth >= docX && elX <= docX + docWidth &&
                    elY + elHeight >= docY && elY <= docY + docHeight) {
                  selectedIds.push(el.id);
                }
              });
              
              if (selectedIds.length > 0) {
                onSelectElement?.(selectedIds[0], true);
                selectedIds.slice(1).forEach(id => onSelectElement?.(id, true));
              } else {
                onSelectElement?.(null);
              }
            }
          };
          onMarqueeChange?.(null);
        };
        
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        return;
      }
      
      // Element Drag (existing behavior)
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      // Inline canvas-edit fields (Celebration Schedule ceremony cards) manage
      // their own click-to-edit behavior. Skip element selection/drag for them:
      // selecting the auto-tagged host element (e.g. the card's <h3>) would hide
      // the section toolbar sub-bar mid-interaction, shifting the layout and
      // making the second click of a double-click land on a different field.
      if (target?.closest('.rv-canvas-editable')) {
        return;
      }
      const dragEl = target?.closest<HTMLElement>('[data-rv-drag]');
      if (!dragEl) {
        onSelectElement?.(null);
        return;
      }
      const id = dragEl.getAttribute('data-rv-drag');
      if (!id) return;
      onSelectElement?.(id, e.shiftKey);
      if (content.elementStyles?.[id]?.locked) return;

      const scale = zoom / 100;
      const startX = e.clientX;
      const startY = e.clientY;
      const init = content.elementPositions?.[id] || { x: 0, y: 0 };
      const st = content.elementStyles?.[id] || {};
      const extraTransforms: string[] = [];
      if (st.scale !== undefined && st.scale !== 1) extraTransforms.push(`scale(${st.scale})`);
      if (st.flipX) extraTransforms.push('scaleX(-1)');
      if (st.flipY) extraTransforms.push('scaleY(-1)');
      if (st.rotate !== undefined && st.rotate !== 0) extraTransforms.push(`rotate(${st.rotate}deg)`);
      const extraTfStr = extraTransforms.length ? ` ${extraTransforms.join(' ')}` : '';
      let moved = false;
      let lastX = init.x;
      let lastY = init.y;

      const onMove = (ev: PointerEvent) => {
        const dx = (ev.clientX - startX) / scale;
        const dy = (ev.clientY - startY) / scale;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;
        document.body.style.userSelect = 'none';
        let nx = Math.round(init.x + dx);
        let ny = Math.round(init.y + dy);
        if (snapToGrid) {
          nx = Math.round(nx / 8) * 8;
          ny = Math.round(ny / 8) * 8;
        }
        // Snap to guides
        if (snapToGuides) {
          guides.x.forEach(gx => { if (Math.abs(nx - gx) < 8 / scale) nx = gx; });
          guides.y.forEach(gy => { if (Math.abs(ny - gy) < 8 / scale) ny = gy; });
        }
        // Smart alignment snap lines (only when snap toggle is on)
        const snapLines: { type: 'h' | 'v'; pos: number }[] = [];
        if (snapToGrid) {
          const SNAP_THRESHOLD = 6;
          const container = containerRef.current;
          const containerRect = container ? container.getBoundingClientRect() : null;
          const centerX = containerRect ? (containerRect.left + containerRect.width / 2) / scale : 0;
          const centerY = containerRect ? (containerRect.top + containerRect.height / 2) / scale : 0;

          // Gather sibling element bounds
          const selWidth = content.elementStyles?.[id]?.width ?? dragEl.offsetWidth / scale;
          const selHeight = content.elementStyles?.[id]?.height ?? dragEl.offsetHeight / scale;

          const siblings: { left: number; right: number; top: number; bottom: number; cx: number; cy: number; id: string }[] = [];
          container?.querySelectorAll<HTMLElement>('[data-rv-drag]').forEach((sib: HTMLElement) => {
            const sid = sib.getAttribute('data-rv-drag');
            if (!sid || sid === id) return;
            const r = sib.getBoundingClientRect();
            const s = content.elementStyles?.[sid] || {};
            const sW = s.width ?? r.width / scale;
            const sH = s.height ?? r.height / scale;
            const sx = content.elementPositions?.[sid]?.x ?? 0;
            const sy = content.elementPositions?.[sid]?.y ?? 0;
            siblings.push({
              left: sx, right: sx + sW, top: sy, bottom: sy + sH,
              cx: sx + sW / 2, cy: sy + sH / 2, id: sid,
            });
          });

          // Candidate positions for the dragged element after applying nx/ny
          const candLeft = nx;
          const candRight = nx + selWidth;
          const candTop = ny;
          const candBottom = ny + selHeight;
          const candCx = nx + selWidth / 2;
          const candCy = ny + selHeight / 2;

          const snapVal = (val: number, target: number) => Math.abs(val - target) <= SNAP_THRESHOLD ? target : val;

          // Vertical centerline
          if (Math.abs(candCx - centerX) <= SNAP_THRESHOLD) { nx = snapVal(candCx, centerX) - selWidth / 2; snapLines.push({ type: 'v', pos: centerX }); }
          // Horizontal centerline
          if (Math.abs(candCy - centerY) <= SNAP_THRESHOLD) { ny = snapVal(candCy, centerY) - selHeight / 2; snapLines.push({ type: 'h', pos: centerY }); }

          siblings.forEach(s => {
            // Left edge aligns with sibling left/right/center
            if (Math.abs(candLeft - s.left) <= SNAP_THRESHOLD) { nx = s.left; snapLines.push({ type: 'v', pos: s.left }); }
            if (Math.abs(candLeft - s.right) <= SNAP_THRESHOLD) { nx = s.right; snapLines.push({ type: 'v', pos: s.right }); }
            if (Math.abs(candLeft - s.cx) <= SNAP_THRESHOLD) { nx = s.cx - selWidth / 2; snapLines.push({ type: 'v', pos: s.cx }); }
            // Right edge aligns with sibling left/right/center
            if (Math.abs(candRight - s.left) <= SNAP_THRESHOLD) { nx = s.left - selWidth; snapLines.push({ type: 'v', pos: s.left - selWidth }); }
            if (Math.abs(candRight - s.right) <= SNAP_THRESHOLD) { nx = s.right - selWidth; snapLines.push({ type: 'v', pos: s.right - selWidth }); }
            if (Math.abs(candRight - s.cx) <= SNAP_THRESHOLD) { nx = s.cx - selWidth / 2; snapLines.push({ type: 'v', pos: s.cx - selWidth / 2 }); }
            // Top edge aligns with sibling top/bottom/center
            if (Math.abs(candTop - s.top) <= SNAP_THRESHOLD) { ny = s.top; snapLines.push({ type: 'h', pos: s.top }); }
            if (Math.abs(candTop - s.bottom) <= SNAP_THRESHOLD) { ny = s.bottom; snapLines.push({ type: 'h', pos: s.bottom }); }
            if (Math.abs(candTop - s.cy) <= SNAP_THRESHOLD) { ny = s.cy - selHeight / 2; snapLines.push({ type: 'h', pos: s.cy - selHeight / 2 }); }
            // Bottom edge aligns with sibling top/bottom/center
            if (Math.abs(candBottom - s.top) <= SNAP_THRESHOLD) { ny = s.top - selHeight; snapLines.push({ type: 'h', pos: s.top - selHeight }); }
            if (Math.abs(candBottom - s.bottom) <= SNAP_THRESHOLD) { ny = s.bottom - selHeight; snapLines.push({ type: 'h', pos: s.bottom - selHeight }); }
            if (Math.abs(candBottom - s.cy) <= SNAP_THRESHOLD) { ny = s.cy - selHeight / 2; snapLines.push({ type: 'h', pos: s.cy - selHeight / 2 }); }
          });
        }

        if (Math.abs(nx) <= 6) { nx = 0; setShowCenterGuide(true); } else { setShowCenterGuide(false); }
        lastX = nx;
        lastY = ny;
        setSnapLines(snapLines);
        dragEl.style.transform = `translate(${nx}px, ${ny}px)${extraTfStr}`;
      };

      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        document.body.style.userSelect = '';
        setShowCenterGuide(false);
        setSnapLines([]);
        if (moved) {
          onUpdateElementPosition?.(id, { x: lastX, y: lastY });
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }
  };

  // Right-click context menu on canvas elements
  const handleContainerContextMenu = (e: React.MouseEvent) => {
    if (!isEditMode) return;
    const target = e.target as HTMLElement | null;
    const dragEl = target?.closest<HTMLElement>('[data-rv-drag]');
    if (!dragEl) {
      setContextMenu(null);
      return;
    }
    e.preventDefault();
    const id = dragEl.getAttribute('data-rv-drag');
    if (!id) return;
    onSelectElement?.(id, false);
    // Clamp menu inside viewport
    const menuWidth = 170;
    const menuHeight = 220;
    let mx = e.clientX;
    let my = e.clientY;
    if (mx + menuWidth > window.innerWidth) mx = window.innerWidth - menuWidth - 8;
    if (my + menuHeight > window.innerHeight) my = window.innerHeight - menuHeight - 8;
    if (mx < 8) mx = 8;
    if (my < 8) my = 8;
    setContextMenu({ x: mx, y: my, targetId: id });
  };

  // Global click/Escape/scroll to dismiss context menu
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (contextMenu && !(e.target as HTMLElement)?.closest('.rv-context-menu')) {
        setContextMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setContextMenu(null);
    };
    const onScroll = () => setContextMenu(null);
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('click', onDocClick, true);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [contextMenu]);

  // Hide floating RSVP pill when #udaipur-rsvp footer is in view
  useEffect(() => {
    if (!isUdaipur || typeof IntersectionObserver === 'undefined') return;
    const footerEl = containerRef.current?.querySelector('#udaipur-rsvp');
    if (!footerEl) return;
    const obs = new IntersectionObserver(
      (entries) => {
        setIsRsvpVisible(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.15 }
    );
    obs.observe(footerEl);
    return () => obs.disconnect();
  }, [isUdaipur, theme.layoutVariant]);

  // Smooth cinematic auto-scroll (~52 px/sec) for Udaipur Blue City
  useEffect(() => {
    if (!isUdaipur || !isAutoScrolling) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setIsAutoScrolling(false);
      return;
    }

    const findScrollHost = (): HTMLElement | Window => {
      let el: HTMLElement | null = containerRef.current?.parentElement || null;
      while (el) {
        const style = window.getComputedStyle(el);
        if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 4) {
          return el;
        }
        el = el.parentElement;
      }
      return window;
    };

    const host = findScrollHost();
    let rafId = 0;
    let lastTime = performance.now();
    let carry = 0;
    let stopped = false;

    const pauseOnUserInput = () => {
      stopped = true;
      setIsAutoScrolling(false);
    };

    const step = (now: number) => {
      if (stopped) return;
      const dt = Math.min(100, now - lastTime);
      lastTime = now;
      carry += (52 * dt) / 1000;
      const delta = Math.floor(carry);
      if (delta >= 1) {
        carry -= delta;
        if (host === window) {
          window.scrollBy(0, delta);
          const doc = document.documentElement;
          if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
            setIsAutoScrolling(false);
            return;
          }
        } else {
          const elem = host as HTMLElement;
          elem.scrollTop += delta;
          if (elem.scrollTop + elem.clientHeight >= elem.scrollHeight - 2) {
            setIsAutoScrolling(false);
            return;
          }
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    // Pause auto-scroll on ANY user interaction to prevent fighting with manual scroll
    window.addEventListener('wheel', pauseOnUserInput, { passive: true });
    window.addEventListener('touchstart', pauseOnUserInput, { passive: true });
    window.addEventListener('pointerdown', pauseOnUserInput, { passive: true });
    window.addEventListener('keydown', pauseOnUserInput, { passive: true });

    return () => {
      stopped = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', pauseOnUserInput);
      window.removeEventListener('touchstart', pauseOnUserInput);
      window.removeEventListener('pointerdown', pauseOnUserInput);
      window.removeEventListener('keydown', pauseOnUserInput);
    };
  }, [isUdaipur, isAutoScrolling]);

  // Run centralized Auto Animate engine when Animation Studio is enabled
  useEffect(() => {
    const root = containerRef.current;
    const studio = content.animationStudio;
    if (!root || !studio?.enabled) return;

    const scope = studio.scope || 'all';
    const disabled = new Set(studio.disabledSections || []);
    const sectionKeys = Object.keys(studio.sectionAnimations || {});
    root.querySelectorAll<HTMLElement>('[data-rv-section]').forEach((sec) => {
      const id = sec.getAttribute('data-rv-section') || '';
      const inScope =
        !disabled.has(id) &&
        (scope === 'all' ||
          (scope === 'selected'
            ? selectedSection
              ? id === selectedSection
              : sectionKeys.includes(id)
            : scope === 'except-selected'
              ? selectedSection
                ? id !== selectedSection
                : true
              : true));
      if (inScope) sec.removeAttribute('data-rv-anim-skip');
      else sec.setAttribute('data-rv-anim-skip', '1');
    });

    const engine = createAnimationEngine({
      root,
      animations: content.animations || DEFAULT_ANIMATIONS,
      intensity: studio.intensity || 'balanced',
      speed: studio.speed || 'normal',
      reducedMotion: Boolean(studio.reducedMotion),
    });

    return () => {
      engine.destroy();
    };
  }, [content.animationStudio, content.animations, selectedSection, animFocus?.nonce, theme.layoutVariant]);

  const handleToggleUdaipurPlay = () => {
    const next = !isAutoScrolling;
    setIsAutoScrolling(next);
    if (content.musicUrl && audioRef.current) {
      if (next) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      } else {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying(next);
    }
  };

  const handleLiftVeil = () => {
    setVeilLifted(true);
    if (content.musicUrl && audioRef.current) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  // Force-reflow trick when animReplayKey bumps: temporarily blank data attributes
  // so CSS re-applies all animations on the next render.
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const attrs = ['data-gate', 'data-hero-anim', 'data-card-reveal', 'data-scroll-anim', 'data-accent', 'data-particles', 'data-countdown-anim', 'data-section-trans', 'data-ambience'];
    const saved: Record<string, string | null> = {};
    attrs.forEach((a) => {
      saved[a] = root.getAttribute(a);
      root.setAttribute(a, 'none');
    });
    void root.offsetHeight; // force reflow
    attrs.forEach((a) => {
      const v = saved[a];
      if (v !== null) root.setAttribute(a, v);
      else root.removeAttribute(a);
    });
  }, [animReplayKey]);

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
    .filter((s) => s.enabled)
    .map((s) => ({ id: s.id, label: s.label }));

  const bgAmbience = content.animations?.backgroundAmbience || 'subtle-glow';
  const secTransition = content.animations?.sectionTransition || 'royal-curtain';
  const studioCfg = content.animationStudio;
  const durMult = studioCfg?.enabled
    ? INTENSITY_MODIFIERS[studioCfg.intensity || 'balanced'].duration *
      SPEED_MODIFIERS[studioCfg.speed || 'normal'].duration
    : 1;

  const handleContainerDoubleClick = (e: React.MouseEvent) => {
    if (!isEditMode || !onUpdateElementStyle) return;
    const target = e.target as HTMLElement | null;
    const dragEl = target?.closest<HTMLElement>('[data-rv-drag]');
    if (!dragEl) return;
    const id = dragEl.getAttribute('data-rv-drag');
    if (!id || content.elementStyles?.[id]?.locked) return;
    const tag = dragEl.tagName.toLowerCase();
    if (tag === 'img' || tag === 'svg' || dragEl.childElementCount > 0) return;

    e.stopPropagation();
    const originalText = dragEl.textContent || '';
    const prevOutline = dragEl.style.outline;
    const prevCursor = dragEl.style.cursor;
    dragEl.contentEditable = 'true';
    dragEl.style.outline = '2px solid #C8A04C';
    dragEl.style.outlineOffset = '4px';
    dragEl.style.cursor = 'text';
    dragEl.focus();

    // Place caret / select text cleanly
    try {
      const range = document.createRange();
      range.selectNodeContents(dragEl);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      // ignore selection errors
    }

    const cleanup = () => {
      dragEl.contentEditable = 'false';
      dragEl.style.outline = prevOutline;
      dragEl.style.cursor = prevCursor;
      dragEl.removeEventListener('blur', onBlur);
      dragEl.removeEventListener('keydown', onKeyDown);
    };

    const commit = () => {
      const next = (dragEl.textContent || '').trim();
      cleanup();
      if (next !== originalText.trim()) {
        onUpdateElementStyle(id, { textOverride: next });
      }
    };

    const onBlur = () => commit();
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        dragEl.textContent = originalText;
        cleanup();
      } else if (ev.key === 'Enter' && !ev.shiftKey && (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4')) {
        ev.preventDefault();
        commit();
      }
    };

    dragEl.addEventListener('blur', onBlur);
    dragEl.addEventListener('keydown', onKeyDown);
  };

  const scale = zoom / 100;
  // Fixed document width for desktop layout (used for drop coordinate conversion)
  const documentWidth = isMobilePreview ? 390 : 860;

  return (
    <div
      ref={containerRef}
      onPointerDown={handleContainerPointerDown}
      onDoubleClick={handleContainerDoubleClick}
      onContextMenu={handleContainerContextMenu}
      onDragOver={(e) => {
        if (isEditMode && e.dataTransfer.types.includes('application/x-rv-asset')) {
          e.preventDefault();
        }
      }}
      onDrop={(e) => {
        if (!isEditMode || !onDropAsset) return;
        const raw = e.dataTransfer.getData('application/x-rv-asset');
        if (!raw) return;
        e.preventDefault();
        try {
          const asset = JSON.parse(raw) as { id: string; label: string; svg: string };
          const r = containerRef.current?.getBoundingClientRect();
          // Convert screen coordinates to document coordinates (accounting for zoom)
          const x = r ? Math.round((e.clientX - r.left) / scale - documentWidth / 2) : 0;
          const y = r ? Math.round((e.clientY - r.top) / scale - 120 / scale) : 0;
          onDropAsset(asset, x, y);
        } catch {
          // ignore
        }
      }}
      data-template={theme.templateId}
      data-layout={theme.layoutVariant}
      data-rv-edit-mode={isEditMode ? '1' : undefined}
      data-rv-reduced-motion={studioCfg?.reducedMotion ? '1' : undefined}
      data-rv-auto-animate={studioCfg?.enabled ? studioCfg.preset : undefined}
      data-gate={content.animations?.openingGate || 'royal-doors'}
      data-hero-anim={content.animations?.heroEntrance || 'majestic-bloom'}
      data-card-reveal={content.animations?.cardRevealStyle || 'fade-reveal'}
      data-scroll-anim={(isPreview || isEditMode) ? 'none' : (content.animations?.scrollEntrance || 'fade-up')}
      data-accent={content.animations?.cardAccentEffect || 'none'}
      data-particles={content.animations?.ambientParticles || 'gold-sparkles'}
      data-countdown-anim={content.animations?.countdownTick || 'static'}
      data-section-trans={content.animations?.sectionTransition || 'royal-curtain'}
      data-ambience={content.animations?.backgroundAmbience || 'subtle-glow'}
      data-anim-replay={animReplayKey}
      className={`rv-preview-wrap relative min-h-full rounded-xl shadow-inner border border-champagne-200 rv-safe-bottom`}
      style={{
        ...bodyStyle,
        ...cssVars,
        ['--rv-anim-duration-mult' as string]: String(durMult),
        backgroundColor: theme.backgroundColor,
        color: textColor,
        overflowX: 'clip',
        overflowY: 'visible',
        width: '100%',
        maxWidth: '100%',
        zoom: isPreview && scale !== 1 ? scale : undefined,
      }}
    >
      {/* Inner wrapper spans full container width so text and Hindi glyphs never clip */}
      <div className="min-h-full w-full max-w-full overflow-x-clip overflow-y-hidden">
      {showGrid && isEditMode && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none z-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(40,111,209,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(40,111,209,0.1) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
      )}
      {showSafeArea && isEditMode && (
        <div
          aria-hidden="true"
          className="absolute inset-6 border border-dashed border-amber-500/55 rounded-lg pointer-events-none z-20"
        />
      )}
      {showRulers && isEditMode && (
        <>
          <div
            aria-hidden="true"
            className="absolute top-0 left-4 right-0 h-4 bg-white/85 border-b border-champagne-300 z-30 pointer-events-none flex items-end text-[8px] font-mono text-dark-brown-600 overflow-hidden"
            onClick={(e) => {
              if (!onGuidesChange) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX - rect.left;
              onGuidesChange({ x: [...guides.x, x], y: guides.y });
            }}
            style={{ cursor: 'crosshair' }}
          >
            {Array.from({ length: 18 }).map((_, i) => (
              <span key={i} className="w-12 shrink-0 border-l border-champagne-400 pl-0.5">
                {i * 48}
              </span>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="absolute top-4 left-0 bottom-0 w-4 bg-white/85 border-r border-champagne-300 z-30 pointer-events-none flex flex-col text-[8px] font-mono text-dark-brown-600 overflow-hidden"
            onClick={(e) => {
              if (!onGuidesChange) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const y = e.clientY - rect.top;
              onGuidesChange({ x: guides.x, y: [...guides.y, y] });
            }}
            style={{ cursor: 'crosshair' }}
          >
            {Array.from({ length: 24 }).map((_, i) => (
              <span key={i} className="h-12 shrink-0 border-t border-champagne-400 pt-0.5 writing-mode-vertical">
                {i * 48}
              </span>
            ))}
          </div>
        </>
      )}
      {showGuides && isEditMode && (
        <>
          {guides.x.map((gx, i) => (
            <div
              key={`guide-x-${i}`}
              className="absolute top-0 bottom-0 w-px bg-[#C8A45D]/60 pointer-events-none z-20"
              style={{ left: `${gx}px` }}
              onDoubleClick={() => {
                const newX = guides.x.filter((_, idx) => idx !== i);
                onGuidesChange?.({ x: newX, y: guides.y });
              }}
            />
          ))}
          {guides.y.map((gy, i) => (
            <div
              key={`guide-y-${i}`}
              className="absolute left-0 right-0 h-px bg-[#C8A45D]/60 pointer-events-none z-20"
              style={{ top: `${gy}px` }}
              onDoubleClick={() => {
                const newY = guides.y.filter((_, idx) => idx !== i);
                onGuidesChange?.({ x: guides.x, y: newY });
              }}
            />
          ))}
        </>
      )}
      {/* Scoped per-page custom CSS across built-in and custom sections */}
      {content.sections.some((s) => s.enabled && s.customCss?.trim() && !String(s.id).startsWith('custom-')) && (
        <style>
          {content.sections
            .filter((s) => s.enabled && s.customCss?.trim() && !String(s.id).startsWith('custom-'))
            .map((s) => scopeSectionCss(s.id, s.customCss || ''))
            .join('\n')}
        </style>
      )}
      {isEditMode && selectedElementId && selBox && (
        <>
          {/* Selection bounding box */}
          <div
            aria-hidden="true"
            className="rv-selection-box pointer-events-none z-30"
            style={{
              left: `${selBox.left}px`,
              top: `${selBox.top}px`,
              width: `${selBox.width}px`,
              height: `${selBox.height}px`,
            }}
          />
          {!content.elementStyles?.[selectedElementId]?.locked && (
            <>
              {/* Top Rotation Handle */}
              <div
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (!onUpdateElementStyle) return;
                  const startX = e.clientX;
                  const initRot = content.elementStyles?.[selectedElementId]?.rotate ?? 0;
                  const onMove = (ev: PointerEvent) => {
                    const rot = Math.max(-180, Math.min(180, Math.round(initRot + (ev.clientX - startX) * 0.6)));
                    onUpdateElementStyle(selectedElementId, { rotate: rot });
                  };
                  const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                  };
                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onUp);
                }}
                title="Drag horizontally to rotate"
                className="rv-rotation-handle pointer-events-auto absolute -top-6 left-1/2 -translate-x-1/2 w-4 h-4 shadow cursor-grab"
              />
              {/* 8-Point Resize Handles */}
              {(['tl', 'tc', 'tr', 'ml', 'mr', 'bl', 'bc', 'br'] as const).map((handle) => (
                <ResizeHandle
                  key={handle}
                  handle={handle}
                  selectedElementId={selectedElementId}
                  selBox={selBox}
                  content={content}
                  onUpdateElementStyle={onUpdateElementStyle}
                  onUpdateElementPosition={onUpdateElementPosition}
                  snapToGrid={snapToGrid}
                  zoom={zoom}
                  containerRef={containerRef}
                  setSnapLines={setSnapLines}
                  setResizeTooltip={setResizeTooltip}
                />
              ))}
            </>
          )}
          {content.elementStyles?.[selectedElementId]?.locked && (
            <div className="rv-locked-badge pointer-events-none absolute -top-6 right-1/2" aria-hidden="true" />
          )}
          {/* Smart alignment snap lines */}
          {snapLines.map((line, i) => (
            <div
              key={`snap-${i}`}
              className={`rv-snap-line ${line.type === 'v' ? 'v' : 'h'}`}
              style={{
                [line.type === 'v' ? 'left' : 'top']: `${line.pos}px`,
                [line.type === 'v' ? 'height' : 'width']: line.type === 'v' ? '100vh' : '100vw',
                [line.type === 'v' ? 'top' : 'left']: '0',
              }}
            />
          ))}
          {/* Resize tooltip */}
          {resizeTooltip && (
            <div className="rv-resize-tooltip" style={{ left: `${resizeTooltip.x}px`, top: `${resizeTooltip.y}px` }}>
              {resizeTooltip.text}
            </div>
          )}
        </>
      )}
      {showCenterGuide && isEditMode && (
        <div
          className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px border-l border-dashed border-[#C8A45D]/70 z-50 pointer-events-none"
          aria-hidden="true"
        />
      )}
      {bgAmbience !== 'none' && (
        <>
          <div className={`rv-ambience-layer rv-ambience--${bgAmbience}`} aria-hidden="true" />
          <div className="rv-ambience-pulse" aria-hidden="true" />
        </>
      )}
      {transitionPulse && secTransition !== 'none' && (
        <div className={`rv-sec-transition-pulse rv-sec-transition--${secTransition}`} aria-hidden="true" />
      )}
      {/* Ambient particles layer — only when not in edit mode and particles enabled */}
      {!isEditMode && content.animations?.ambientParticles && content.animations?.ambientParticles !== 'off' && (
        <div className="rv-particle-layer" aria-hidden="true">
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className={`rv-particle ${i % 3 === 0 ? 'fg' : 'bg'}`}
              style={{
                left: `${10 + (i * 37) % 85}%`,
                top: `${10 + (i * 53) % 85}%`,
                width: `${10 + (i * 2) % 13}px`,
                height: `${10 + (i * 2) % 13}px`,
                animationDuration: `${4 + (i % 5)}s`,
                animationDelay: `${- (i % 6)}s`,
                background: i % 3 === 0
                  ? 'radial-gradient(circle, #F5D061 0%, #C5A059 70%, transparent 100%)'
                  : i % 3 === 1
                    ? 'radial-gradient(circle, #FBBF24 0%, #D97706 70%, transparent 100%)'
                    : 'radial-gradient(circle, #FDE047 0%, #F59E0B 70%, transparent 100%)',
              }}
            />
          ))}
        </div>
      )}
      {content.musicUrl && <audio ref={audioRef} src={content.musicUrl} loop preload="none" />}

      {veilEnabled && (
        <VeilIntroOverlay
          key={`${openingGate}-${veilReplayKey}`}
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
        isPreview={isPreview}
        selectedSection={selectedSection}
        onSelectSection={onSelectSection}
        studioEditing={studioEditing}
        ceremonyApi={ceremonyApi}
      />

      {(content.canvasElements || []).length > 0 && (
        <div className="relative z-20 pointer-events-none w-full">
          <div className="w-full px-4 py-4 flex flex-wrap items-start justify-start gap-4">
            {(content.canvasElements || []).map((el) => (
              <div
                key={el.id}
                data-rv-drag={el.id}
                className="pointer-events-auto"
                style={{
                  width: el.width ? `${el.width}px` : 'auto',
                  height: el.height ? `${el.height}px` : 'auto',
                }}
              >
                {el.kind === 'text' ? (
                  <span className="text-lg font-heading">{el.content}</span>
                ) : el.kind === 'image' ? (
                  <img src={el.content} alt={el.label} className="w-full h-full object-contain rounded-xl shadow-md" />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center text-antique-gold-950"
                    dangerouslySetInnerHTML={{ __html: el.content }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {isUdaipur && !isPreview ? (
        <div
          className="fixed bottom-5 left-0 right-0 px-5 z-40 pointer-events-none flex items-center justify-between"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleUdaipurPlay();
            }}
            aria-label={isAutoScrolling ? 'Pause auto-scroll and music' : 'Play auto-scroll and music'}
            title={isAutoScrolling ? 'Pause' : 'Play'}
            className="pointer-events-auto w-11 h-11 rounded-full flex items-center justify-center shadow-lg border-2 transition-transform hover:scale-105"
            style={{
              backgroundColor: '#102747',
              borderColor: '#C8A45D',
              color: '#F8F3E8',
            }}
          >
            {isAutoScrolling ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleJumpToSection('footer');
            }}
            className={`min-h-[44px] px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white shadow-lg border transition-all duration-300 hover:scale-105 ${
              isRsvpVisible ? 'opacity-0 pointer-events-none translate-y-2' : 'pointer-events-auto opacity-100 translate-y-0'
            }`}
            style={{
              backgroundColor: '#173F73',
              borderColor: '#C8A45D',
            }}
          >
            Blessings
          </button>
        </div>
      ) : (
        <FloatingCornerControls
          hasMusic={Boolean(content.musicUrl)}
          isPlaying={isPlaying}
          onToggleMusic={handleToggleMusic}
          sections={enabledSections}
          isPreview={isPreview}
          onJumpToSection={handleJumpToSection}
        />
      )}

      {/* Right-click context menu */}
      {contextMenu && (
        <div
          className="rv-context-menu"
          style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
          onContextMenu={(e) => e.stopPropagation()}
        >
          {(content.canvasElements || []).some((c) => c.id === contextMenu?.targetId) && (
            <>
              <div
                className="rv-context-menu-item"
                onClick={(e) => {
                  e.stopPropagation();
                  const id = contextMenu?.targetId;
                  if (!id || !onDuplicateElement) return;
                  onDuplicateElement(id);
                  setContextMenu(null);
                }}
              >
                <span>Duplicate</span>
                <span className="kbd">Ctrl+D</span>
              </div>
              <div className="rv-context-menu-separator" />
            </>
          )}
          <div className="rv-context-menu-separator" />
          <div
            className="rv-context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const id = contextMenu?.targetId;
              if (!id || !onUpdateElementStyle) return;
              const st = content.elementStyles?.[id] || {};
              const curZ = st.zIndex ?? 0;
              onUpdateElementStyle(id, { zIndex: curZ + 1 });
              setContextMenu(null);
            }}
          >
            <span>Bring Forward</span>
          </div>
          <div
            className="rv-context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const id = contextMenu?.targetId;
              if (!id || !onUpdateElementStyle) return;
              const st = content.elementStyles?.[id] || {};
              const curZ = st.zIndex ?? 0;
              onUpdateElementStyle(id, { zIndex: Math.max(0, curZ - 1) });
              setContextMenu(null);
            }}
          >
            <span>Send Backward</span>
          </div>
          <div className="rv-context-menu-separator" />
          <div
            className="rv-context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const id = contextMenu?.targetId;
              if (!id || !onUpdateElementStyle) return;
              const locked = Boolean(content.elementStyles?.[id]?.locked);
              onUpdateElementStyle(id, { locked: !locked });
              setContextMenu(null);
            }}
          >
            <span>{content.elementStyles?.[contextMenu?.targetId]?.locked ? 'Unlock Element' : 'Lock Element'}</span>
          </div>
          <div className="rv-context-menu-separator" />
          <div
            className="rv-context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const id = contextMenu?.targetId;
              if (!id || !onUpdateElementStyle) return;
              const st = content.elementStyles?.[id] || {};
              const copy: Record<string, unknown> = {};
              ['color','bgColor','fontSize','fontFamily','fontWeight','letterSpacing','lineHeight','textTransform','textShadow','textGradient','textOutline','textAlign','borderRadius','borderWidth','borderColor','shadow','frameShape','flipX','flipY','objectPosX','objectPosY','filterBrightness','filterContrast','filterSaturate','filterBlur','filterSepia','filterGrayscale','filterHueRotate','opacity','width','height','textDecoration','objectFit'].forEach((k) => {
                if (st[k as keyof ElementStyleConfig] !== undefined) copy[k] = st[k as keyof ElementStyleConfig];
              });
              setClipboardStyle(copy as Partial<ElementStyleConfig>);
              setContextMenu(null);
            }}
          >
            <span>Copy Style</span>
          </div>
          <div
            className="rv-context-menu-item"
            onClick={(e) => {
              e.stopPropagation();
              const id = contextMenu?.targetId;
              if (!id || !onUpdateElementStyle || !clipboardStyle) return;
              onUpdateElementStyle(id, clipboardStyle);
              setContextMenu(null);
            }}
          >
            <span>Paste Style</span>
          </div>
          {(content.canvasElements || []).some((c) => c.id === contextMenu?.targetId) && (
            <>
              <div className="rv-context-menu-separator" />
              <div
                className="rv-context-menu-item danger"
                onClick={(e) => {
                  e.stopPropagation();
                  const id = contextMenu?.targetId;
                  if (!id || !onDeleteElement) return;
                  onDeleteElement(id);
                  setContextMenu(null);
                }}
              >
                <span>Delete</span>
                <span className="kbd">Delete</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
      </div>
  );
}
