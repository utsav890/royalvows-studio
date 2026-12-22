import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Undo2,
  Redo2,
  Monitor,
  Smartphone,
  Loader2,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Share2,
  FileArchive,
  FileCode,
  Copy,
  X,
  Image as ImageIcon,
  Sparkles,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  PanelRightClose,
  PanelRightOpen,
  CheckCircle2,
  RotateCcw,
  Grid3X3,
  Magnet,
  Ruler,
  Frame,
  Hand,
  MousePointer2,
  PenTool,
  Square,
  Circle,
  Type,
  Layout,
  Music,
  Layers as LayersIcon,
  Palette,
  Folder,
  Text,
  Settings as SettingsIcon,
  Play,
  Download,
  ChevronLeft,
  ChevronDown,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useProject, useProjects, useUpdateProject } from '@/hooks/useProjects';
import { api } from '@/services/api';
import { useToast } from '@/components/Toast';
import { buildInitialWebsiteState, THEME_PRESETS, DEFAULT_ANIMATIONS, UDAIPUR_DEFAULT_ANIMATIONS, DEFAULT_SECTIONS, DEFAULT_ANIMATION_STUDIO_CONFIG, createDefaultBrandKit } from '@/website/defaults';
import { TEMPLATE_REGISTRY } from '@/website/templates/registry';
import { getAllLayoutVariants } from '@/website/templates/layoutRegistry';
import { Check, Clapperboard } from 'lucide-react';
import { StudioElementsDrawer } from '@/components/studio/StudioElementsDrawer';
import { StudioBackgroundsDrawer } from '@/components/studio/StudioBackgroundsDrawer';
import { CinematicReelModal } from '@/components/studio/CinematicReelModal';
import { AnimationStudioModal } from '@/components/studio/AnimationStudioModal';
import { StudioLayersDrawer } from '@/components/studio/StudioLayersDrawer';
import { ElementInspectorPanel } from '@/components/studio/ElementInspectorPanel';
import { TemplateManagerDrawer } from '@/components/studio/TemplateManagerDrawer';
import { PhotoLibraryDrawer } from '@/components/studio/PhotoLibraryDrawer';
import { BrandKitPanel } from '@/components/studio/BrandKitPanel';
import { TwoWayCodePanel } from '@/components/studio/TwoWayCodePanel';
import { PreviewStudioModal } from '@/components/studio/PreviewStudioModal';
import { toDesignDocument } from '@/website/designDocument';
import {
  validateProjectForExport,
  generateStandaloneHtml,
  buildZipArchive,
  triggerFileDownload,
} from '@/website/exporter';
import { LayoutRenderer } from '@/website/LayoutRenderer';
import type {
  Project,
  WebsiteThemeConfig,
  WebsiteContentConfig,
  WebsiteSectionId,
  WebsiteSectionMeta,
  AnimationSettings,
  AnimationStudioConfig,
  CanvasOverlayElement,
  ElementStyleConfig,
} from '@/types';

type StudioTab = 'wedding' | 'couple' | 'photos' | 'events' | 'sections' | 'layers' | 'elements' | 'backgrounds' | 'theme' | 'animations' | 'music' | 'templates' | 'brandkit' | 'text' | 'uploads' | 'audio' | 'pages' | 'designs';
type MobilePane = 'editor' | 'preview' | 'properties';

interface StudioSnapshot {
  project: Project;
  theme: WebsiteThemeConfig;
  content: WebsiteContentConfig;
}

function serializeSnapshot(snap: StudioSnapshot): string {
  return JSON.stringify({
    title: snap.project.title || '',
    bride_name: snap.project.bride_name || '',
    groom_name: snap.project.groom_name || '',
    wedding_date: snap.project.wedding_date || '',
    wedding_time: snap.project.wedding_time || '',
    venue_name: snap.project.venue_name || '',
    venue_address: snap.project.venue_address || '',
    invitation_message: snap.project.invitation_message || '',
    theme: snap.theme,
    content: snap.content,
  });
}

function optimizeImageToDataUrl(file: File, maxWidth = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function WebsiteStudioPage() {
  const { id: paramId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { success, error: toastError } = useToast();
  const { data: projectsData } = useProjects(1, 50);
  const allProjects = projectsData?.items || [];
  const id = paramId || allProjects[0]?.id || '';
  const { data: fetchedProject, isLoading } = useProject(id);
  const updateProject = useUpdateProject();

  const [draft, setDraft] = useState<StudioSnapshot | null>(null);
  const [savedSnapshotJson, setSavedSnapshotJson] = useState<string>('');
  const [history, setHistory] = useState<StudioSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioSnapshot[]>([]);

  const currentSnapshotJson = useMemo(() => (draft ? serializeSnapshot(draft) : ''), [draft]);
  const hasUnsavedChanges = Boolean(
    draft && savedSnapshotJson && currentSnapshotJson !== savedSnapshotJson
  );

  const [activeTab, setActiveTab] = useState<StudioTab>('wedding');
  const [selectedSection, setSelectedSection] = useState<WebsiteSectionId | null>('hero');
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [canvasElementIds] = useState<string[]>([]);
  const [showGrid, setShowGrid] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [showRulers, setShowRulers] = useState(false);
  const [showSafeArea, setShowSafeArea] = useState(false);
  const [clipboardElement, setClipboardElement] = useState<CanvasOverlayElement | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [zoom, setZoom] = useState<number>(100);
  const [selBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bottomMode, setBottomMode] = useState<'pages' | 'timeline'>('pages');
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview');

  // Canvas Tool System
  type CanvasTool = 'select' | 'pan' | 'rectangle' | 'circle' | 'line' | 'pen' | 'text';
  const [activeTool, setActiveTool] = useState<CanvasTool>('select');
  
  // Canvas Pan State
  const [, setPanOffset] = useState({ x: 0, y: 0 });
  
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedLink, setPublishedLink] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(searchParams.get('export') === '1');
  const [showReelModal, setShowReelModal] = useState(false);
  const [showPreviewStudio, setShowPreviewStudio] = useState(false);
  const [showAnimationStudio, setShowAnimationStudio] = useState(false);
  const [hostedUrl, setHostedUrl] = useState('');
  const [useRootUrl, setUseRootUrl] = useState(true);
  const previewRootRef = useRef<HTMLDivElement>(null);
  const centerPaneRef = useRef<HTMLElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isTestingAudio, setIsTestingAudio] = useState(false);
  const [veilReplayKey, setVeilReplayKey] = useState(0);
  const [animFocus, setAnimFocus] = useState<{ section?: WebsiteSectionId; kind?: string; nonce: number }>({ nonce: 0 });
  const triggerAnimPreview = useCallback((section: WebsiteSectionId, kind: string) => {
    setAnimFocus((prev) => ({ section, kind, nonce: prev.nonce + 1 }));
  }, []);

  useEffect(() => {
    if (!fetchedProject) return;
    if (draft && draft.project.id === fetchedProject.id) return;
    api
      .getProjectEvents(fetchedProject.id)
      .catch(() => [])
      .then((events) => {
        const initial = buildInitialWebsiteState(fetchedProject, events);
        const syncedProject =
          fetchedProject.template_id === 'udaipur-blue-city'
            ? {
              ...fetchedProject,
              wedding_date: fetchedProject.wedding_date || '2027-02-14',
              wedding_time: fetchedProject.wedding_time || '18:30',
              venue_name: fetchedProject.venue_name || 'Taj Lake Palace, Udaipur',
              venue_address: fetchedProject.venue_address || 'Lake Pichola, Udaipur, Rajasthan',
            }
            : fetchedProject;
        const initialSnapshot: StudioSnapshot = {
          project: syncedProject,
          theme: initial.theme,
          content: initial.content,
        };
        setDraft(initialSnapshot);
        setSavedSnapshotJson(serializeSnapshot(initialSnapshot));
        if (fetchedProject.is_published && fetchedProject.publish_slug) {
          setPublishedLink(
            fetchedProject.public_base_url
              ? `${fetchedProject.public_base_url}/invite/${fetchedProject.publish_slug}`
              : `/invite/${fetchedProject.publish_slug}`
          );
        }
      });
  }, [fetchedProject, draft]);

  // Unsaved changes browser warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [hasUnsavedChanges]);

  const commitChange = useCallback((updater: (prev: StudioSnapshot) => StudioSnapshot) => {
    setDraft((prev) => {
      if (!prev) return prev;
      setHistory((h) => [...h.slice(-24), prev]);
      setRedoStack([]);
      return updater(prev);
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || !draft) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [draft, ...r]);
    setDraft(previous);
  }, [history, draft]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0 || !draft) return;
    const next = redoStack[0];
    setRedoStack((r) => r.slice(1));
    setHistory((h) => [...h, draft]);
    setDraft(next);
  }, [redoStack, draft]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y / Ctrl+S / Ctrl+C / Ctrl+V / Ctrl+D / Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const inInput = tag === 'input' || tag === 'textarea' || tag === 'select';
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (mod && ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        handleRedo();
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      } else if (!inInput && mod && e.key.toLowerCase() === 'c' && selectedElementId && draft) {
        const found = (draft.content.canvasElements || []).find((c) => c.id === selectedElementId);
        if (found) setClipboardElement(found);
      } else if (!inInput && mod && e.key.toLowerCase() === 'v' && clipboardElement && draft) {
        e.preventDefault();
        const copy: CanvasOverlayElement = {
          ...clipboardElement,
          id: `${clipboardElement.id}-paste-${Date.now()}`,
          label: `${clipboardElement.label} (Copy)`,
        };
        commitChange((s) => ({
          ...s,
          content: { ...s.content, canvasElements: [...(s.content.canvasElements || []), copy] },
        }));
        setSelectedElementId(copy.id);
      } else if (!inInput && mod && e.key.toLowerCase() === 'd' && selectedElementId && draft) {
        const found = (draft.content.canvasElements || []).find((c) => c.id === selectedElementId);
        if (!found) return;
        e.preventDefault();
        const copy: CanvasOverlayElement = {
          ...found,
          id: `${found.id}-dup-${Date.now()}`,
          label: `${found.label} (Copy)`,
        };
        commitChange((s) => ({
          ...s,
          content: { ...s.content, canvasElements: [...(s.content.canvasElements || []), copy] },
        }));
        setSelectedElementId(copy.id);
      } else if (!inInput && (e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && draft) {
        const found = (draft.content.canvasElements || []).find((c) => c.id === selectedElementId);
        if (!found) return;
        e.preventDefault();
        commitChange((s) => ({
          ...s,
          content: {
            ...s.content,
            canvasElements: (s.content.canvasElements || []).filter((c) => c.id !== selectedElementId),
          },
        }));
        setSelectedElementId(null);
      } else if (!inInput && !mod) {
        // Tool shortcuts
        if (e.key.toLowerCase() === 'v') { e.preventDefault(); setActiveTool('select'); }
        else if (e.key.toLowerCase() === 'h') { e.preventDefault(); setActiveTool('pan'); }
        else if (e.key.toLowerCase() === 'r') { e.preventDefault(); setActiveTool('rectangle'); }
        else if (e.key.toLowerCase() === 'c') { e.preventDefault(); setActiveTool('circle'); }
        else if (e.key.toLowerCase() === 'l') { e.preventDefault(); setActiveTool('line'); }
        else if (e.key.toLowerCase() === 'p') { e.preventDefault(); setActiveTool('pen'); }
        else if (e.key.toLowerCase() === 't') { e.preventDefault(); setActiveTool('text'); }
        else if (e.key === 'Escape') { setActiveTool('select'); setSelectedElementId(null); setMultiSelectedIds([]); }
        else if (e.key === 'g' && mod) { e.preventDefault(); handleGroup(); }
        else if (e.key === 'g' && mod && e.shiftKey) { e.preventDefault(); handleUngroup(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleSave = async () => {
    if (!draft) return;
    setIsSaving(true);
    try {
      await updateProject.mutateAsync({
        id: draft.project.id,
        data: {
          title: draft.project.title,
          template_id: draft.theme.templateId,
          bride_name: draft.project.bride_name,
          groom_name: draft.project.groom_name,
          wedding_date: draft.project.wedding_date,
          wedding_time: draft.project.wedding_time,
          venue_name: draft.project.venue_name,
          venue_address: draft.project.venue_address,
          invitation_message: draft.project.invitation_message,
          theme_config: draft.theme,
          content_config: draft.content,
        },
      });
      setSavedSnapshotJson(serializeSnapshot(draft));
      success('Saved', 'All website changes have been saved.');
    } catch (err) {
      toastError('Save failed', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!draft) return;
    setIsPublishing(true);
    try {
      if (hasUnsavedChanges) await handleSave();
      const res = await api.publishProject(draft.project.id, hostedUrl.trim() || undefined, useRootUrl);
      const url = res.public_url || res.local_preview_path;
      setPublishedLink(url);
      success('Published!', `Guest invitation is live at ${url}`);
    } catch (err) {
      toastError('Publish failed', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setIsPublishing(false);
    }
  };

  const handlePreviewTab = () => {
    if (!draft) return;
    const html = generateStandaloneHtml(draft.project, draft.theme, draft.content);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    window.open(URL.createObjectURL(blob), '_blank', 'noopener,noreferrer');
  };

  const handleExportHtml = () => {
    if (!draft) return;
    const check = validateProjectForExport(draft.project, draft.content);
    if (!check.valid) {
      toastError('Cannot export yet', check.errors.join(' '));
      return;
    }
    const html = generateStandaloneHtml(draft.project, draft.theme, draft.content);
    triggerFileDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'index.html');
    success('Exported HTML', 'Standalone guest index.html downloaded.');
  };

  const handleExportZip = () => {
    if (!draft) return;
    const check = validateProjectForExport(draft.project, draft.content);
    if (!check.valid) {
      toastError('Cannot export yet', check.errors.join(' '));
      return;
    }
    const zipBlob = buildZipArchive(draft.project, draft.theme, draft.content);
    const slug = `${draft.project.bride_name || 'bride'}-${draft.project.groom_name || 'groom'}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    triggerFileDownload(zipBlob, `royalvows-${slug}-website.zip`);
    success('Exported ZIP', 'Website ZIP package downloaded.');
  };

  const handleWhatsAppShare = () => {
    if (!draft) return;
    const text =
      `You are warmly invited to the wedding of ${draft.project.bride_name} & ${draft.project.groom_name}!\n` +
      `Date: ${draft.project.wedding_date || 'TBD'}\nVenue: ${draft.project.venue_name || 'TBD'}` +
      (hostedUrl.trim() ? `\nOpen Invitation: ${hostedUrl.trim()}` : '');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleGroup = () => {
    if (!draft || multiSelectedIds.length < 2) return;
    const groupId = `group-${Date.now()}`;
    commitChange((s) => {
      const nextStyles = { ...(s.content.elementStyles || {}) };
      multiSelectedIds.forEach((id) => {
        nextStyles[id] = { ...(nextStyles[id] || {}), groupId };
      });
      return { ...s, content: { ...s.content, elementStyles: nextStyles } };
    });
    success('Grouped', `${multiSelectedIds.length} elements grouped.`);
  };

  const handleUngroup = () => {
    if (!draft || multiSelectedIds.length === 0) return;
    commitChange((s) => {
      const nextStyles = { ...(s.content.elementStyles || {}) };
      multiSelectedIds.forEach((id) => {
        if (nextStyles[id]) nextStyles[id] = { ...nextStyles[id], groupId: undefined };
      });
      return { ...s, content: { ...s.content, elementStyles: nextStyles } };
    });
    success('Ungrouped', 'Elements ungrouped.');
  };

  const handleAnimationStudioApply = (
    animations: AnimationSettings,
    studioConfig: AnimationStudioConfig,
    timeline?: import('@/animation/AnimationTypes').AnimationTimelineDocument
  ) => {
    if (!draft) return;
    commitChange((s) => ({
      ...s,
      content: {
        ...s.content,
        animations,
        animationStudio: studioConfig,
        ...(timeline ? { animationTimeline: timeline } : {}),
      },
    }));
    triggerAnimPreview('hero', 'replay-all');
    success('Auto Animate Applied', `${studioConfig.preset.replace(/-/g, ' ')} animations applied live.`);
  };

  const handleAnimationStudioPreview = () => {
    triggerAnimPreview('hero', 'replay-all');
  };

  const handleAnimationStudioReplay = () => {
    triggerAnimPreview('hero', 'replay-all');
  };

  const handleAnimationStudioReset = () => {
    if (!draft) return;
    commitChange((s) => ({
      ...s,
      content: {
        ...s.content,
        animations: DEFAULT_ANIMATIONS,
        animationStudio: {
          ...DEFAULT_ANIMATION_STUDIO_CONFIG,
          enabled: false,
        },
      },
    }));
    triggerAnimPreview('hero', 'heroEntrance');
  };

  const updateSelectedSectionMeta = (patch: Partial<WebsiteSectionMeta>) => {
    if (!selectedSection) return;
    commitChange((s) => ({
      ...s,
      content: {
        ...s.content,
        sections: s.content.sections.map((sec) =>
          sec.id === selectedSection ? { ...sec, ...patch } : sec
        ),
      },
    }));
  };

  if (isLoading || !draft) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-rv-antique-gold animate-spin" />
      </div>
    );
  }

  const { project, theme, content } = draft;
  const activeSectionMeta = selectedSection
    ? content.sections.find((s) => s.id === selectedSection) || null
    : null;

  const sidebarTabs: { id: StudioTab; label: string; icon: string }[] = [
    { id: 'templates', label: 'Templates', icon: 'grid_view' },
    { id: 'elements', label: 'Elements', icon: 'interests' },
    { id: 'text', label: 'Text', icon: 'title' },
    { id: 'uploads', label: 'Uploads', icon: 'cloud_upload' },
    { id: 'photos', label: 'Photos', icon: 'photo_library' },
    { id: 'backgrounds', label: 'Backdrop', icon: 'texture' },
    { id: 'audio', label: 'Audio', icon: 'music_note' },
    { id: 'pages', label: 'Pages', icon: 'auto_stories' },
    { id: 'brandkit', label: 'Brand Kit', icon: 'palette' },
    { id: 'designs', label: 'Designs', icon: 'folder_special' },
  ];

  return (
    <div
      className={`rv-app-shell studio-atelier-shell flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : 'min-h-[dvh]'
        }`}
    >
      {/* A. Top Navigation (~60px) */}
      <header className="rv-top-bar">
        <div className="rv-top-bar__group flex-1">
          <a
            href="#"
            onClick={(e) => { e.preventDefault(); navigate('/'); }}
            className="rv-top-bar__brand group"
            title="Back to Dashboard"
            aria-label="RoyalVows Studio Home"
          >
            <div className="rv-top-bar__brand-mark">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3L15.5 8.5L21 9.5L17 14L18 20L12 17L6 20L7 14L3 9.5L8.5 8.5L12 3Z" stroke="#C6A15B" strokeWidth="1.6" strokeLinejoin="round"></path>
                <circle cx="12" cy="12" r="2.2" fill="#F8F0E3"></circle>
              </svg>
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="rv-top-bar__brand-name">RoyalVows</span>
            </div>
          </a>
          <div className="rv-top-bar__divider hidden sm:block" />
          {allProjects.length > 0 ? (
            <div className="rv-top-bar__project hidden sm:flex">
              <button type="button" className="rv-top-bar__project-btn min-w-0 max-w-[220px]">
                <span className="rv-top-bar__project-title truncate">{project.title}</span>
                <ChevronDown className="w-3.5 h-3.5 text-rv-muted-text shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                id="save-status"
                onClick={handleSave}
                disabled={isSaving}
                className="rv-top-bar__save shrink-0 disabled:opacity-60"
                title={hasUnsavedChanges ? 'Save unsaved changes' : 'All changes saved'}
              >
                <span className="rv-top-bar__save-icon" aria-hidden="true">
                  {isSaving ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-rv-primary-burgundy" />
                  ) : hasUnsavedChanges ? (
                    <Upload className="w-3.5 h-3.5 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                </span>
                <span className={`rv-top-bar__save-label ${hasUnsavedChanges ? 'rv-top-bar__save-label--unsaved' : ''}`}>
                  {isSaving ? 'Saving...' : hasUnsavedChanges ? 'Unsaved' : 'Saved'}
                </span>
              </button>
            </div>
          ) : (
            <h1 className="rv-top-bar__project-empty truncate max-w-[200px]">
              {project.title}
            </h1>
          )}
        </div>

        <div className="rv-top-bar__actions shrink-0">
          <div className="rv-top-bar__undo-redo">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="rv-top-bar__icon-btn"
              title="Undo (⌘Z)"
              aria-label="Undo (Cmd+Z)"
            >
              <Undo2 className="rv-top-bar__icon" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="rv-top-bar__icon-btn"
              title="Redo (⌘⇧Z)"
              aria-label="Redo (Cmd+Shift+Z)"
            >
              <Redo2 className="rv-top-bar__icon" />
            </button>
          </div>

          <div role="tablist" aria-label="Project mode" className="rv-top-bar__mode-tabs">
            <button role="tab" id="mode-invitation" aria-selected="true" tabIndex={0} className="rv-top-bar__mode-tab cursor-pointer">Invitation</button>
            <button role="tab" id="mode-website" aria-selected="false" tabIndex={-1} className="rv-top-bar__mode-tab cursor-pointer">Website</button>
            <button role="tab" id="mode-video" aria-selected="false" tabIndex={-1} className="rv-top-bar__mode-tab cursor-pointer">Video</button>
          </div>
        </div>

        <div className="rv-top-bar__group hidden sm:flex shrink-0">
          <div className="rv-top-bar__preview-group" role="group" aria-label="Preview device">
            <button type="button" onClick={() => setPreviewMode('desktop')} aria-label="Desktop preview" title="Desktop View" aria-pressed={previewMode === 'desktop'} className={`rv-top-bar__preview-btn ${previewMode === 'desktop' ? 'rv-top-bar__preview-btn--active' : ''}`}>
              <Monitor className="w-4 h-4" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setPreviewMode('mobile')} aria-label="Mobile preview" title="Mobile View" aria-pressed={previewMode === 'mobile'} className={`rv-top-bar__preview-btn ${previewMode === 'mobile' ? 'rv-top-bar__preview-btn--active' : ''}`}>
              <Smartphone className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button type="button" onClick={handleWhatsAppShare} aria-label="Share invitation" className="rv-top-bar__text-btn">
            <span className="rv-top-bar__text-btn-icon" aria-hidden="true"><Share2 className="w-4 h-4" /></span>
            <span className="font-label text-label-md hidden 2xl:inline">Share</span>
          </button>

          <button type="button" onClick={() => setShowPreviewStudio(true)} aria-label="Preview" className="rv-top-bar__text-btn">
            <span className="rv-top-bar__text-btn-icon" aria-hidden="true"><Play className="w-4 h-4 text-rv-primary-burgundy" /></span>
            <span className="font-label text-label-md hidden 2xl:inline">Preview</span>
          </button>

          <button type="button" onClick={() => setShowExportModal(true)} aria-label="Export" className="rv-top-bar__text-btn">
            <span className="rv-top-bar__text-btn-icon" aria-hidden="true"><Download className="w-4 h-4 text-rv-primary-burgundy" /></span>
            <span className="font-label text-label-md hidden 2xl:inline">Export</span>
          </button>

          <button type="button" onClick={() => setIsFullscreen((f) => !f)} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} className="rv-top-bar__icon-btn">
            {isFullscreen ? <Minimize2 className="rv-top-bar__icon" /> : <Maximize2 className="rv-top-bar__icon" />}
          </button>
          {draft.content.enableVeilIntro && (
            <button type="button" onClick={() => setVeilReplayKey((key) => key + 1)} aria-label="Replay invitation intro" title="Replay intro" className="rv-top-bar__icon-btn">
              <RotateCcw className="rv-top-bar__icon" />
            </button>
          )}
          <button type="button" onClick={() => setShowReelModal(true)} aria-label="Open Reel studio" title="Convert to Reel" className="rv-top-bar__icon-btn">
            <Clapperboard className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setShowAnimationStudio(true)} aria-label="Open Animation Studio" title="Animation Studio" className="inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold bg-[#e6c35c] hover:bg-[#d4af37] text-[#4f0e1c] border border-[#b8922d] transition-all shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Animate</span>
          </button>
          <button type="button" className="rv-top-bar__publish" onClick={handlePublish} disabled={isPublishing}>
            <span className="font-label text-label-md">Publish</span>
          </button>
        </div>
      </header>
      {/* Section Toolbar Sub-bar - shows when a section is selected but no element */}
      {activeSectionMeta && !selectedElementId && (
        <div className="hidden lg:flex items-center justify-between gap-3 px-3 py-2 bg-rv-warm-ivory border-b border-rv-border shrink-0">
          <span className="text-xs font-semibold text-rv-primary-burgundy truncate max-w-[200px]">
            Page: {activeSectionMeta.label}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={content.sections.findIndex((s) => s.id === activeSectionMeta.id) === 0}
              onClick={() => {
                const idx = content.sections.findIndex((s) => s.id === activeSectionMeta.id);
                if (idx > 0) {
                  commitChange((s) => {
                    const arr = [...s.content.sections];
                    const [item] = arr.splice(idx, 1);
                    arr.splice(idx - 1, 0, item);
                    return { ...s, content: { ...s.content, sections: arr } };
                  });
                }
              }}
              title="Move Page Up"
              className="p-1.5 rounded-full bg-rv-soft-white text-rv-primary-burgundy hover:bg-rv-warm-ivory disabled:opacity-40 border border-rv-border"
              aria-label="Move Page Up"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={content.sections.findIndex((s) => s.id === activeSectionMeta.id) === content.sections.length - 1}
              onClick={() => {
                const idx = content.sections.findIndex((s) => s.id === activeSectionMeta.id);
                if (idx >= 0 && idx < content.sections.length - 1) {
                  commitChange((s) => {
                    const arr = [...s.content.sections];
                    const [item] = arr.splice(idx, 1);
                    arr.splice(idx + 1, 0, item);
                    return { ...s, content: { ...s.content, sections: arr } };
                  });
                }
              }}
              title="Move Page Down"
              className="p-1.5 rounded-full bg-rv-soft-white text-rv-primary-burgundy hover:bg-rv-warm-ivory disabled:opacity-40 border border-rv-border"
              aria-label="Move Page Down"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const newId = `custom-${Date.now()}`;
                const g = project?.groom_name?.trim() || 'Groom';
                const b = project?.bride_name?.trim() || 'Bride';
                const builtInSnapshot = () => {
                  switch (activeSectionMeta.id) {
                    case 'hero':
                      return {
                        subtitle: content.announcement || 'Together with their families',
                        label: `${g} & ${b} (Copy)`,
                        body: [project?.wedding_date, project?.venue_name].filter(Boolean).join(' · ') || 'Wedding Celebration',
                        imageUrl: content.heroBgUrl || content.couplePhotoUrl || (theme.layoutVariant === 'udaipur-blue-city' ? '/assets/templates/udaipur-courtyard-bg.jpg' : undefined),
                        badgeText: content.heroLocationLabel || 'Save The Date',
                      };
                    case 'blessings':
                      return {
                        subtitle: content.hindiBlessing || 'श्री गणेशाय नमः',
                        label: 'Blessings (Copy)',
                        body: content.blessingSubtitle || 'With the divine blessings of Lord Ganesha and our beloved elders, we joyfully invite you to celebrate our union.',
                        imageUrl: content.blessingImageUrl || undefined,
                      };
                    case 'couple':
                      return {
                        subtitle: 'Royal Introduction',
                        label: 'Meet The Couple (Copy)',
                        body: `${content.groomFamily || ''} & ${content.brideFamily || ''}`,
                        imageUrl: content.groomPhotoUrl || content.bridePhotoUrl || undefined,
                      };
                    case 'events':
                      const ev0 = content.events[0];
                      return {
                        subtitle: 'Main Ceremony',
                        label: `${ev0?.name || 'Wedding Ceremony'} (Copy)`,
                        body: ev0 ? `${ev0.date || ''} · ${ev0.time || ''} · ${ev0.venue || ''}`.replace(/^[\s·]+|[\s·]+$/g, '') : 'Event details',
                        imageUrl: ev0?.imageUrl || (theme.layoutVariant === 'udaipur-blue-city' ? '/assets/templates/udaipur-mandap-bg.jpg' : undefined),
                      };
                    case 'moments':
                      return {
                        subtitle: content.momentsSubtitle || 'Captured Forever',
                        label: `${content.momentsTitle || 'Our Moments'} (Copy)`,
                        imageUrl: content.moments?.[0]?.imageUrl || undefined,
                        body: content.moments?.[0]?.caption || '',
                      };
                    case 'venue':
                      return {
                        subtitle: 'Venue & Location',
                        label: `${project?.venue_name || 'Wedding Venue'} (Copy)`,
                        body: project?.venue_address || 'Venue address',
                        ctaLabel: content.mapUrl ? 'Get Directions' : undefined,
                        ctaUrl: content.mapUrl || undefined,
                      };
                    case 'family':
                      return {
                        subtitle: 'With Warmth & Blessings',
                        label: 'Family Invitation (Copy)',
                        body: project?.invitation_message || content.closingBlessing || `${content.brideFamily} & ${content.groomFamily}`,
                      };
                    case 'footer':
                      return {
                        subtitle: 'With Love & Gratitude',
                        label: `${g} & ${b} (Copy)`,
                        body: content.thankYouMessage || content.closingBlessing || 'Thank you for celebrating with us.',
                      };
                    default:
                      return {};
                  }
                };
                const duplicateMeta = {
                  ...activeSectionMeta,
                  ...(String(activeSectionMeta.id).startsWith('custom-') ? {} : builtInSnapshot()),
                  id: newId,
                  label: String(activeSectionMeta.id).startsWith('custom-')
                    ? `${activeSectionMeta.label} (Copy)`
                    : (builtInSnapshot().label || `${activeSectionMeta.label} (Copy)`),
                  enabled: true,
                };
                commitChange((s) => {
                  const idx = s.content.sections.findIndex((sec) => sec.id === activeSectionMeta.id);
                  const arr = [...s.content.sections];
                  arr.splice(idx >= 0 ? idx + 1 : arr.length, 0, duplicateMeta);
                  return { ...s, content: { ...s.content, sections: arr } };
                });
                setSelectedSection(newId);
                setTimeout(() => {
                  document.querySelector(`[data-rv-section="${newId}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 60);
              }}
              title="Duplicate this page"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold bg-rv-soft-white text-rv-primary-burgundy hover:bg-rv-warm-ivory border border-rv-border"
            >
              <Copy className="w-3 h-3" />
              <span className="hidden sm:inline">Duplicate</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const newId = `custom-${Date.now()}`;
                commitChange((s) => {
                  const idx = s.content.sections.findIndex((sec) => sec.id === activeSectionMeta.id);
                  const arr = [...s.content.sections];
                  arr.splice(idx >= 0 ? idx + 1 : arr.length, 0, {
                    id: newId,
                    label: 'New Royal Page',
                    enabled: true,
                    subtitle: 'Wedding Details',
                    body: 'Add your custom invitation message, dress code, or travel notes here.',
                    imageUrl:
                      s.theme.templateId === 'udaipur-blue-city'
                        ? '/assets/templates/udaipur-mandap-bg.jpg'
                        : 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
                  });
                  return { ...s, content: { ...s.content, sections: arr } };
                });
                setSelectedSection(newId);
              }}
              title="Insert a new page below"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold bg-rv-primary-burgundy text-white hover:bg-rv-deep-wine"
            >
              <Plus className="w-3 h-3" />
              <span className="hidden sm:inline">Add Page</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Remove "${activeSectionMeta.label}" page?`)) {
                  commitChange((s) => ({
                    ...s,
                    content: {
                      ...s.content,
                      sections: s.content.sections.filter((sec) => sec.id !== activeSectionMeta.id),
                    },
                  }));
                  setSelectedSection(null);
                }
              }}
              title="Remove this page"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden sm:inline">Remove</span>
            </button>
          </div>
        </div>
      )}
      <div className="mobile-pane-tab-bar flex lg:hidden border-b border-[var(--rv-border)] bg-[var(--rv-soft-white)]">
        {( [
            { id: 'editor', label: 'Edit Content' },
            { id: 'preview', label: 'Live Preview' },
            { id: 'properties', label: 'Properties' },
          ] as { id: MobilePane; label: string }[]
        ).map((pane) => (
          <button
            key={pane.id}
            onClick={() => setMobilePane(pane.id)}
            className={`flex-1 py-2.5 text-xs font-semibold border-b-2 ${mobilePane === pane.id
              ? 'border-[var(--rv-primary-burgundy)] text-[var(--rv-primary-burgundy)] bg-[var(--rv-primary-tint)]'
              : 'border-transparent text-[var(--rv-muted-text)]'
              }`}
          >
            {pane.label}
          </button>
        ))}
      </div>

      {/* 3-Panel Studio Workspace */}
      <div className="rv-workspace studio-atelier-workspace flex-1 flex min-h-0 overflow-hidden relative">
        {/* B. Left Toolbar (~260px-300px) */}
        <aside
          className={`rv-left-panel studio-atelier-left ${mobilePane === 'editor' ? 'flex w-full lg:w-[300px]' : '!hidden lg:!flex lg:w-[300px]'} shrink-0 bg-rv-soft-white border-r border-rv-border min-h-0`}
          aria-label="Asset library"
        >
          {/* Vertical Navigation Rail */}
          <nav className="studio-atelier-rail w-[72px] shrink-0 border-r border-rv-border bg-rv-soft-white flex flex-col items-center py-sm gap-xs overflow-y-auto" aria-label="Editor tools">
            {sidebarTabs.map((t) => {
              const active = activeTab === t.id;
              const iconMap: Record<string, React.ReactNode> = {
                templates: <Layout className="w-5 h-5" />,
                elements: <LayersIcon className="w-5 h-5" />,
                text: <Text className="w-5 h-5" />,
                uploads: <Upload className="w-5 h-5" />,
                photos: <ImageIcon className="w-5 h-5" />,
                backgrounds: <Palette className="w-5 h-5" />,
                audio: <Music className="w-5 h-5" />,
                pages: <Folder className="w-5 h-5" />,
                brandkit: <SettingsIcon className="w-5 h-5" />,
                designs: <ImageIcon className="w-5 h-5" />,
              };
              return (
                <button
                  key={t.id}
                  type="button"
                  data-rail-tab={t.id}
                  data-active={active}
                  onClick={() => setActiveTab(t.id)}
                  className={`rail-tab w-[64px] py-sm rounded-sm flex flex-col items-center gap-xs cursor-pointer ${active ? 'bg-[var(--rv-primary-tint)] text-[var(--rv-primary-burgundy)] border-r-2 border-[var(--rv-primary-burgundy)]' : 'text-[var(--rv-muted-text)] hover:text-[var(--rv-primary-burgundy)] hover:bg-[var(--rv-surface-subtle)]'}`}
                >
                  {iconMap[t.id] || <span className="text-[18px]" aria-hidden="true">{t.icon}</span>}
                  <span className={`font-label text-[10px] whitespace-nowrap ${active ? 'font-semibold' : 'font-medium'}`}>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Expandable Content Panel */}
          <div className="studio-atelier-drawer flex-1 flex flex-col min-w-0 min-h-0 bg-rv-soft-white">
            {/* Search Header */}
            <div className="studio-search-header">
              <div className="studio-search-title-row">
                <h2 id="drawer-title" className="studio-search-title">
                  {sidebarTabs.find((t) => t.id === activeTab)?.label}
                </h2>
                <button type="button" aria-label="Collapse panel" className="studio-search-collapse">
                  <ChevronLeft className="studio-search-collapse-icon w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {/* Search */}
              <label className="studio-search-field">
                <div className="studio-search-control">
                  <span aria-hidden="true" className="studio-search-icon">
                    <Search className="studio-search-icon-symbol w-4 h-4" aria-hidden="true" />
                  </span>
                  <input type="search" placeholder="Search assets" className="studio-search-input" />
                </div>
              </label>
            </div>

            {/* Drawer Body Content */}
            <div className="flex-1 overflow-y-auto p-lg flex flex-col gap-lg">
              {activeTab === 'text' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      const id = `text-${Date.now()}`;
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          canvasElements: [
                            ...(s.content.canvasElements || []),
                            {
                              id,
                              sectionId: selectedSection || 'hero',
                              kind: 'text',
                              label: 'Editorial Heading',
                              content: 'Your Editorial Heading',
                              x: 50,
                              y: 50,
                              width: 320,
                              height: 80,
                            },
                          ],
                        },
                      }));
                      setSelectedElementId(id);
                      success('Text added', 'Editorial heading added to the invitation canvas.');
                    }}
                    className="rv-btn-primary w-full py-2 text-xs"
                  >
                    Add Editorial Heading
                  </button>

                  <div className="space-y-2">
                    <span className="rv-label text-xs">Hindi &amp; Couple Presets</span>
                    <button
                      type="button"
                      onClick={() =>
                        commitChange((s) => ({
                          ...s,
                          content: { ...s.content, hindiBlessing: '॥ शुभ विवाह ॥' },
                        }))
                      }
                      className="w-full p-3 rounded-sm bg-rv-warm-ivory border border-rv-border hover:border-rv-antique-gold text-center"
                    >
                      <span className="font-hindi text-xl text-rv-primary-burgundy block">॥ शुभ विवाह ॥</span>
                      <span className="text-[11px] text-rv-muted-text">Noto Serif Devanagari</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        commitChange((s) => ({
                          ...s,
                          content: {
                            ...s.content,
                            announcement: `${project.bride_name || 'Bride'} & ${project.groom_name || 'Groom'}`,
                          },
                        }))
                      }
                      className="w-full p-3 rounded-sm bg-rv-warm-ivory border border-rv-border hover:border-rv-antique-gold text-center"
                    >
                      <span className="font-heading text-xl text-rv-deep-wine block">
                        {project.bride_name || 'Bride'} &amp; {project.groom_name || 'Groom'}
                      </span>
                      <span className="text-[11px] text-rv-muted-text">Cormorant Garamond</span>
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'wedding' && (
                <>
                  <div className="studio-wedding-fields">
                    <div className="studio-wedding-field">
                      <label className="rv-label studio-wedding-label">Wedding Date</label>
                      <input
                        type="date"
                        className="rv-input studio-wedding-input"
                        value={project.wedding_date || ''}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, project: { ...s.project, wedding_date: e.target.value } }))
                        }
                      />
                    </div>
                    <div className="studio-wedding-field">
                      <label className="rv-label studio-wedding-label">Time</label>
                      <input
                        type="time"
                        className="rv-input studio-wedding-input"
                        value={project.wedding_time || ''}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, project: { ...s.project, wedding_time: e.target.value } }))
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <label className="rv-label text-xs">Hero Announcement</label>
                    <textarea
                      rows={2}
                      className="rv-input py-2 text-xs"
                      value={content.announcement}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, announcement: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Hindi / Regional Blessing</label>
                    <input
                      className="rv-input py-2 text-sm font-hindi"
                      value={content.hindiBlessing}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, hindiBlessing: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Venue Name</label>
                    <input
                      className="rv-input py-2 text-sm"
                      value={project.venue_name || ''}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, project: { ...s.project, venue_name: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Venue Address</label>
                    <input
                      className="rv-input py-2 text-sm"
                      value={project.venue_address || ''}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, project: { ...s.project, venue_address: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Google Maps URL</label>
                    <input
                      className="rv-input py-2 text-xs"
                      value={content.mapUrl}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, mapUrl: e.target.value } }))
                      }
                    />
                  </div>
                </>
              )}

              {activeTab === 'couple' && (
                <>
                  <div>
                    <label className="rv-label text-xs">Bride Name</label>
                    <input
                      className="rv-input py-2 text-sm"
                      value={project.bride_name || ''}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, project: { ...s.project, bride_name: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Bride Introduction</label>
                    <textarea
                      rows={2}
                      className="rv-input py-2 text-xs"
                      value={content.brideIntro}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, brideIntro: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Groom Name</label>
                    <input
                      className="rv-input py-2 text-sm"
                      value={project.groom_name || ''}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, project: { ...s.project, groom_name: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Groom Introduction</label>
                    <textarea
                      rows={2}
                      className="rv-input py-2 text-xs"
                      value={content.groomIntro}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, groomIntro: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Family Invitation Message</label>
                    <textarea
                      rows={3}
                      className="rv-input py-2 text-xs"
                      value={project.invitation_message || ''}
                      onChange={(e) =>
                        commitChange((s) => ({
                          ...s,
                          project: { ...s.project, invitation_message: e.target.value },
                        }))
                      }
                    />
                  </div>
                </>
              )}

              {activeTab === 'photos' || activeTab === 'uploads' ? (
                <div className="space-y-4">
                  {(
                    [
                      { label: 'Bride Portrait', key: 'bridePhotoUrl' },
                      { label: 'Groom Portrait', key: 'groomPhotoUrl' },
                      { label: 'Couple / Share Thumbnail', key: 'couplePhotoUrl' },
                      { label: 'Blessings / Ganesh Image', key: 'blessingImageUrl' },
                    ] as const
                  ).map((item) => (
                    <div key={item.key} className="p-3 rounded-xl border border-rv-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-xs text-rv-primary-burgundy">{item.label}</span>
                        {content[item.key] && (
                          <button
                            onClick={() =>
                              commitChange((s) => ({ ...s, content: { ...s.content, [item.key]: '' } }))
                            }
                            className="text-xs text-red-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <label className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-dashed border-rv-antique-gold text-xs cursor-pointer hover:bg-rv-warm-ivory">
                        <Upload className="w-3.5 h-3.5" />
                        Upload Image
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file);
                            commitChange((s) => ({
                              ...s,
                              content: { ...s.content, [item.key]: dataUrl },
                            }));
                          }}
                        />
                      </label>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-rv-border">
                    <p className="text-xs font-semibold text-rv-primary-burgundy mb-2">Photo Library</p>
                    <PhotoLibraryDrawer
                      photos={content.uploadedPhotos || []}
                      groomPhotoUrl={content.groomPhotoUrl}
                      bridePhotoUrl={content.bridePhotoUrl}
                      couplePhotoUrl={content.couplePhotoUrl}
                      optimizeImage={optimizeImageToDataUrl}
                      onAddPhotos={(assets) => {
                        commitChange((s) => ({
                          ...s,
                          content: {
                            ...s.content,
                            uploadedPhotos: [...assets, ...(s.content.uploadedPhotos || [])],
                          },
                        }));
                        success('Photos uploaded', `${assets.length} photo(s) added to library.`);
                      }}
                      onDeletePhoto={(id) =>
                        commitChange((s) => ({
                          ...s,
                          content: {
                            ...s.content,
                            uploadedPhotos: (s.content.uploadedPhotos || []).filter((p) => p.id !== id),
                          },
                        }))
                      }
                      onSetGroomPhoto={(url) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, groomPhotoUrl: url } }))
                      }
                      onSetBridePhoto={(url) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, bridePhotoUrl: url } }))
                      }
                      onSetCouplePhoto={(url) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, couplePhotoUrl: url } }))
                      }
                      onInsertOnCanvas={(asset) => {
                        const id = `el-img-${Date.now()}`;
                        commitChange((s) => ({
                          ...s,
                          content: {
                            ...s.content,
                            canvasElements: [
                              ...(s.content.canvasElements || []),
                              {
                                id,
                                sectionId: selectedSection || 'hero',
                                kind: 'image',
                                label: asset.name,
                                content: asset.dataUrl,
                                x: 0,
                                y: 0,
                                width: 180,
                              },
                            ],
                          },
                        }));
                        setSelectedElementId(id);
                      }}
                      onError={(title, msg) => toastError(title, msg)}
                    />
                  </div>
                </div>
              ) : null}

              {activeTab === 'events' && (
                <div className="space-y-3">
                  <button
                    onClick={() =>
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          events: [
                            ...s.content.events,
                            {
                              id: `ev-${Date.now()}`,
                              name: 'New Ceremony',
                              date: project.wedding_date || '2027-02-14',
                              time: '6:00 PM',
                              venue: project.venue_name || 'Palace Courtyard',
                              description: '',
                            },
                          ],
                        },
                      }))
                    }
                    className="rv-btn-secondary w-full py-2 text-xs"
                  >
                    <Plus className="w-4 h-4" /> Add Event
                  </button>
                  {content.events.map((ev, idx) => (
                    <div key={ev.id} className="p-3 rounded-xl border border-rv-border space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-rv-primary-burgundy">{ev.name}</span>
                        <div className="flex gap-1">
                          <button
                            disabled={idx === 0}
                            onClick={() =>
                              commitChange((s) => {
                                const arr = [...s.content.events];
                                [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                return { ...s, content: { ...s.content, events: arr } };
                              })
                            }
                            className="p-1 rounded border disabled:opacity-40"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() =>
                              commitChange((s) => ({
                                ...s,
                                content: {
                                  ...s.content,
                                  events: s.content.events.filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="p-1 rounded border text-red-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <input
                        className="rv-input py-1.5 text-xs"
                        value={ev.name}
                        placeholder="Event name"
                        onChange={(e) =>
                          commitChange((s) => {
                            const arr = [...s.content.events];
                            arr[idx] = { ...arr[idx], name: e.target.value };
                            return { ...s, content: { ...s.content, events: arr } };
                          })
                        }
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={ev.date}
                          placeholder="Date"
                          onChange={(e) =>
                            commitChange((s) => {
                              const arr = [...s.content.events];
                              arr[idx] = { ...arr[idx], date: e.target.value };
                              return { ...s, content: { ...s.content, events: arr } };
                            })
                          }
                        />
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={ev.time}
                          placeholder="Time"
                          onChange={(e) =>
                            commitChange((s) => {
                              const arr = [...s.content.events];
                              arr[idx] = { ...arr[idx], time: e.target.value };
                              return { ...s, content: { ...s.content, events: arr } };
                            })
                          }
                        />
                      </div>
                      <input
                        className="rv-input py-1.5 text-xs"
                        value={ev.venue}
                        placeholder="Venue"
                        onChange={(e) =>
                          commitChange((s) => {
                            const arr = [...s.content.events];
                            arr[idx] = { ...arr[idx], venue: e.target.value };
                            return { ...s, content: { ...s.content, events: arr } };
                          })
                        }
                      />
                      <textarea
                        rows={4}
                        className="rv-input py-1.5 text-xs resize-y min-h-[72px]"
                        value={ev.description || ''}
                        placeholder="Short description..."
                        onChange={(e) =>
                          commitChange((s) => {
                            const arr = [...s.content.events];
                            arr[idx] = { ...arr[idx], description: e.target.value };
                            return { ...s, content: { ...s.content, events: arr } };
                          })
                        }
                      />
                      <div className="pt-1.5 border-t border-rv-border space-y-1.5">
                        <span className="block text-[11px] font-medium text-rv-muted-text">
                          Event Image / Illustration
                        </span>
                        <div className="flex items-center gap-2.5">
                          {ev.imageUrl ? (
                            <img
                              src={ev.imageUrl}
                              alt={ev.name}
                              className="w-11 h-11 rounded-xl object-cover shrink-0 border"
                              style={{ borderColor: '#C5A059' }}
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-xl bg-rv-warm-ivory border border-dashed border-rv-border flex items-center justify-center shrink-0">
                              <ImageIcon className="w-4 h-4 text-rv-muted-text" />
                            </div>
                          )}
                          <div className="flex flex-wrap xl:flex-nowrap items-center gap-1">
                            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rv-primary-burgundy/10 hover:bg-burgundy-100 text-rv-primary-burgundy border border-burgundy-200 text-[11px] font-medium cursor-pointer transition-colors">
                              <Upload className="w-3 h-3" />
                              Upload Image
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = '';
                                  if (!file) return;
                                  try {
                                    const dataUrl = await optimizeImageToDataUrl(file, 400);
                                    commitChange((s) => {
                                      const arr = [...s.content.events];
                                      arr[idx] = { ...arr[idx], imageUrl: dataUrl };
                                      return { ...s, content: { ...s.content, events: arr } };
                                    });
                                  } catch {
                                    toastError('Upload failed', 'Could not read the selected image.');
                                  }
                                }}
                              />
                            </label>
                            {ev.imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  commitChange((s) => {
                                    const arr = [...s.content.events];
                                    const { imageUrl: _removed, ...rest } = arr[idx];
                                    arr[idx] = rest;
                                    return { ...s, content: { ...s.content, events: arr } };
                                  })
                                }
                                className="px-2 py-1.5 rounded-lg text-[11px] font-medium text-rv-muted-text hover:text-red-600 hover:bg-red-50 border border-rv-border transition-colors"
                              >
                                Remove / Reset to Default Icon
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'sections' || activeTab === 'pages' ? (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {content.sections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        onClick={() => setSelectedSection(sec.id)}
                        className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer ${selectedSection === sec.id
                          ? 'border-burgundy-950 bg-rv-primary-burgundy/10'
                          : 'border-rv-border'
                          }`}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={sec.enabled}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              commitChange((s) => {
                                const arr = [...s.content.sections];
                                arr[idx] = { ...arr[idx], enabled: e.target.checked };
                                return { ...s, content: { ...s.content, sections: arr } };
                              })
                            }
                          />
                          <input
                            type="text"
                            value={sec.label}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              commitChange((s) => {
                                const arr = [...s.content.sections];
                                arr[idx] = { ...arr[idx], label: e.target.value };
                                return { ...s, content: { ...s.content, sections: arr } };
                              })
                            }
                            className="w-full bg-transparent text-xs font-medium text-rv-primary-burgundy focus:outline-none focus:bg-rv-soft-white focus:px-1.5 rounded"
                          />
                        </div>
                        <div className="flex gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              commitChange((s) => {
                                const arr = [...s.content.sections];
                                [arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]];
                                return { ...s, content: { ...s.content, sections: arr } };
                              })
                            }
                            className="p-1 rounded border disabled:opacity-40"
                            title="Move up"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === content.sections.length - 1}
                            onClick={() =>
                              commitChange((s) => {
                                const arr = [...s.content.sections];
                                [arr[idx + 1], arr[idx]] = [arr[idx], arr[idx + 1]];
                                return { ...s, content: { ...s.content, sections: arr } };
                              })
                            }
                            className="p-1 rounded border disabled:opacity-40"
                            title="Move down"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              commitChange((s) => ({
                                ...s,
                                content: {
                                  ...s.content,
                                  sections: s.content.sections.filter((_, i) => i !== idx),
                                },
                              }));
                              if (selectedSection === sec.id) setSelectedSection(null);
                            }}
                            className="p-1 rounded border border-red-200 text-red-600 hover:bg-red-50"
                            title="Remove section"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add back removed sections or create a new custom page */}
                  <div className="pt-3 border-t border-rv-border space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-rv-muted-text">
                        Add Section / Page
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const newId = `custom-${Date.now()}`;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              sections: [
                                ...s.content.sections,
                                {
                                  id: newId,
                                  label: 'Royal Guest Guide',
                                  enabled: true,
                                  subtitle: 'Travel, Stay & Dress Code',
                                  body: 'We are delighted to host you in Udaipur. Traditional Indian festive attire is warmly encouraged.',
                                  imageUrl:
                                    s.theme.templateId === 'udaipur-blue-city'
                                      ? '/assets/templates/udaipur-mandap-bg.jpg'
                                      : 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
                                },
                              ],
                            },
                          }));
                          setSelectedSection(newId);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rv-antique-gold text-ivory-50 hover:opacity-90"
                      >
                        <Plus className="w-3 h-3" />
                        Add Custom Page
                      </button>
                    </div>
                    {DEFAULT_SECTIONS.filter((ds) => !content.sections.some((s) => s.id === ds.id)).length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {DEFAULT_SECTIONS.filter((ds) => !content.sections.some((s) => s.id === ds.id)).map((ds) => (
                          <button
                            key={ds.id}
                            type="button"
                            onClick={() =>
                              commitChange((s) => ({
                                ...s,
                                content: {
                                  ...s.content,
                                  sections: [...s.content.sections, { ...ds, enabled: true }],
                                },
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-rv-primary-burgundy/10 text-rv-primary-burgundy border border-burgundy-200 hover:bg-burgundy-100"
                          >
                            <Plus className="w-3 h-3" />
                            {ds.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {activeTab === 'layers' && (
                <StudioLayersDrawer
                  selectedSection={selectedSection}
                  selectedElementId={selectedElementId}
                  multiSelectedIds={multiSelectedIds}
                  elementIdsOnCanvas={canvasElementIds}
                  canvasElements={content.canvasElements || []}
                  elementStyles={content.elementStyles || {}}
                  onSelectElement={(elId, additive) => {
                    if (additive) {
                      setMultiSelectedIds((prev) =>
                        prev.includes(elId) ? prev.filter((x) => x !== elId) : [...prev, elId]
                      );
                    } else {
                      setMultiSelectedIds([elId]);
                    }
                    setSelectedElementId(elId);
                  }}
                  onUpdateElementStyle={(elId, patch) =>
                    commitChange((s) => ({
                      ...s,
                      content: {
                        ...s.content,
                        elementStyles: {
                          ...(s.content.elementStyles || {}),
                          [elId]: { ...(s.content.elementStyles?.[elId] || {}), ...patch },
                        },
                      },
                    }))
                  }
                  onDuplicateCanvasElement={(el) => {
                    const baseId = el.id.replace(/-copy-\d+$/, '');
                    const newId = `${baseId}-copy-${Date.now()}`;
                    const copy: CanvasOverlayElement = { ...el, id: newId, label: `${el.label} (Copy)` };
                    commitChange((s) => {
                      const origPos = s.content.elementPositions?.[el.id] || { x: 0, y: 0 };
                      const origStyle = s.content.elementStyles?.[el.id];
                      return {
                        ...s,
                        content: {
                          ...s.content,
                          canvasElements: [...(s.content.canvasElements || []), copy],
                          elementPositions: {
                            ...(s.content.elementPositions || {}),
                            [newId]: { x: origPos.x + 20, y: origPos.y + 20 },
                          },
                          elementStyles: origStyle
                            ? {
                                ...(s.content.elementStyles || {}),
                                [newId]: { ...origStyle, locked: false },
                              }
                            : s.content.elementStyles,
                        },
                      };
                    });
                    setSelectedElementId(copy.id);
                    success('Duplicated element', `${copy.label} added with offset position.`);
                  }}
                  onRenameCanvasElement={(id, label) =>
                    commitChange((s) => ({
                      ...s,
                      content: {
                        ...s.content,
                        canvasElements: (s.content.canvasElements || []).map((c) =>
                          c.id === id ? { ...c, label } : c
                        ),
                      },
                    }))
                  }
                  onDeleteCanvasElement={(id) => {
                    commitChange((s) => ({
                      ...s,
                      content: {
                        ...s.content,
                        canvasElements: (s.content.canvasElements || []).filter((c) => c.id !== id),
                      },
                    }));
                    if (selectedElementId === id) setSelectedElementId(null);
                  }}
                  onGroupSelected={() => {
                    const gid = `grp-${Date.now()}`;
                    commitChange((s) => {
                      const next = { ...(s.content.elementStyles || {}) };
                      multiSelectedIds.forEach((id) => {
                        next[id] = { ...(next[id] || {}), groupId: gid };
                      });
                      return { ...s, content: { ...s.content, elementStyles: next } };
                    });
                  }}
                  onUngroupSelected={() => {
                    commitChange((s) => {
                      const next = { ...(s.content.elementStyles || {}) };
                      multiSelectedIds.forEach((id) => {
                        if (next[id]) next[id] = { ...next[id], groupId: undefined };
                      });
                      return { ...s, content: { ...s.content, elementStyles: next } };
                    });
                  }}
                />
              )}

              {activeTab === 'elements' && (
                <StudioElementsDrawer
                  theme={theme}
                  mapUrl={content.mapUrl}
                  selectedSection={selectedSection}
                  optimizeImage={optimizeImageToDataUrl}
                  onInsertComponent={(newSection) => {
                    commitChange((s) => ({
                      ...s,
                      content: {
                        ...s.content,
                        sections: [...s.content.sections, newSection],
                      },
                    }));
                    setSelectedSection(newSection.id);
                  }}
                  onInsertCanvasElement={(el) => {
                    commitChange((s) => ({
                      ...s,
                      content: {
                        ...s.content,
                        canvasElements: [...(s.content.canvasElements || []), el],
                      },
                    }));
                    setSelectedElementId(el.id);
                  }}
                />
              )}

              {activeTab === 'backgrounds' && (
                <StudioBackgroundsDrawer
                  activeSection={activeSectionMeta}
                  theme={theme}
                  heroBgUrl={content.heroBgUrl}
                  optimizeImage={optimizeImageToDataUrl}
                  onApplySectionBackground={(patch) => {
                    if (selectedSection) {
                      updateSelectedSectionMeta(patch);
                    } else if (content.sections[0]) {
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          sections: s.content.sections.map((sec, idx) =>
                            idx === 0 ? { ...sec, ...patch } : sec
                          ),
                        },
                      }));
                    }
                  }}
                  onApplyThemeBackground={(backgroundColor) =>
                    commitChange((s) => ({
                      ...s,
                      theme: { ...s.theme, backgroundColor },
                    }))
                  }
                  onApplyHeroBgImage={(heroBgUrl) =>
                    commitChange((s) => ({
                      ...s,
                      content: { ...s.content, heroBgUrl },
                    }))
                  }
                />
              )}

              {activeTab === 'theme' && (
                <div className="space-y-4">
                  <div>
                    <label className="rv-label text-xs">Templates &amp; Layouts</label>
                    <div className="space-y-4 mt-2">
                      {Object.values(TEMPLATE_REGISTRY).map((template) => {
                        const layout = getAllLayoutVariants().find(l => l.id === template.layoutVariant);
                        const isActive = theme.templateId === template.id;
                        return (
                          <div key={template.id} className={`relative rounded-xl border-2 transition-all ${isActive ? 'border-burgundy-950 bg-rv-primary-burgundy/10' : 'border-rv-border hover:border-antique-gold-300'} overflow-hidden`}>
                            <div className="p-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-heading font-semibold text-rv-primary-burgundy truncate">{template.name}</h4>
                                    {template.featured && <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-rv-antique-gold text-ivory-50">Featured</span>}
                                    {isActive && <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-rv-primary-burgundy text-ivory-50">Active</span>}
                                  </div>
                                  <p className="text-xs text-rv-muted-text mb-2 truncate">{template.description}</p>
                                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                    <span className="px-2 py-0.5 rounded bg-rv-warm-ivory text-rv-muted-text font-medium">{template.category}</span>
                                    {layout && (
                                      <span className="px-2 py-0.5 rounded bg-rv-primary-burgundy/10 text-rv-primary-burgundy font-medium border border-burgundy-200">
                                        Layout: {layout.name}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <div className="w-16 h-10 flex items-center justify-center gap-1 rounded border" style={{ borderColor: theme.secondaryColor }}>
                                    <div className="w-5 h-5 rounded" style={{ backgroundColor: theme.primaryColor }} />
                                    <div className="w-5 h-5 rounded" style={{ backgroundColor: theme.secondaryColor }} />
                                  </div>
                                  <button
                                    onClick={() => {
                                      const preset = THEME_PRESETS[template.id];
                                      if (preset) commitChange((s) => ({ ...s, theme: { ...preset } }));
                                    }}
                                    disabled={isActive}
                                    className={`btn-secondary px-3 py-1.5 text-xs shrink-0 ${isActive ? 'opacity-50 cursor-default' : ''}`}
                                  >
                                    {isActive ? (
                                      <span className="flex items-center gap-1"><Check className="w-3 h-3" />Applied</span>
                                    ) : (
                                      'Apply'
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-rv-border">
                    <div>
                      <label className="rv-label text-xs">Primary</label>
                      <input
                        type="color"
                        className="w-full h-9 rounded border"
                        value={theme.primaryColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, primaryColor: e.target.value } }))
                        }
                      />
                    </div>
                    <div>
                      <label className="rv-label text-xs">Gold / Secondary</label>
                      <input
                        type="color"
                        className="w-full h-9 rounded border"
                        value={theme.secondaryColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, secondaryColor: e.target.value } }))
                        }
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="rv-label text-xs">Background</label>
                      <input
                        type="color"
                        className="w-full h-9 rounded border"
                        value={theme.backgroundColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, backgroundColor: e.target.value } }))
                        }
                      />
                    </div>
                    <div>
                      <label className="rv-label text-xs">Accent</label>
                      <input
                        type="color"
                        className="w-full h-9 rounded border"
                        value={theme.accentColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, accentColor: e.target.value } }))
                        }
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="rv-label text-xs">Heading Font</label>
                      <select className="rv-input py-2 text-xs" value={theme.headingFont} onChange={(e) => commitChange((s) => ({ ...s, theme: { ...s.theme, headingFont: e.target.value } }))}>
                        <option value="Cormorant Garamond">Cormorant Garamond</option>
                        <option value="Cinzel">Cinzel</option>
                        <option value="Playfair Display">Playfair Display</option>
                        <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi</option>
                      </select>
                    </div>
                    <div>
                      <label className="rv-label text-xs">Body Font</label>
                      <select className="rv-input py-2 text-xs" value={theme.bodyFont} onChange={(e) => commitChange((s) => ({ ...s, theme: { ...s.theme, bodyFont: e.target.value } }))}>
                        <option value="DM Sans">DM Sans</option>
                        <option value="Poppins">Poppins</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="rv-label text-xs">Section Spacing</label>
                      <select className="rv-input py-2 text-xs" value={theme.sectionSpacing} onChange={(e) => commitChange((s) => ({ ...s, theme: { ...s.theme, sectionSpacing: e.target.value as any } }))}>
                        <option value="compact">Compact</option>
                        <option value="comfortable">Comfortable</option>
                        <option value="spacious">Spacious</option>
                      </select>
                    </div>
                    <div>
                      <label className="rv-label text-xs">Default Section Border</label>
                      <select className="rv-input py-2 text-xs" value={theme.borderStyle || 'none'} onChange={(e) => commitChange((s) => ({ ...s, theme: { ...s.theme, borderStyle: e.target.value as any } }))}>
                        <option value="none">None</option>
                        <option value="subtle">Subtle</option>
                        <option value="gold-double">Double Gold</option>
                      </select>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-rv-border space-y-2.5">
                    <span className="block text-xs font-semibold text-rv-primary-burgundy">Cinematic Animations</span>
                    <label className="flex items-center justify-between gap-2 text-xs text-rv-muted-text cursor-pointer">
                      <span>Enable Veil Intro Animation</span>
                      <input
                        type="checkbox"
                        checked={Boolean(content.enableVeilIntro)}
                        onChange={(e) =>
                          commitChange((s) => ({
                            ...s,
                            content: { ...s.content, enableVeilIntro: e.target.checked },
                          }))
                        }
                        className="rounded border-rv-border text-rv-primary-burgundy focus:ring-burgundy-950"
                      />
                    </label>
                    {content.enableVeilIntro && (
                      <button
                        type="button"
                        onClick={() => setVeilReplayKey((k) => k + 1)}
                        className="rv-btn-secondary w-full py-1.5 text-xs"
                      >
                        Replay Veil Intro
                      </button>
                    )}
                    <label className="flex items-center justify-between gap-2 text-xs text-rv-muted-text cursor-pointer">
                      <span>Veiled Schedule Cards</span>
                      <input
                        type="checkbox"
                        checked={content.enableCardVeil !== false}
                        onChange={(e) =>
                          commitChange((s) => ({
                            ...s,
                            content: { ...s.content, enableCardVeil: e.target.checked },
                          }))
                        }
                        className="rounded border-rv-border text-rv-primary-burgundy focus:ring-burgundy-950"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-xs text-rv-muted-text cursor-pointer">
                      <span>Floating Petals</span>
                      <input
                        type="checkbox"
                        checked={content.enableFloatingPetals !== false}
                        onChange={(e) =>
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              enableFloatingPetals: e.target.checked,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                ambientParticles: e.target.checked
                                  ? (s.content.animations?.ambientParticles && s.content.animations.ambientParticles !== 'off'
                                    ? s.content.animations.ambientParticles
                                    : 'gold-sparkles')
                                  : 'off',
                              },
                            },
                          }))
                        }
                        className="rounded border-rv-border text-rv-primary-burgundy focus:ring-burgundy-950"
                      />
                    </label>
                  </div>
                </div>
              )}

              {activeTab === 'animations' && (
                <div className="space-y-4">
                  <p className="text-xs text-rv-muted-text">
                    Customize card reveals, scroll entrances, ambient particles, and countdown ticks. Changes apply live and export to your static ZIP.
                  </p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Opening Gate
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.openingGate || (content.enableVeilIntro === false ? 'skip' : 'royal-doors')}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              enableVeilIntro: val !== 'skip',
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                openingGate: val,
                              },
                            },
                          }));
                          setVeilReplayKey((k) => k + 1);
                          triggerAnimPreview('hero', 'gate');
                        }}
                      >
                        <option value="royal-doors">Royal Palace Doors</option>
                        <option value="golden-curtain">Golden Curtain Reveal</option>
                        <option value="floral-gate">Floral Gate Opening</option>
                        <option value="mandala-reveal">Mandala Reveal</option>
                        <option value="soft-fade">Soft Fade Opening</option>
                        <option value="pull-pearls">Pull the Pearls</option>
                        <option value="wax-envelope">Wax Seal Envelope</option>
                        <option value="marigold-arch">Marigold Archway</option>
                        <option value="lotus-bloom">Lotus Blossom Gate</option>
                        <option value="peacock-feather">Peacock Feather Unfurl</option>
                        <option value="elephant-procession">Elephant Procession</option>
                        <option value="skip">Skip Opening Gate</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Hero Entrance
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.heroEntrance || 'majestic-bloom'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                heroEntrance: val,
                              },
                            },
                          }));
                          triggerAnimPreview('hero', 'hero');
                        }}
                      >
                        <option value="none">None</option>
                        <option value="majestic-bloom">Majestic Bloom</option>
                        <option value="arch-rise">Arch Rise</option>
                        <option value="royal-glide">Royal Glide</option>
                        <option value="mandala-unfold">Mandala Unfold</option>
                        <option value="peacock-tail">Peacock Tail Fan</option>
                        <option value="lotus-rise">Lotus Rising</option>
                        <option value="elephant-march">Elephant March</option>
                        <option value="diya-flicker">Sacred Diya Flicker</option>
                        <option value="banner-unfurl">Royal Banner Unfurl</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Card Reveal Style
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.cardRevealStyle || 'fade-reveal'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              enableCardVeil: true,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                cardRevealStyle: val,
                              },
                            },
                          }));
                          triggerAnimPreview('events', 'card-reveal');
                        }}
                      >
                        <option value="fade-reveal">Fade Reveal</option>
                        <option value="3d-flip">3D Flip</option>
                        <option value="curtain-split">Curtain Split</option>
                        <option value="wax-seal-pop">Wax Seal Pop</option>
                        <option value="royal-scroll-unroll">Royal Scroll Unroll</option>
                        <option value="velvet-slide-left">Velvet Slide Left</option>
                        <option value="marigold-burst">Marigold Burst</option>
                        <option value="peacock-feather-reveal">Peacock Feather Reveal</option>
                        <option value="lotus-bloom-reveal">Lotus Bloom</option>
                        <option value="mandala-spin">Mandala Spin</option>
                        <option value="elephant-stampede">Elephant Stampede</option>
                        <option value="diya-glow-reveal">Sacred Diya Glow</option>
                        <option value="rangoli-draw">Rangoli Draw</option>
                        <option value="henna-trace">Henna Trace</option>
                        <option value="silk-unfold">Silk Unfold</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Scroll Entrance
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.scrollEntrance || 'fade-up'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                scrollEntrance: val,
                              },
                            },
                          }));
                          triggerAnimPreview('events', 'scroll');
                        }}
                      >
                        <option value="none">None</option>
                        <option value="fade-up">Fade Up</option>
                        <option value="zoom-soft">Zoom Soft</option>
                        <option value="alternating-slide">Alternating Slide</option>
                        <option value="stagger-rise">Stagger Rise</option>
                        <option value="blur-reveal">Cinematic Blur Reveal</option>
                        <option value="marigold-trail">Marigold Trail</option>
                        <option value="peacock-feather-fall">Peacock Feather Fall</option>
                        <option value="lotus-rise">Lotus Rise</option>
                        <option value="diya-float">Floating Diyas</option>
                        <option value="rangoli-draw-scroll">Rangoli Draw</option>
                        <option value="elephant-parade">Elephant Parade</option>
                        <option value="palace-door-swing">Palace Door Swing</option>
                        <option value="silk-ripple">Silk Ripple</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Card Accent Effect
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.cardAccentEffect || 'none'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                cardAccentEffect: val,
                              },
                            },
                          }));
                          triggerAnimPreview('events', 'accent');
                        }}
                      >
                        <option value="none">None</option>
                        <option value="gold-shimmer">Gold Foil Shimmer</option>
                        <option value="lift-glow">Subtle Lift &amp; Glow</option>
                        <option value="royal-border-pulse">Royal Border Pulse</option>
                        <option value="velvet-tilt">Velvet 3D Tilt</option>
                        <option value="marigold-glow">Marigold Glow</option>
                        <option value="peacock-sheen">Peacock Sheen</option>
                        <option value="lotus-radiance">Lotus Radiance</option>
                        <option value="diya-flicker-accent">Diya Flicker</option>
                        <option value="henna-trace">Henna Trace</option>
                        <option value="mandala-rotate">Mandala Rotate</option>
                        <option value="elephant-trumpet">Elephant Trumpet</option>
                        <option value="silk-sheen">Silk Sheen</option>
                        <option value="gold-dust">Gold Dust Particles</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Ambient Particles
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.ambientParticles || (content.enableFloatingPetals === false ? 'off' : 'gold-sparkles')}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              enableFloatingPetals: val !== 'off',
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                ambientParticles: val,
                              },
                            },
                          }));
                          triggerAnimPreview('hero', 'particles');
                        }}
                      >
                        <option value="off">Off</option>
                        <option value="gold-sparkles">Gold Sparkles</option>
                        <option value="marigold-petals">Marigold Petals</option>
                        <option value="rose-petals">Rose Petals</option>
                        <option value="jasmine-blossoms">Jasmine Blossoms</option>
                        <option value="royal-confetti">Royal Celebration Confetti</option>
                        <option value="lotus-petals">Lotus Petals</option>
                        <option value="peacock-feathers">Peacock Feathers</option>
                        <option value="diya-lights">Floating Diyas</option>
                        <option value="henna-dots">Henna Dots</option>
                        <option value="mandala-sparkles">Mandala Sparkles</option>
                        <option value="elephant-dust">Elephant Dust</option>
                        <option value="rangoli-dust">Rangoli Dust</option>
                        <option value="silk-threads">Silk Threads</option>
                        <option value="monsoon-drops">Monsoon Drops</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Countdown Tick
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.countdownTick || 'static'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                countdownTick: val,
                              },
                            },
                          }));
                          triggerAnimPreview('countdown', 'countdown');
                        }}
                      >
                        <option value="static">Static</option>
                        <option value="flip-digit">Flip Digit</option>
                        <option value="pulse-glow">Gold Pulse Glow</option>
                        <option value="marigold-bloom">Marigold Bloom</option>
                        <option value="peacock-tail-tick">Peacock Tail Tick</option>
                        <option value="lotus-bloom-tick">Lotus Bloom</option>
                        <option value="diya-flicker-tick">Diya Flicker</option>
                        <option value="mandala-spin-tick">Mandala Spin</option>
                        <option value="elephant-step">Elephant Step</option>
                        <option value="rangoli-draw-tick">Rangoli Draw</option>
                        <option value="diya-light-up">Diya Light Up</option>
                        <option value="peacock-feather-sweep">Peacock Feather Sweep</option>
                        <option value="lotus-petal-fall">Lotus Petal Fall</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Section Transitions
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.sectionTransition || 'royal-curtain'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                sectionTransition: val,
                              },
                            },
                          }));
                          triggerAnimPreview('events', 'section-transition');
                        }}
                      >
                        <option value="none">None</option>
                        <option value="royal-curtain">Royal Curtain</option>
                        <option value="marigold-wipe">Marigold Wipe</option>
                        <option value="peacock-fan">Peacock Fan</option>
                        <option value="lotus-bloom-transition">Lotus Bloom</option>
                        <option value="diya-light-sweep">Diya Light Sweep</option>
                        <option value="mandala-rotate-transition">Mandala Rotate</option>
                        <option value="elephant-march-transition">Elephant March</option>
                        <option value="rangoli-draw-transition">Rangoli Draw</option>
                        <option value="diya-lamp-transition">Diya Lamp Pass</option>
                        <option value="peacock-feather-sweep">Peacock Feather Sweep</option>
                        <option value="lotus-petal-rain">Lotus Petal Rain</option>
                        <option value="silk-unfold-transition">Silk Unfold</option>
                        <option value="henna-trace-transition">Henna Trace</option>
                        <option value="monsoon-wave">Monsoon Wave</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-rv-muted-text mb-1">
                        Background Ambience
                      </label>
                      <select
                        className="rv-input py-1.5 text-xs"
                        value={content.animations?.backgroundAmbience || 'subtle-glow'}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          commitChange((s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              animations: {
                                ...DEFAULT_ANIMATIONS,
                                ...(s.content.animations || {}),
                                backgroundAmbience: val,
                              },
                            },
                          }));
                          triggerAnimPreview('hero', 'bg-ambience');
                        }}
                      >
                        <option value="none">None</option>
                        <option value="subtle-glow">Subtle Glow</option>
                        <option value="marigold-aura">Marigold Aura</option>
                        <option value="peacock-shimmer">Peacock Shimmer</option>
                        <option value="lotus-radiance-bg">Lotus Radiance</option>
                        <option value="diya-glow-bg">Diya Glow</option>
                        <option value="mandala-pulse-bg">Mandala Pulse</option>
                        <option value="elephant-dust-bg">Elephant Dust</option>
                        <option value="monsoon-mist">Monsoon Mist</option>
                        <option value="palace-lanterns">Palace Lanterns</option>
                        <option value="starfield-sky">Starry Night</option>
                        <option value="fireflies-night">Fireflies Night</option>
                        <option value="candle-flicker-bg">Candle Flicker</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setVeilReplayKey((k) => k + 1);
                        triggerAnimPreview('hero', 'replay-all');
                      }}
                      className="rv-btn-secondary w-full py-1.5 text-xs"
                    >
                      Replay Animations
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'music' || activeTab === 'audio' ? (
                <div className="space-y-4">
                  <div>
                    <label className="rv-label text-xs">Track Title</label>
                    <input
                      className="rv-input py-2 text-xs"
                      placeholder="e.g., Shehnai & Santoor Ambience"
                      value={content.musicTitle || ''}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, musicTitle: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="rv-label text-xs">Audio URL (MP3 / OGG)</label>
                    <input
                      type="url"
                      className="rv-input py-2 text-xs"
                      placeholder="https://example.com/music.mp3"
                      value={content.musicUrl || ''}
                      onChange={(e) =>
                        commitChange((s) => ({ ...s, content: { ...s.content, musicUrl: e.target.value } }))
                      }
                    />
                  </div>
                  {content.musicUrl && (
                    <button
                      onClick={() => {
                        if (!audioRef.current) audioRef.current = new Audio(content.musicUrl);
                        if (isTestingAudio) {
                          audioRef.current.pause();
                          setIsTestingAudio(false);
                        } else {
                          audioRef.current.src = content.musicUrl!;
                          audioRef.current.play().catch(() => { });
                          setIsTestingAudio(true);
                        }
                      }}
                      className="rv-btn-secondary w-full py-2 text-xs"
                    >
                      {isTestingAudio ? 'Pause Audio Preview' : 'Test Audio'}
                    </button>
                  )}
                  <button
                    onClick={() => navigate(`/projects/${project.id}/guests`)}
                    className="rv-btn-ghost w-full py-2 text-xs border border-rv-border"
                  >
                    Open Guests &amp; WhatsApp Manager →
                  </button>
                </div>
              ) : null}

              {activeTab === 'templates' || activeTab === 'designs' ? (
                <TemplateManagerDrawer
                  project={project}
                  theme={theme}
                  content={content}
                  onApplyTemplate={(templateId) => {
                    const preset = THEME_PRESETS[templateId] || TEMPLATE_REGISTRY[templateId]?.theme;
                    if (!preset) return;
                    commitChange((s) => ({
                      ...s,
                      project: { ...s.project, template_id: templateId },
                      theme: { ...preset, templateId },
                      content: {
                        ...s.content,
                        animations:
                          templateId === 'udaipur-blue-city'
                            ? { ...(s.content.animations || DEFAULT_ANIMATIONS), ...UDAIPUR_DEFAULT_ANIMATIONS }
                            : s.content.animations,
                      },
                    }));
                    success('Template Applied', 'Design updated while preserving all your wedding details.');
                  }}
                  onApplyJsonTemplate={(nextTheme, nextContent, label) => {
                    commitChange((s) => ({
                      ...s,
                      theme: nextTheme,
                      content: {
                        ...nextContent,
                        musicUrl: s.content.musicUrl || nextContent.musicUrl,
                        musicTitle: s.content.musicTitle || nextContent.musicTitle,
                      },
                    }));
                    success('Template Loaded', `"${label}" applied to your invitation.`);
                  }}
                  onNotify={(title, msg) => success(title, msg)}
                />
              ) : null}

              {activeTab === 'brandkit' && (
                <div className="space-y-4">
                  <BrandKitPanel
                    brandKit={content.brandKit}
                    project={project}
                    onUpdateBrandKit={(kit) => commitChange((s) => ({ ...s, content: { ...s.content, brandKit: kit } }))}
                    onApplyPalette={(palette) => {
                      const activePalette = content.brandKit?.colorPalettes.find(p => p.id === palette.id);
                      if (activePalette) {
                        commitChange((s) => ({
                          ...s,
                          content: {
                            ...s.content,
                            brandKit: s.content.brandKit
                              ? { ...s.content.brandKit, activePaletteId: palette.id }
                              : createDefaultBrandKit(s.project.bride_name, s.project.groom_name),
                          },
                        }));
                      }
                    }}
                    onApplyFontPair={(fontPair) => {
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          brandKit: s.content.brandKit
                            ? { ...s.content.brandKit, activeFontPairId: fontPair.id }
                            : createDefaultBrandKit(s.project.bride_name, s.project.groom_name),
                        },
                      }));
                    }}
                    onAddDecoration={(decoration) => {
                      // Add decoration to canvas as SVG element
                      const newEl: CanvasOverlayElement = {
                        id: `el-deco-${decoration.id}-${Date.now()}`,
                        sectionId: selectedSection || 'hero',
                        kind: 'svg',
                        label: decoration.name,
                        content: decoration.svg,
                        x: 100,
                        y: 100,
                        width: 96,
                        height: 96,
                      };
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          canvasElements: [...(s.content.canvasElements || []), newEl],
                          elementPositions: {
                            ...(s.content.elementPositions || {}),
                            [newEl.id]: { x: 100, y: 100 },
                          },
                        },
                      }));
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* C. Center Canvas Area — Live Design Preview via LayoutRenderer */}
        <main
          ref={centerPaneRef}
          className={`rv-center-canvas studio-atelier-canvas ${mobilePane === 'preview' ? 'flex' : '!hidden lg:!flex'} flex-1 flex-col min-w-0 min-h-0 bg-[var(--rv-canvas-grey)] relative`}
        >
          {/* Canvas Tool & Zoom Sub-toolbar */}
          <div className="studio-canvas-toolbar hidden md:flex">
            <div className="flex items-center gap-0.5 bg-rv-surface-subtle rounded-lg p-0.5 border border-rv-border">
              <button
                type="button"
                onClick={() => setActiveTool('select')}
                className={`p-1.5 rounded ${activeTool === 'select' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Selection Tool (V)"
                aria-label="Selection Tool"
              >
                <MousePointer2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('pan')}
                className={`p-1.5 rounded ${activeTool === 'pan' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Pan Tool (H)"
                aria-label="Pan Tool"
              >
                <Hand className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-rv-border mx-0.5" />
              <button
                type="button"
                onClick={() => setActiveTool('rectangle')}
                className={`p-1.5 rounded ${activeTool === 'rectangle' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Rectangle (R)"
                aria-label="Rectangle"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('circle')}
                className={`p-1.5 rounded ${activeTool === 'circle' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Ellipse (C)"
                aria-label="Ellipse"
              >
                <Circle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('line')}
                className={`p-1.5 rounded ${activeTool === 'line' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Line (L)"
                aria-label="Line"
              >
                <Square className="w-3.5 h-3.5 rotate-45" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('pen')}
                className={`p-1.5 rounded ${activeTool === 'pen' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Pen Tool (P)"
                aria-label="Pen Tool"
              >
                <PenTool className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTool('text')}
                className={`p-1.5 rounded ${activeTool === 'text' ? 'bg-rv-soft-white shadow-sm text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                title="Text Tool (T)"
                aria-label="Text Tool"
              >
                <Type className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-1 bg-rv-surface-subtle border border-rv-border rounded-lg px-2 py-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(25, z - 10))}
                  className="p-0.5 text-rv-muted-text hover:text-rv-primary-burgundy"
                  title="Zoom out (min 25%)"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="w-10 text-center font-mono text-[11px] font-semibold text-rv-deep-wine hover:bg-rv-soft-white rounded px-0.5 transition-colors"
                  title={`Current zoom: ${zoom}% — Click to reset to 100%`}
                  aria-label={`Current zoom ${zoom}%, click to reset to 100%`}
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 10))}
                  className="p-0.5 text-rv-muted-text hover:text-rv-primary-burgundy"
                  title="Zoom in (max 200%)"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const avail = (centerPaneRef.current?.clientWidth || 720) - 64;
                    const target = previewMode === 'mobile' ? 390 : 720;
                    const fit = Math.max(25, Math.min(100, Math.floor((avail / target) * 100)));
                    setZoom(fit);
                  }}
                  className="ml-0.5 px-1.5 py-0.5 rounded bg-rv-soft-white text-[10px] font-semibold text-rv-primary-burgundy border border-rv-border hover:bg-rv-warm-ivory"
                  title="Fit canvas to screen"
                >
                  Fit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!selBox) return;
                    const avail = (centerPaneRef.current?.clientWidth || 720) - 48;
                    const padding = 40;
                    const fitW = (avail - padding) / selBox.width;
                    const fitH = (avail - padding) / selBox.height;
                    const fit = Math.max(25, Math.min(200, Math.floor(Math.min(fitW, fitH) * 100)));
                    setZoom(fit);
                    const centerX = selBox.left + selBox.width / 2;
                    const centerY = selBox.top + selBox.height / 2;
                    const availW = centerPaneRef.current?.clientWidth || 720;
                    const availH = centerPaneRef.current?.clientHeight || 720;
                    setPanOffset({ x: availW / 2 - centerX * fit / 100, y: availH / 2 - centerY * fit / 100 });
                  }}
                  className="px-1.5 py-0.5 rounded bg-rv-soft-white text-[10px] font-semibold text-rv-primary-burgundy border border-rv-border hover:bg-rv-warm-ivory disabled:opacity-40"
                  title="Fit selection to screen"
                  disabled={!selBox}
                >
                  Fit Sel
                </button>
              </div>

              <div className="flex items-center gap-0.5 bg-rv-surface-subtle border border-rv-border rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  className={`p-1.5 rounded ${showGrid ? 'bg-rv-primary-tint text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                  title="Toggle alignment grid"
                  aria-label="Toggle alignment grid"
                >
                  <Grid3X3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSnapToGrid((s) => !s)}
                  className={`p-1.5 rounded ${snapToGrid ? 'bg-rv-primary-tint text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                  title="Toggle snap to 8px grid"
                  aria-label="Toggle snap to grid"
                >
                  <Magnet className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowRulers((r) => !r)}
                  className={`p-1.5 rounded ${showRulers ? 'bg-rv-primary-tint text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                  title="Toggle rulers"
                  aria-label="Toggle rulers"
                >
                  <Ruler className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowSafeArea((a) => !a)}
                  className={`p-1.5 rounded ${showSafeArea ? 'bg-rv-primary-tint text-rv-primary-burgundy' : 'text-rv-muted-text hover:text-rv-deep-wine'}`}
                  title="Toggle safe-area guides"
                  aria-label="Toggle safe-area guides"
                >
                  <Frame className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Studio Canvas Header — Horizontal Ruler */}
          {showRulers && (
            <div className="hidden lg:flex h-5 shrink-0 bg-[var(--rv-soft-white)] border-b border-[var(--rv-border)] items-center pl-5 pr-lg select-none" aria-hidden="true">
              <div className="flex-1 flex justify-between text-[var(--rv-font-label-sm)] text-[var(--rv-muted-text)] font-label tabular-nums px-[var(--rv-space-xl)]">
                <span>0</span><span>120</span><span>240</span><span className="text-[var(--rv-primary-burgundy)]">360</span><span>480</span><span>600</span><span>720</span>
              </div>
            </div>
          )}

          <div className="flex-1 flex min-h-0 relative overflow-hidden">
            {/* Left Vertical Ruler */}
            {showRulers && (
              <div className="hidden lg:flex w-5 shrink-0 bg-[var(--rv-soft-white)] border-r border-[var(--rv-border)] flex-col justify-between items-center py-[var(--rv-space-xl)] text-[var(--rv-font-label-sm)] text-[var(--rv-muted-text)] font-label tabular-nums select-none" aria-hidden="true">
                <span>0</span><span>150</span><span className="text-[var(--rv-primary-burgundy)]">300</span><span>450</span><span>600</span>
              </div>
            )}

            {/* Canvas Mat + Centered Artboard */}
            <div className="studio-atelier-mat flex-1 relative overflow-auto">
              {/* Smart Vertical Center Alignment Guide */}
              <div className="hidden lg:block absolute inset-y-0 left-1/2 w-px border-l border-dashed border-[var(--rv-antique-gold)]/50 pointer-events-none" aria-hidden="true"></div>

              {/* Live Design Preview container with zoom scaling */}
              <div
                className={`relative flex items-start justify-center shadow-lg rounded-lg overflow-hidden bg-white ${
                  previewMode === 'mobile'
                    ? 'w-full max-w-[390px]'
                    : 'w-full max-w-full lg:w-[720px] lg:min-w-[720px]'
                }`}
                style={{
                  transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
                  transformOrigin: 'top center',
                }}
              >
                {/* Live Design Preview — renders the actual invitation layout */}
                <LayoutRenderer
                  project={project}
                  theme={theme}
                  content={content}
                  isMobilePreview={previewMode === 'mobile'}
                  isPreview={false}
                  selectedSection={selectedSection}
                  onSelectSection={setSelectedSection}
                  studioEditing={true}
                />

                {/* Canvas overlay elements (custom text, image, SVG elements placed by user) */}
                {(content.canvasElements || []).map((el) => {
                  const style = content.elementStyles?.[el.id];
                  const pos = content.elementPositions?.[el.id] || { x: el.x, y: el.y };
                  const isSelected = selectedElementId === el.id;
                  return (
                    <div
                      key={el.id}
                      data-rv-section={el.sectionId}
                      data-rv-drag="1"
                      data-rv-selected={isSelected ? '1' : '0'}
                      className={`absolute cursor-move select-none ${isSelected ? 'border-2 border-[var(--rv-antique-gold)] shadow-[0_0_0_1px_var(--rv-antique-gold)] bg-white/10' : ''}`}
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width: el.width || style?.width || 200,
                        height: el.height || style?.height || 100,
                        zIndex: style?.zIndex,
                        opacity: style?.opacity ?? 1,
                        transform: style?.rotate ? `rotate(${style.rotate}deg)` : undefined,
                        filter: style?.filterBrightness || style?.filterContrast || style?.filterSaturate || style?.filterBlur || style?.filterSepia || style?.filterHueRotate
                          ? `brightness(${style.filterBrightness ?? 1}) contrast(${style.filterContrast ?? 1}) saturate(${style.filterSaturate ?? 1}) blur(${style.filterBlur ?? 0}px) sepia(${style.filterSepia ?? 0}) hue-rotate(${style.filterHueRotate ?? 0}deg)`
                          : undefined,
                      }}
                    >
                      {el.kind === 'text' && (
                        <div
                          className="w-full h-full flex items-center justify-center p-2 overflow-hidden"
                          style={{
                            fontFamily: style?.fontFamily || theme.headingFont,
                            fontSize: style?.fontSize ? `${style.fontSize}px` : '24px',
                            fontWeight: style?.fontWeight || 'normal',
                            letterSpacing: style?.letterSpacing ? `${style.letterSpacing}em` : '0',
                            lineHeight: style?.lineHeight || 1.5,
                            textTransform: style?.textTransform || 'none',
                            color: style?.color || theme.textColor || '#291711',
                            textAlign: style?.textAlign || 'center',
                            textShadow: style?.textShadow === 'gold' ? '0 0 4px rgba(198, 161, 91, 0.8)' : style?.textShadow === 'soft' ? '0 0 8px rgba(0, 0, 0, 0.3)' : style?.textShadow === 'strong' ? '0 0 12px rgba(0, 0, 0, 0.5)' : 'none',
                            backgroundColor: style?.bgColor || 'transparent',
                            border: style?.borderWidth ? `${style.borderWidth}px solid ${style.borderColor || theme.accentColor}` : 'none',
                            borderRadius: style?.borderRadius ? `${style.borderRadius}px` : '0',
                            padding: style?.padding || '0',
                          }}
                        >
                          {el.content}
                        </div>
                      )}
                      {el.kind === 'image' && (
                        <img
                          src={el.content}
                          alt={el.label}
                          className="w-full h-full object-cover rounded-lg"
                          style={{
                            objectFit: style?.objectFit || 'cover',
                            filter: style?.filterBrightness || style?.filterContrast || style?.filterSaturate || style?.filterBlur || style?.filterSepia || style?.filterHueRotate
                              ? `brightness(${style.filterBrightness ?? 1}) contrast(${style.filterContrast ?? 1}) saturate(${style.filterSaturate ?? 1}) blur(${style.filterBlur ?? 0}px) sepia(${style.filterSepia ?? 0}) hue-rotate(${style.filterHueRotate ?? 0}deg)`
                              : undefined,
                          }}
                        />
                      )}
                      {el.kind === 'svg' && (
                        <div
                          className="w-full h-full flex items-center justify-center"
                          style={{ filter: style?.filterBrightness || style?.filterContrast || style?.filterSaturate || style?.filterBlur || style?.filterSepia || style?.filterHueRotate
                            ? `brightness(${style.filterBrightness ?? 1}) contrast(${style.filterContrast ?? 1}) saturate(${style.filterSaturate ?? 1}) blur(${style.filterBlur ?? 0}px) sepia(${style.filterSepia ?? 0}) hue-rotate(${style.filterHueRotate ?? 0}deg)`
                            : undefined }}
                          dangerouslySetInnerHTML={{ __html: el.content }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>

      {/* Right Panel: Contextual Design Properties */}
      <aside
        className={`studio-atelier-properties rv-right-panel ${mobilePane === 'properties' ? 'flex' : '!hidden lg:!flex'
          } ${rightCollapsed ? 'lg:w-[80px]' : 'lg:w-[280px]'
          } border-l border-rv-border flex-col flex-shrink-0 min-h-0 transition-all duration-200`}
      >
        <div className="flex items-center justify-between px-3 py-3 border-b border-rv-border">
          {!rightCollapsed && (
            <h2 className="font-heading text-base font-semibold text-rv-primary-burgundy">
              Properties
            </h2>
          )}
          <button
            onClick={() => setRightCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-rv-muted-text hover:bg-rv-warm-ivory"
            title={rightCollapsed ? 'Expand properties' : 'Collapse properties'}
          >
            {rightCollapsed ? <PanelRightOpen className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
          </button>
        </div>

        {!rightCollapsed && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {!activeSectionMeta ? (
              <div className="text-center py-12 px-3 space-y-2">
                <Sparkles className="w-8 h-8 text-rv-antique-gold/60 mx-auto" />
                <p className="text-xs font-medium text-rv-primary-burgundy">No section selected</p>
                <p className="text-xs text-rv-muted-text">
                  Click any section in the live preview or Sections list to edit its typography, spacing, borders, and background.
                </p>
              </div>
            ) : (
              <>
                <div className="p-2.5 rounded-xl bg-rv-primary-burgundy/10 border border-burgundy-100 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-rv-primary-burgundy truncate">{activeSectionMeta.label}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const preset = THEME_PRESETS[theme.templateId] || THEME_PRESETS['royal-burgundy'];
                        commitChange((s) => ({
                          ...s,
                          theme: {
                            ...s.theme,
                            headingFont: preset.headingFont,
                            bodyFont: preset.bodyFont,
                          },
                          content: {
                            ...s.content,
                            sections: s.content.sections.map((sec) =>
                              sec.id === selectedSection
                                ? (() => {
                                  const {
                                    padding: _p,
                                    borderStyle: _b,
                                    textColor: _t,
                                    background: _bg,
                                    ...rest
                                  } = sec;
                                  return rest;
                                })()
                                : sec
                            ),
                          },
                        }));
                        success('Styles reset', `${activeSectionMeta.label} restored to template defaults.`);
                      }}
                      title="Reset section & typography overrides to template defaults"
                      className="text-xs font-medium text-rv-primary-burgundy hover:underline"
                    >
                      Reset Styles
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedSection(null)}
                      aria-label="Deselect section"
                      title="Deselect section"
                      className="p-0.5 rounded text-rv-primary-burgundy/70 hover:text-rv-primary-burgundy hover:bg-burgundy-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="studio-page-actions">
                  <button
                    type="button"
                    onClick={() => {
                      const newId = `custom-${Date.now()}`;
                      commitChange((s) => {
                        const idx = s.content.sections.findIndex((sec) => sec.id === activeSectionMeta.id);
                        const arr = [...s.content.sections];
                        arr.splice(idx >= 0 ? idx + 1 : arr.length, 0, {
                          id: newId,
                          label: 'New Royal Page',
                          enabled: true,
                          subtitle: 'Wedding Details',
                          body: 'Add your custom invitation message, dress code, or travel notes here.',
                          imageUrl:
                            s.theme.templateId === 'udaipur-blue-city'
                              ? '/assets/templates/udaipur-mandap-bg.jpg'
                              : 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80',
                        });
                        return { ...s, content: { ...s.content, sections: arr } };
                      });
                      setSelectedSection(newId);
                    }}
                    className="studio-page-action studio-page-action--add"
                  >
                    <Plus className="studio-page-action-icon" />
                    Add Page Below
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          sections: s.content.sections.filter((sec) => sec.id !== activeSectionMeta.id),
                        },
                      }));
                      setSelectedSection(null);
                    }}
                    className="studio-page-action studio-page-action--remove"
                  >
                    <Trash2 className="studio-page-action-icon" />
                    Remove Page
                  </button>
                </div>

                {/* Contextual Element Studio (Typography, Photo Filters, Frame, Layer, Position) */}
                {selectedElementId && (
                  <ElementInspectorPanel
                    selectedElementId={selectedElementId}
                    position={content.elementPositions?.[selectedElementId] || { x: 0, y: 0 }}
                    style={content.elementStyles?.[selectedElementId] || {}}
                    customElement={(content.canvasElements || []).find((c) => c.id === selectedElementId)}
                    onUpdatePosition={(pos) =>
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          elementPositions: {
                            ...(s.content.elementPositions || {}),
                            [selectedElementId]: pos,
                          },
                        },
                      }))
                    }
                    onUpdateStyle={(patch: Partial<ElementStyleConfig>) =>
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          elementStyles: {
                            ...(s.content.elementStyles || {}),
                            [selectedElementId]: {
                              ...(s.content.elementStyles?.[selectedElementId] || {}),
                              ...patch,
                            },
                          },
                        },
                      }))
                    }
                    onUpdateCustomContent={(nextContent) =>
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          canvasElements: (s.content.canvasElements || []).map((c) =>
                            c.id === selectedElementId ? { ...c, content: nextContent } : c
                          ),
                        },
                      }))
                    }
                    onDuplicateCustom={() => {
                      const found = (content.canvasElements || []).find((c) => c.id === selectedElementId);
                      if (!found) return;
                      const baseId = found.id.replace(/-copy-\d+$/, '');
                      const newId = `${baseId}-copy-${Date.now()}`;
                      const copy: CanvasOverlayElement = {
                        ...found,
                        id: newId,
                        label: `${found.label} (Copy)`,
                      };
                      commitChange((s) => {
                        const origPos = s.content.elementPositions?.[found.id] || { x: 0, y: 0 };
                        const origStyle = s.content.elementStyles?.[found.id];
                        return {
                          ...s,
                          content: {
                            ...s.content,
                            canvasElements: [...(s.content.canvasElements || []), copy],
                            elementPositions: {
                              ...(s.content.elementPositions || {}),
                              [newId]: { x: origPos.x + 20, y: origPos.y + 20 },
                            },
                            elementStyles: origStyle
                              ? {
                                  ...(s.content.elementStyles || {}),
                                  [newId]: { ...origStyle, locked: false },
                                }
                              : s.content.elementStyles,
                          },
                        };
                      });
                      setSelectedElementId(copy.id);
                      success('Duplicated element', `${copy.label} added with offset position.`);
                    }}
                    onDeleteCustom={() => {
                      commitChange((s) => ({
                        ...s,
                        content: {
                          ...s.content,
                          canvasElements: (s.content.canvasElements || []).filter((c) => c.id !== selectedElementId),
                        },
                      }));
                      setSelectedElementId(null);
                    }}
                    onResetElement={() =>
                      commitChange((s) => {
                        const nextPos = { ...(s.content.elementPositions || {}) };
                        const nextSty = { ...(s.content.elementStyles || {}) };
                        delete nextPos[selectedElementId];
                        delete nextSty[selectedElementId];
                        return { ...s, content: { ...s.content, elementPositions: nextPos, elementStyles: nextSty } };
                      })
                    }
                    measuredSize={selBox ? { width: selBox.width, height: selBox.height } : null}
                  />
                )}

                {/* Contextual Editable Text for Selected Section */}
                <div className="p-3 rounded-xl bg-rv-warm-ivory/70 border border-rv-border space-y-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-rv-primary-burgundy">
                    Section Text
                  </p>
                  {selectedSection === 'hero' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-rv-muted-text mb-0.5">Groom Name</label>
                          <input
                            className="rv-input py-1.5 text-xs"
                            value={project.groom_name || ''}
                            onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, groom_name: e.target.value } }))}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-rv-muted-text mb-0.5">Bride Name</label>
                          <input
                            className="rv-input py-1.5 text-xs"
                            value={project.bride_name || ''}
                            onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, bride_name: e.target.value } }))}
                          />
                        </div>
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] text-rv-muted-text">Groom Photo</label>
                          {content.groomPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => commitChange((s) => ({ ...s, content: { ...s.content, groomPhotoUrl: '' } }))}
                              className="text-[10px] text-red-600 hover:underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Groom photo URL or upload"
                          value={content.groomPhotoUrl || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, groomPhotoUrl: e.target.value } }))}
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 900);
                            commitChange((s) => ({ ...s, content: { ...s.content, groomPhotoUrl: dataUrl } }));
                          }}
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] text-rv-muted-text">Bride Photo</label>
                          {content.bridePhotoUrl && (
                            <button
                              type="button"
                              onClick={() => commitChange((s) => ({ ...s, content: { ...s.content, bridePhotoUrl: '' } }))}
                              className="text-[10px] text-red-600 hover:underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Bride photo URL or upload"
                          value={content.bridePhotoUrl || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, bridePhotoUrl: e.target.value } }))}
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 900);
                            commitChange((s) => ({ ...s, content: { ...s.content, bridePhotoUrl: dataUrl } }));
                          }}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Hindi Blessing</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.hindiBlessing}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, hindiBlessing: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Location / Subtitle</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Udaipur · City of Lakes"
                          value={content.heroLocationLabel ?? 'Udaipur · City of Lakes'}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, heroLocationLabel: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Announcement</label>
                        <textarea
                          rows={2}
                          className="rv-input studio-announcement-input"
                          value={content.announcement}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, announcement: e.target.value } }))}
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] text-rv-muted-text">Hero Background Image</label>
                          {content.heroBgUrl && (
                            <button
                              type="button"
                              onClick={() => commitChange((s) => ({ ...s, content: { ...s.content, heroBgUrl: '' } }))}
                              className="text-[10px] text-red-600 hover:underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Image URL or upload below"
                          value={content.heroBgUrl || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, heroBgUrl: e.target.value } }))}
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 1400);
                            commitChange((s) => ({ ...s, content: { ...s.content, heroBgUrl: dataUrl } }));
                          }}
                        />
                      </div>
                    </>
                  )}
                  {selectedSection === 'couple' && (
                    <>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Groom Name</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={project.groom_name || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, groom_name: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Bride Name</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={project.bride_name || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, bride_name: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Blessing Subtitle</label>
                        <textarea
                          rows={2}
                          className="rv-input py-1.5 text-xs"
                          value={content.blessingSubtitle}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, blessingSubtitle: e.target.value } }))}
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] text-rv-muted-text">Groom Portrait</label>
                          {content.groomPhotoUrl && (
                            <button
                              type="button"
                              onClick={() => commitChange((s) => ({ ...s, content: { ...s.content, groomPhotoUrl: '' } }))}
                              className="text-[10px] text-red-600 hover:underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 900);
                            commitChange((s) => ({ ...s, content: { ...s.content, groomPhotoUrl: dataUrl } }));
                          }}
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] text-rv-muted-text">Bride Portrait</label>
                          {content.bridePhotoUrl && (
                            <button
                              type="button"
                              onClick={() => commitChange((s) => ({ ...s, content: { ...s.content, bridePhotoUrl: '' } }))}
                              className="text-[10px] text-red-600 hover:underline"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 900);
                            commitChange((s) => ({ ...s, content: { ...s.content, bridePhotoUrl: dataUrl } }));
                          }}
                        />
                      </div>
                    </>
                  )}
                  {selectedSection === 'blessings' && (
                    <>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Hindi Blessing</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.hindiBlessing}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, hindiBlessing: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Blessing Subtitle</label>
                        <textarea
                          rows={2}
                          className="rv-input py-1.5 text-xs"
                          value={content.blessingSubtitle}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, blessingSubtitle: e.target.value } }))}
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <label className="block text-[11px] text-rv-muted-text">Blessing Crest / Photo</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Image URL or upload below"
                          value={content.blessingImageUrl || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, blessingImageUrl: e.target.value } }))}
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 900);
                            commitChange((s) => ({ ...s, content: { ...s.content, blessingImageUrl: dataUrl } }));
                          }}
                        />
                      </div>
                    </>
                  )}
                  {selectedSection === 'moments' && (
                    <>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Moments Subtitle</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.momentsSubtitle ?? 'Captured Forever'}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, momentsSubtitle: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Moments Title</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.momentsTitle ?? 'Our Moments'}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, momentsTitle: e.target.value } }))}
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <label className="block text-[11px] text-rv-muted-text">Featured Couple Photo</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Couple photo URL or upload below"
                          value={content.couplePhotoUrl || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, couplePhotoUrl: e.target.value } }))}
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 1100);
                            commitChange((s) => ({ ...s, content: { ...s.content, couplePhotoUrl: dataUrl } }));
                          }}
                        />
                      </div>
                      {content.moments.length > 0 && (
                        <div className="pt-1 space-y-1.5">
                          <label className="block text-[11px] text-rv-muted-text">Polaroid Captions</label>
                          {content.moments.slice(0, 4).map((m, idx) => (
                            <input
                              key={m.id}
                              className="rv-input py-1 text-xs"
                              placeholder={`Moment ${idx + 1} caption`}
                              value={m.caption}
                              onChange={(e) =>
                                commitChange((s) => ({
                                  ...s,
                                  content: {
                                    ...s.content,
                                    moments: s.content.moments.map((item) =>
                                      item.id === m.id ? { ...item, caption: e.target.value } : item
                                    ),
                                  },
                                }))
                              }
                            />
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  {(selectedSection === 'venue' || selectedSection === 'countdown') && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-rv-muted-text mb-0.5">Wedding Date</label>
                          <input
                            type="date"
                            className="rv-input py-1.5 text-xs"
                            value={project.wedding_date || ''}
                            onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, wedding_date: e.target.value } }))}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-rv-muted-text mb-0.5">Wedding Time</label>
                          <input
                            className="rv-input py-1.5 text-xs"
                            value={project.wedding_time || ''}
                            onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, wedding_time: e.target.value } }))}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Venue Name</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={project.venue_name || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, venue_name: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Venue Address</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={project.venue_address}
                          onChange={(e) => commitChange((s) => ({ ...s, project: { ...s.project, venue_address: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Google Maps URL</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="https://maps.google.com/..."
                          value={content.mapUrl || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, mapUrl: e.target.value } }))}
                        />
                      </div>
                    </>
                  )}
                  {(selectedSection === 'footer' || selectedSection === 'family') && (
                    <>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">RSVP Heading</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.rsvpHeading ?? 'Kindly RSVP'}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, rsvpHeading: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Closing Blessing</label>
                        <textarea
                          rows={2}
                          className="rv-input py-1.5 text-xs"
                          value={content.closingBlessing}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, closingBlessing: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Thank You Message</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.thankYouMessage}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, thankYouMessage: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Bride Family</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.brideFamily}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, brideFamily: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Groom Family</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={content.groomFamily}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, groomFamily: e.target.value } }))}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">WhatsApp Number</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="+91 98..."
                          value={content.whatsappNumber || ''}
                          onChange={(e) => commitChange((s) => ({ ...s, content: { ...s.content, whatsappNumber: e.target.value } }))}
                        />
                      </div>
                    </>
                  )}
                  {String(selectedSection).startsWith('custom-') && (
                    <>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Page Title</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={activeSectionMeta.label}
                          onChange={(e) =>
                            commitChange((s) => ({
                              ...s,
                              content: {
                                ...s.content,
                                sections: s.content.sections.map((sec) =>
                                  sec.id === selectedSection ? { ...sec, label: e.target.value } : sec
                                ),
                              },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Subtitle</label>
                        <input
                          className="rv-input py-1.5 text-xs"
                          value={activeSectionMeta.subtitle || ''}
                          onChange={(e) =>
                            commitChange((s) => ({
                              ...s,
                              content: {
                                ...s.content,
                                sections: s.content.sections.map((sec) =>
                                  sec.id === selectedSection ? { ...sec, subtitle: e.target.value } : sec
                                ),
                              },
                            }))
                          }
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-rv-muted-text mb-0.5">Page Content</label>
                        <textarea
                          rows={3}
                          className="rv-input py-1.5 text-xs"
                          value={activeSectionMeta.body || ''}
                          onChange={(e) =>
                            commitChange((s) => ({
                              ...s,
                              content: {
                                ...s.content,
                                sections: s.content.sections.map((sec) =>
                                  sec.id === selectedSection ? { ...sec, body: e.target.value } : sec
                                ),
                              },
                            }))
                          }
                        />
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] text-rv-muted-text">Page Image (Optional)</label>
                          {activeSectionMeta.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                commitChange((s) => ({
                                  ...s,
                                  content: {
                                    ...s.content,
                                    sections: s.content.sections.map((sec) =>
                                      sec.id === selectedSection ? { ...sec, imageUrl: '' } : sec
                                    ),
                                  },
                                }))
                              }
                              className="text-[10px] text-red-600 hover:underline"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                        <input
                          className="rv-input py-1.5 text-xs"
                          placeholder="Image URL or upload"
                          value={activeSectionMeta.imageUrl || ''}
                          onChange={(e) =>
                            commitChange((s) => ({
                              ...s,
                              content: {
                                ...s.content,
                                sections: s.content.sections.map((sec) =>
                                  sec.id === selectedSection ? { ...sec, imageUrl: e.target.value } : sec
                                ),
                              },
                            }))
                          }
                        />
                        <input
                          type="file"
                          accept="image/*"
                          className="block w-full text-[11px] text-rv-muted-text"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const dataUrl = await optimizeImageToDataUrl(file, 1000);
                            commitChange((s) => ({
                              ...s,
                              content: {
                                ...s.content,
                                sections: s.content.sections.map((sec) =>
                                  sec.id === selectedSection ? { ...sec, imageUrl: dataUrl } : sec
                                ),
                              },
                            }));
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <label className="block text-[11px] text-rv-muted-text mb-0.5">Button Label</label>
                          <input
                            className="rv-input py-1.5 text-xs"
                            placeholder="e.g., View Guide"
                            value={activeSectionMeta.ctaLabel || ''}
                            onChange={(e) =>
                              commitChange((s) => ({
                                ...s,
                                content: {
                                  ...s.content,
                                  sections: s.content.sections.map((sec) =>
                                    sec.id === selectedSection ? { ...sec, ctaLabel: e.target.value } : sec
                                  ),
                                },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-rv-muted-text mb-0.5">Button URL</label>
                          <input
                            className="rv-input py-1.5 text-xs"
                            placeholder="https://..."
                            value={activeSectionMeta.ctaUrl || ''}
                            onChange={(e) =>
                              commitChange((s) => ({
                                ...s,
                                content: {
                                  ...s.content,
                                  sections: s.content.sections.map((sec) =>
                                    sec.id === selectedSection ? { ...sec, ctaUrl: e.target.value } : sec
                                  ),
                                },
                              }))
                            }
                          />
                        </div>
                      </div>
                    </>
                  )}
                  {selectedSection === 'events' && (
                    <div className="space-y-2">
                      <p className="text-[11px] text-rv-muted-text">
                        Edit all events in the <strong>Wedding events</strong> tab on the left, or upload a featured ceremony photo below:
                      </p>
                      {content.events[0] && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="block text-[11px] text-rv-muted-text">Featured Event Photo</label>
                            {content.events[0].imageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  commitChange((s) => ({
                                    ...s,
                                    content: {
                                      ...s.content,
                                      events: s.content.events.map((ev, i) => (i === 0 ? { ...ev, imageUrl: '' } : ev)),
                                    },
                                  }))
                                }
                                className="text-[10px] text-red-600 hover:underline"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="file"
                            accept="image/*"
                            className="block w-full text-[11px] text-rv-muted-text"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const dataUrl = await optimizeImageToDataUrl(file, 1200);
                              commitChange((s) => ({
                                ...s,
                                content: {
                                  ...s.content,
                                  events: s.content.events.map((ev, i) => (i === 0 ? { ...ev, imageUrl: dataUrl } : ev)),
                                },
                              }));
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="rv-label text-xs">Heading Font</label>
                  <select
                    className="rv-input py-2 text-xs"
                    value={theme.headingFont}
                    onChange={(e) =>
                      commitChange((s) => ({ ...s, theme: { ...s.theme, headingFont: e.target.value } }))
                    }
                  >
                    <option value="Cormorant Garamond">Cormorant Garamond</option>
                    <option value="Cinzel">Cinzel</option>
                    <option value="Playfair Display">Playfair Display</option>
                    <option value="Tiro Devanagari Hindi">Tiro Devanagari Hindi</option>
                  </select>
                </div>

                <div>
                  <label className="rv-label text-xs">Body Font</label>
                  <select
                    className="rv-input py-2 text-xs"
                    value={theme.bodyFont}
                    onChange={(e) =>
                      commitChange((s) => ({ ...s, theme: { ...s.theme, bodyFont: e.target.value } }))
                    }
                  >
                    <option value="DM Sans">DM Sans</option>
                    <option value="Poppins">Poppins</option>
                  </select>
                </div>

                <div className="p-3 rounded-xl bg-rv-warm-ivory/70 border border-rv-border space-y-2">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-rv-primary-burgundy block">
                    Theme Brand Colors
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="flex flex-col items-center gap-1 text-[10px] text-rv-muted-text">
                      <input
                        type="color"
                        className="w-full h-8 rounded border cursor-pointer"
                        value={theme.primaryColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, primaryColor: e.target.value } }))
                        }
                      />
                      <span>Primary</span>
                    </label>
                    <label className="flex flex-col items-center gap-1 text-[10px] text-rv-muted-text">
                      <input
                        type="color"
                        className="w-full h-8 rounded border cursor-pointer"
                        value={theme.secondaryColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, secondaryColor: e.target.value } }))
                        }
                      />
                      <span>Gold Accent</span>
                    </label>
                    <label className="flex flex-col items-center gap-1 text-[10px] text-rv-muted-text">
                      <input
                        type="color"
                        className="w-full h-8 rounded border cursor-pointer"
                        value={theme.backgroundColor}
                        onChange={(e) =>
                          commitChange((s) => ({ ...s, theme: { ...s.theme, backgroundColor: e.target.value } }))
                        }
                      />
                      <span>Canvas</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="rv-label text-xs">Section Spacing</label>
                  <select
                    className="rv-input py-2 text-xs"
                    value={activeSectionMeta.padding || theme.sectionSpacing}
                    onChange={(e) =>
                      updateSelectedSectionMeta({
                        padding: e.target.value as WebsiteThemeConfig['sectionSpacing'],
                      })
                    }
                  >
                    <option value="compact">Compact</option>
                    <option value="comfortable">Comfortable</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </div>

                <div>
                  <label className="rv-label text-xs">Section Border</label>
                  <select
                    className="rv-input py-2 text-xs"
                    value={activeSectionMeta.borderStyle || 'none'}
                    onChange={(e) =>
                      updateSelectedSectionMeta({
                        borderStyle: e.target.value as WebsiteSectionMeta['borderStyle'],
                      })
                    }
                  >
                    <option value="none">None</option>
                    <option value="subtle">Subtle Hairline</option>
                    <option value="gold-double">Double Antique Gold</option>
                  </select>
                </div>

                <div>
                  <label className="rv-label text-xs">Section Text Color</label>
                  <input
                    type="color"
                    className="w-full h-9 rounded border"
                    value={activeSectionMeta.textColor || theme.textColor || '#291711'}
                    onChange={(e) => updateSelectedSectionMeta({ textColor: e.target.value })}
                  />
                </div>

                <div className="p-3 rounded-xl bg-rv-warm-ivory/70 border border-rv-border space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-[11px] font-semibold uppercase tracking-wider text-rv-primary-burgundy">
                      Page Background Image
                    </label>
                    {(activeSectionMeta.background || (activeSectionMeta.overlayOpacity ?? 0) > 0) && (
                      <button
                        type="button"
                        onClick={() => updateSelectedSectionMeta({ background: '', overlayOpacity: 0 })}
                        className="text-[10px] font-medium text-red-600 hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    className="rv-input py-1.5 text-xs"
                    placeholder="Image URL, #hex, or linear-gradient(...)"
                    value={activeSectionMeta.background || ''}
                    onChange={(e) => updateSelectedSectionMeta({ background: e.target.value })}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    className="block w-full text-[11px] text-rv-muted-text"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const dataUrl = await optimizeImageToDataUrl(file, 1400);
                      updateSelectedSectionMeta({ background: `url('${dataUrl}')` });
                    }}
                  />
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSectionMeta({
                          background: "url('/assets/templates/udaipur-courtyard-bg.jpg')",
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-rv-border bg-rv-soft-white text-[10px] font-medium text-rv-primary-burgundy hover:border-burgundy-950 truncate"
                    >
                      Courtyard Art
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedSectionMeta({
                          background: "url('/assets/templates/udaipur-mandap-bg.jpg')",
                        })
                      }
                      className="px-2 py-1 rounded-lg border border-rv-border bg-rv-soft-white text-[10px] font-medium text-rv-primary-burgundy hover:border-burgundy-950 truncate"
                    >
                      Mandap Art
                    </button>
                  </div>
                  <label className="block space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-rv-muted-text">
                      <span>Background Overlay Dim</span>
                      <span>{Math.round((activeSectionMeta.overlayOpacity ?? 0) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="0.75"
                      step="0.05"
                      value={activeSectionMeta.overlayOpacity ?? 0}
                      onChange={(e) =>
                        updateSelectedSectionMeta({ overlayOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-burgundy-950"
                    />
                  </label>
                </div>

                {/* Two-Way Design Document Sync (Canvas <-> HTML/CSS, Desktop & Mobile overrides) */}
                <TwoWayCodePanel
                  section={activeSectionMeta}
                  designDoc={toDesignDocument(project, theme, content)}
                  viewport={previewMode}
                  onUpdateSection={updateSelectedSectionMeta}
                  onAddElement={(el) => {
                    commitChange((s) => ({
                      ...s,
                      content: {
                        ...s.content,
                        canvasElements: [...(s.content.canvasElements || []), el],
                        elementPositions: {
                          ...(s.content.elementPositions || {}),
                          [el.id]: { x: el.x, y: el.y },
                        },
                      },
                    }));
                    setSelectedElementId(el.id);
                    success('Element added', `Added "${el.label}" to ${activeSectionMeta.label}.`);
                  }}
                  onApplySyncedPatches={(stylePatches, positionPatches, textOverrides, vp) => {
                    commitChange((s) => {
                      const nextStyles = { ...(s.content.elementStyles || {}) };
                      const nextPos = { ...(s.content.elementPositions || {}) };

                      Object.entries(stylePatches).forEach(([elId, patch]) => {
                        const prev = nextStyles[elId] || {};
                        if (vp === 'mobile') {
                          nextStyles[elId] = { ...prev, mobile: { ...(prev.mobile || {}), ...patch } };
                        } else if (vp === 'tablet') {
                          nextStyles[elId] = { ...prev, tablet: { ...(prev.tablet || {}), ...patch } };
                        } else {
                          nextStyles[elId] = { ...prev, ...patch };
                        }
                      });

                      Object.entries(positionPatches).forEach(([elId, pos]) => {
                        if (vp === 'mobile') {
                          const prev = nextStyles[elId] || {};
                          nextStyles[elId] = { ...prev, mobilePosition: pos };
                        } else if (vp === 'tablet') {
                          const prev = nextStyles[elId] || {};
                          nextStyles[elId] = { ...prev, tabletPosition: pos };
                        } else {
                          nextPos[elId] = pos;
                        }
                      });

                      Object.entries(textOverrides).forEach(([elId, text]) => {
                        const prev = nextStyles[elId] || {};
                        nextStyles[elId] = { ...prev, textOverride: text };
                      });

                      return {
                        ...s,
                        content: {
                          ...s.content,
                          elementStyles: nextStyles,
                          elementPositions: nextPos,
                        },
                      };
                    });
                    const count =
                      Object.keys(stylePatches).length +
                      Object.keys(positionPatches).length +
                      Object.keys(textOverrides).length;
                    success(
                      'Synced to Design Document',
                      `Applied ${count} ${vp} override(s) from code to canvas.`
                    );
                  }}
                />
              </>
            )}
          </div>
        )}
      </aside>
    </div>

    <footer className="rv-bottom-strip studio-atelier-bottom flex-col" aria-label="Invitation pages and animation timeline">
      <div className="studio-bottom-strip-header">
        <div className="studio-bottom-strip-tabs">
          <button
            type="button"
            onClick={() => setBottomMode('pages')}
            aria-pressed={bottomMode === 'pages'}
            className={`studio-bottom-strip-tab ${bottomMode === 'pages' ? 'studio-bottom-strip-tab--active' : ''}`}
          >
            <Layout className="studio-bottom-strip-tab-icon w-4 h-4" aria-hidden="true" />
            Pages ({content.sections.filter((section) => section.enabled).length})
          </button>
          <button
            type="button"
            onClick={() => setBottomMode('timeline')}
            aria-pressed={bottomMode === 'timeline'}
            className={`studio-bottom-strip-tab ${bottomMode === 'timeline' ? 'studio-bottom-strip-tab--active' : ''}`}
          >
            <Play className="studio-bottom-strip-tab-icon w-4 h-4" aria-hidden="true" />
            Animation Timeline
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            const id = `custom-${Date.now()}`;
            commitChange((s) => ({
              ...s,
              content: {
                ...s.content,
                sections: [
                  ...s.content.sections,
                  {
                    id,
                    label: 'New Page',
                    enabled: true,
                    subtitle: 'Wedding Details',
                    body: 'Add your custom invitation message here.',
                  },
                ],
              },
            }));
            setSelectedSection(id);
          }}
          className="studio-bottom-strip-add"
        >
          <Plus className="studio-bottom-strip-add-icon w-4 h-4" aria-hidden="true" />
          Add Page
        </button>
      </div>

      {bottomMode === 'pages' ? (
        <div className="studio-bottom-strip-pages">
          {content.sections.filter((section) => section.enabled).map((section, index) => (
            <button
              key={section.id}
              type="button"
              onClick={() => setSelectedSection(section.id)}
              className={`studio-bottom-strip-page-btn ${selectedSection === section.id ? 'studio-bottom-strip-page-btn--active' : ''}`}
            >
              <span className="studio-bottom-strip-page-number">{index + 1}</span>
              <span className="studio-bottom-strip-page-label">{index + 1}. {section.label}</span>
              <span className="studio-bottom-strip-page-subtitle">{section.subtitle || 'Invitation page'}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="studio-bottom-strip-timeline">
          <div className="studio-bottom-strip-timeline-controls">
            <Play className="w-5 h-5 text-[var(--rv-primary-burgundy)]" aria-hidden="true" />
            <span className="font-label text-label-sm text-rv-deep-wine tabular-nums">00.0s / 06.0s</span>
          </div>
          <div className="studio-bottom-strip-timeline-track">
            <div className="studio-bottom-strip-timeline-playhead" />
          </div>
          <div className="flex justify-between text-label-sm text-rv-muted-text font-label tabular-nums">
            <span>0.0s</span><span>1.5s</span><span>3.0s</span><span>4.5s</span><span>6.0s</span>
          </div>
          <div className="h-4 rounded-sm bg-rv-warm-ivory border border-rv-antique-gold flex items-center px-xs">
            <span className="font-label text-label-sm text-rv-deep-wine truncate">
              {activeSectionMeta?.label || 'Invitation'} — Gentle Rise (0.6s)
            </span>
          </div>
        </div>
      )}
    </footer>

      {/* Export & Sharing Modal */ }
  {
    showExportModal && (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div className="bg-rv-soft-white rounded-2xl border border-antique-gold-200 max-w-md w-full p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-2xl font-semibold text-rv-primary-burgundy">Export &amp; Share</h3>
            <button onClick={() => setShowExportModal(false)} className="p-1 rounded-lg hover:bg-rv-warm-ivory">
              <X className="w-5 h-5" />
            </button>
          </div>

          {publishedLink && (
            <div className="p-3 rounded-lg bg-rv-warm-ivory border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>
                Published: <code>{publishedLink}</code>
              </span>
            </div>
          )}

          <p className="text-xs text-rv-muted-text">
            Downloading exports a self-contained guest website that works offline or on Netlify Drop, Vercel, or GitHub Pages.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <button onClick={handleExportHtml} className="rv-btn-primary py-2.5 text-xs">
              <FileCode className="w-4 h-4" />
              Download HTML
            </button>
            <button onClick={handleExportZip} className="rv-btn-secondary py-2.5 text-xs">
              <FileArchive className="w-4 h-4" />
              Download ZIP
            </button>
          </div>

          <div className="pt-3 border-t border-rv-border space-y-2">
            <label className="rv-label text-xs">Hosted URL (once published online)</label>
            <div className="flex gap-2">
              <input
                type="url"
                className="rv-input py-2 text-xs"
                placeholder="https://your-wedding.netlify.app"
                value={hostedUrl}
                onChange={(e) => setHostedUrl(e.target.value)}
              />
              <button
                onClick={() => {
                  if (!hostedUrl.trim()) return;
                  navigator.clipboard.writeText(hostedUrl.trim());
                  success('Copied', 'Hosted invitation link copied.');
                }}
                disabled={!hostedUrl.trim()}
                className="rv-btn-secondary px-3 py-2 text-xs disabled:opacity-40"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                className="w-4 h-4 rounded border-rv-border text-rv-primary-burgundy focus:ring-burgundy-950"
                checked={useRootUrl}
                onChange={(e) => setUseRootUrl(e.target.checked)}
              />
              <span className="text-rv-muted-text">Use root URL (https://your-site.com) instead of /invite/&lt;slug&gt;</span>
            </label>
            <button onClick={handleWhatsAppShare} className="rv-btn-secondary w-full py-2 text-xs">
              <Share2 className="w-4 h-4" />
              Share via WhatsApp
            </button>
          </div>
        </div>
      </div>
    )
  }

      <PreviewStudioModal
        open={showPreviewStudio}
        onClose={() => setShowPreviewStudio(false)}
        onOpenStandalone={handlePreviewTab}
        project={project}
        theme={theme}
        content={content}
        animFocus={animFocus}
        replayKey={veilReplayKey}
      />
      <CinematicReelModal
        open={showReelModal}
        onClose={() => setShowReelModal(false)}
        project={project}
        theme={theme}
        content={content}
        onApplyReelAnimations={(animations) => {
          commitChange((s) => ({
            ...s,
            content: {
              ...s.content,
              enableVeilIntro: animations.openingGate !== 'skip',
              enableFloatingPetals: animations.ambientParticles !== 'off',
              animations,
            },
          }));
          setVeilReplayKey((k) => k + 1);
          triggerAnimPreview('hero', 'heroEntrance');
          success('Reel animations applied!', 'Your invitation now has full cinematic Reel animations. Click Save or Export.');
        }}
      />

      <AnimationStudioModal
        open={showAnimationStudio}
        onClose={() => setShowAnimationStudio(false)}
        project={project}
        theme={theme}
        content={content}
        selectedSection={selectedSection}
        onApplyAnimations={handleAnimationStudioApply}
        onPreviewAnimation={handleAnimationStudioPreview}
        onReplayAnimation={handleAnimationStudioReplay}
        onResetAnimations={handleAnimationStudioReset}
        previewRootRef={previewRootRef}
      />
    </div >
  );
}
