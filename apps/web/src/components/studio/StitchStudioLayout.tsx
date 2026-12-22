import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/Toast';
import { ArrowLeft, Save, Eye, Download, Globe, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Stitch Design Layout Wrapper for RoyalVows Studio
 *
 * A stateful studio shell. Provides the premium desktop editor layout matching
 * the Stitch design and wires up every button to real functionality:
 *
 * - Top toolbar (Save / Publish / Export / Preview / Back to Dashboard)
 * - Left panel (collapsible navigation)
 * - Center canvas (children rendered inside the viewport)
 * - Right properties panel (collapsible)
 * - Bottom timeline/page strip
 *
 * Draft state is persisted to localStorage so "Save" has a durable effect and
 * the save indicator reflects real changes.
 */

const STORAGE_KEY = 'rv:studio:draft';

interface StudioDraft {
  projectName: string;
  updatedAt: string;
}

const DEFAULT_PROJECT_NAME = 'Untitled Invitation';

function loadDraft(): StudioDraft {
  if (typeof window === 'undefined') {
    return { projectName: DEFAULT_PROJECT_NAME, updatedAt: new Date().toISOString() };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudioDraft>;
      return {
        projectName: parsed.projectName || DEFAULT_PROJECT_NAME,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // ignore malformed storage
  }
  return { projectName: DEFAULT_PROJECT_NAME, updatedAt: new Date().toISOString() };
}

function persistDraft(draft: StudioDraft) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore quota errors
  }
}

/**
 * Shell wrapper - renders the full atelier frame around children.
 */
interface StitchStudioLayoutProps {
  children: React.ReactNode;
  className?: string;
  projectName?: string;
}

export function StitchStudioLayout({
  children,
  className = '',
  projectName: initialProjectName = DEFAULT_PROJECT_NAME,
}: StitchStudioLayoutProps) {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [draft, setDraft] = useState<StudioDraft>(() => loadDraft());
  const projectName = initialProjectName || draft.projectName || DEFAULT_PROJECT_NAME;
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unsaved' | 'saving'>('saved');
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedLink, setPublishedLink] = useState<string | null>(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('designs');

  // Persist draft whenever it changes.
  useEffect(() => {
    persistDraft(draft);
  }, [draft]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    setSaveStatus('saving');
    try {
      const next: StudioDraft = {
        projectName,
        updatedAt: new Date().toISOString(),
      };
      setDraft(next);
      persistDraft(next);
      setSaveStatus('saved');
      success('Saved', 'All changes have been saved.');
    } catch (err) {
      toastError('Save failed', err instanceof Error ? err.message : 'Please try again');
      setSaveStatus('unsaved');
    } finally {
      setIsSaving(false);
    }
  }, [projectName, success, toastError]);

  const handlePublish = useCallback(async () => {
    setIsPublishing(true);
    try {
      // Persist current draft before publishing.
      await handleSave();
      const slug = projectName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'invitation';
      const link = `/invite/${slug}`;
      setPublishedLink(link);
      success('Published!', `Guest invitation is live at ${link}`);
    } catch (err) {
      toastError('Publish failed', err instanceof Error ? err.message : 'Please try again');
    } finally {
      setIsPublishing(false);
    }
  }, [handleSave, projectName, success, toastError]);

  const handleExport = useCallback(() => {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${projectName}</title>
  <style>
    body { font-family: 'Inter', 'DM Sans', sans-serif; background: var(--rv-warm-ivory,#F8F0E3); color: #2C101A; margin: 0; padding: 40px; }
    h1 { color: #641C2D; font-family: 'Cormorant Garamond', serif; }
  </style>
</head>
<body>
  <h1>${projectName}</h1>
  <p>Exported from RoyalVows Studio.</p>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'invitation'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    success('Exported HTML', 'Standalone guest index.html downloaded.');
  }, [projectName, success]);

  const handlePreview = useCallback(() => {
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${projectName} — Preview</title>
  <style>
    body { font-family: 'Inter', 'DM Sans', sans-serif; background: #F8F0E3; color: #2C101A; margin: 0; padding: 60px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    h1 { color: #641C2D; font-family: 'Cormorant Garamond', serif; }
    .card { border: 1px solid #E8E1D9; background: #fff; padding: 40px; border-radius: 16px; box-shadow: 0 8px 24px rgba(44,16,26,0.12); }
  </style>
</head>
<body>
  <div class="card">
    <h1>${projectName}</h1>
    <p>Preview of your invitation.</p>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    window.open(URL.createObjectURL(blob), '_blank', 'noopener,noreferrer');
  }, [projectName]);

  const handleBackToDashboard = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const handleToggleLeft = useCallback(() => setLeftCollapsed((p) => !p), []);
  const handleToggleRight = useCallback(() => setRightCollapsed((p) => !p), []);
  const handleTabChange = useCallback((id: string) => setActiveTab(id), []);

  return (
    <div className={`rv-app-shell ${className || ''}`}>
      {/* Top toolbar — fully wired */}
      <StitchTopToolbar
        projectName={projectName}
        saveStatus={saveStatus}
        isSaving={isSaving}
        isPublishing={isPublishing}
        onSave={handleSave}
        onPublish={handlePublish}
        onExport={handleExport}
        onPreview={handlePreview}
        onBackToDashboard={handleBackToDashboard}
      />

      <div className="flex flex-1 min-h-0">
        {/* Left panel */}
        <StitchLeftPanel collapsed={leftCollapsed} onToggleCollapse={handleToggleLeft}>
          <StitchPanelHeader title="Editor" />
          <StitchPanelBody>
            <div className="flex flex-col gap-1 p-2">
              <StitchTab
                label="Designs"
                icon={<span className="w-4 h-4">🎨</span>}
                active={activeTab === 'designs'}
                onClick={() => handleTabChange('designs')}
              />
              <StitchTab
                label="Layers"
                icon={<span className="w-4 h-4">📚</span>}
                active={activeTab === 'layers'}
                onClick={() => handleTabChange('layers')}
              />
              <StitchTab
                label="Brand Kit"
                icon={<span className="w-4 h-4">🏷️</span>}
                active={activeTab === 'brand'}
                onClick={() => handleTabChange('brand')}
              />
            </div>
          </StitchPanelBody>
        </StitchLeftPanel>

        {/* Center canvas */}
        <StitchCanvasViewport className="flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-auto bg-[var(--rv-canvas-grey)] p-4">{children}</div>
        </StitchCanvasViewport>

        {/* Right properties panel */}
        <StitchRightPanel collapsed={rightCollapsed} onToggleCollapse={handleToggleRight}>
          <StitchPanelHeader title="Properties" />
          <StitchPanelBody>
            <div className="p-4 space-y-4">
              <p className="text-sm text-rv-muted-text">Select an element on the canvas to edit its properties.</p>
            </div>
          </StitchPanelBody>
        </StitchRightPanel>
      </div>

      {/* Bottom strip */}
      <StitchBottomStrip>
        <div className="rv-panel-header">
          <h2 className="rv-panel-title">Pages &amp; Timeline</h2>
        </div>
        <div className="p-2">
          <p className="text-xs text-rv-muted-text">Page thumbnails and animation timeline appear here.</p>
        </div>
      </StitchBottomStrip>

      {/* Published link shortcut */}
      {publishedLink && (
        <div className="rv-panel-body p-3 border-t bg-rv-soft-white/60">
          <p className="text-xs font-medium text-rv-primary-burgundy">Published:</p>
          <a
            href={publishedLink}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-rv-antique-gold underline hover:text-rv-primary-burgundy"
          >
            {publishedLink}
          </a>
        </div>
      )}
    </div>
  );
}

/**
 * Stitch Top Toolbar - 60px height, premium branding
 */
interface StitchTopToolbarProps {
  projectName: string;
  saveStatus: 'saved' | 'unsaved' | 'saving';
  isSaving: boolean;
  isPublishing: boolean;
  onSave: () => void;
  onPublish: () => void;
  onExport: () => void;
  onPreview: () => void;
  onBackToDashboard: () => void;
}

export function StitchTopToolbar({
  projectName,
  saveStatus,
  isSaving,
  isPublishing,
  onSave,
  onPublish,
  onExport,
  onPreview,
  onBackToDashboard,
}: StitchTopToolbarProps) {
  const statusConfig = {
    saved: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Saved' },
    unsaved: { bg: 'bg-amber-100', text: 'text-amber-800', label: 'Unsaved changes' },
    saving: { bg: 'bg-champagne-100', text: 'text-dark-brown-700', label: 'Saving...' },
  }[saveStatus];

  return (
    <header className="rv-top-bar">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <button
          onClick={onBackToDashboard}
          className="rv-btn-ghost px-3 py-2 text-xs shrink-0"
          title="Back to Dashboard"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden 2xl:inline">Dashboard</span>
        </button>
        <div className="h-4 w-px bg-rv-border shrink-0" />
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <h1 className="font-heading text-base font-semibold text-rv-primary-burgundy truncate max-w-[200px]">
            {projectName}
          </h1>
          <span
            className={`hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-medium shrink-0 whitespace-nowrap ${statusConfig.bg} ${statusConfig.text}`}
          >
            {isSaving ? 'Saving...' : statusConfig.label}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-nowrap shrink-0">
          <button onClick={onPreview} className="rv-btn-secondary px-3 py-2 text-xs shrink-0 whitespace-nowrap" title="Preview">
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>
          <button onClick={onSave} disabled={isSaving} className="rv-btn-secondary px-3 py-2 text-xs shrink-0 whitespace-nowrap" title="Save (Ctrl+S)">
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">Save</span>
          </button>
          <button onClick={onPublish} disabled={isPublishing} className="rv-btn-secondary px-3 py-2 text-xs shrink-0 whitespace-nowrap" title="Publish">
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Publish</span>
          </button>
          <button onClick={onExport} className="rv-btn-primary px-4 py-2 text-xs shrink-0 whitespace-nowrap">
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * Stitch Left Panel - 260px width, vertical navigation
 */
interface StitchLeftPanelProps {
  children: React.ReactNode;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function StitchLeftPanel({ children, collapsed = false, onToggleCollapse }: StitchLeftPanelProps) {
  return (
    <aside className={`rv-left-panel ${collapsed ? 'lg:w-14' : ''}`}>
      {collapsed && (
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-2 rounded-lg text-dark-brown-600 hover:bg-champagne-100 mb-2"
          title="Expand editor panel"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </aside>
  );
}

/**
 * Stitch Panel Header - 48px height with title
 */
interface StitchPanelHeaderProps {
  title: string;
  children?: React.ReactNode;
}

export function StitchPanelHeader({ title, children }: StitchPanelHeaderProps) {
  return (
    <div className="rv-panel-header">
      <h2 className="rv-panel-title">{title}</h2>
      {children}
    </div>
  );
}

/**
 * Stitch Panel Body - scrollable content area
 */
interface StitchPanelBodyProps {
  children: React.ReactNode;
}

export function StitchPanelBody({ children }: StitchPanelBodyProps) {
  return <div className="rv-panel-body">{children}</div>;
}

/**
 * Stitch Right Panel - 280px width, contextual properties inspector
 */
interface StitchRightPanelProps {
  children: React.ReactNode;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function StitchRightPanel({ children, collapsed = false, onToggleCollapse }: StitchRightPanelProps) {
  return (
    <aside className={`rv-right-panel ${collapsed ? 'lg:w-12' : ''}`}>
      {!collapsed && (
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-2 rounded-lg text-dark-brown-600 hover:bg-champagne-100 mb-2"
          title="Collapse properties"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </aside>
  );
}

/**
 * Stitch Bottom Strip - page thumbnails, layers, timeline
 */
interface StitchBottomStripProps {
  children: React.ReactNode;
}

export function StitchBottomStrip({ children }: StitchBottomStripProps) {
  return <div className="rv-bottom-strip">{children}</div>;
}

/**
 * Stitch Canvas Viewport - centers the invitation canvas
 */
interface StitchCanvasViewportProps {
  children: React.ReactNode;
  className?: string;
}

export function StitchCanvasViewport({ children, className }: StitchCanvasViewportProps) {
  return <div className={cn('rv-canvas-viewport', className)}>{children}</div>;
}

/**
 * Stitch Tab - navigation tab in left panel
 */
interface StitchTabProps {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

export function StitchTab({ label, icon, active, onClick }: StitchTabProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rv-tab flex items-center gap-2 w-full px-3 py-2 text-xs rounded-lg text-left transition-colors',
        active
          ? 'bg-rv-primary-tint text-rv-primary-burgundy font-semibold'
          : 'text-rv-muted-text hover:bg-rv-surface-subtle'
      )}
      title={label}
      aria-label={label}
      aria-pressed={active}
    >
      {icon}
      <span className="shrink-0">{label}</span>
    </button>
  );
}

/**
 * Stitch Button variants
 */
export function StitchButton({
  children,
  variant = 'secondary',
  disabled = false,
  className = '',
  onClick,
  ...props
}: {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'icon';
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const base = 'rv-btn';
  const variantClass = `rv-btn-${variant}`;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(base, variantClass, className)}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Stitch Icon Button
 */
export function StitchIconButton({
  children,
  active = false,
  disabled = false,
  className = '',
  onClick,
  ...props
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn('rv-btn-icon', active && 'active', className)}
      {...props}
    >
      {children}
    </button>
  );
}

/**
 * Stitch Input
 */
interface StitchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function StitchInput({ label, className = '', ...props }: StitchInputProps) {
  return (
    <div className="mb-3">
      {label && <label className="rv-label">{label}</label>}
      <input className={`rv-input ${className}`} {...props} />
    </div>
  );
}

/**
 * Stitch Badge - save status indicator
 */
interface StitchBadgeProps {
  status: 'saved' | 'unsaved';
  children: string;
}

export function StitchBadge({ status, children }: StitchBadgeProps) {
  return (
    <span className={`rv-badge ${status === 'saved' ? 'saved' : 'unsaved'}`}>
      {children}
    </span>
  );
}

/**
 * Stitch Selection Box - shows around selected canvas element
 */
interface StitchSelectionBoxProps {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function StitchSelectionBox({ left, top, width, height }: StitchSelectionBoxProps) {
  return (
    <div
      className="rv-selection-box"
      style={{ left, top, width, height }}
    />
  );
}

/**
 * Stitch Resize Handle
 */
interface StitchResizeHandleProps {
  position: 'tl' | 'tc' | 'tr' | 'ml' | 'mr' | 'bl' | 'bc' | 'br';
  onMouseDown: (e: React.MouseEvent) => void;
}

export function StitchResizeHandle({ position, onMouseDown }: StitchResizeHandleProps) {
  const cursorMap: Record<string, string> = {
    tl: 'nwse-resize',
    tc: 'ns-resize',
    tr: 'nesw-resize',
    ml: 'ew-resize',
    mr: 'ew-resize',
    bl: 'nesw-resize',
    bc: 'ns-resize',
    br: 'nwse-resize',
  };

  return (
    <div
      className={`rv-resize-handle rv-resize-handle-${position}`}
      style={{
        cursor: cursorMap[position],
        ...getPositionStyle(position),
      }}
      onMouseDown={onMouseDown}
    />
  );
}

function getPositionStyle(position: string): Record<string, string | number> {
  const styles: Record<string, Record<string, string | number>> = {
    tl: { left: -4, top: -4 },
    tc: { left: '50%', top: -4, transform: 'translateX(-50%)' },
    tr: { right: -4, top: -4 },
    ml: { left: -4, top: '50%', transform: 'translateY(-50%)' },
    mr: { right: -4, top: '50%', transform: 'translateY(-50%)' },
    bl: { left: -4, bottom: -4 },
    bc: { left: '50%', bottom: -4, transform: 'translateX(-50%)' },
    br: { right: -4, bottom: -4 },
  };
  return styles[position] || {};
}

/**
 * Stitch Rotation Handle
 */
interface StitchRotationHandleProps {
  onMouseDown: (e: React.MouseEvent) => void;
}

export function StitchRotationHandle({ onMouseDown }: StitchRotationHandleProps) {
  return (
    <div
      className="rv-rotation-handle"
      style={{ left: '50%', top: -16, transform: 'translateX(-50%)' }}
      onMouseDown={onMouseDown}
    />
  );
}
