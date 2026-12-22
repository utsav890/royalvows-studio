import React from 'react';
import {
  ArrowLeft,
  Save,
  Eye,
  Download,
  Globe,
  X,
  Loader2,
} from 'lucide-react';

/**
 * Stitch Design Layout Wrapper for RoyalVows Studio
 * 
 * Provides the premium desktop editor layout matching the Stitch design:
 * - Top toolbar (60px)
 * - Left panel (260px)
 * - Center canvas
 * - Right properties panel (280px)
 * - Bottom timeline/page strip (140px)
 * 
 * All existing functionality is preserved - this is a visual/layout wrapper.
 */

interface StitchStudioLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export function StitchStudioLayout({ children, className }: StitchStudioLayoutProps) {
  return (
    <div className={`rv-app-shell ${className || ''}`}>
      {children}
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
    <header className="rv-top-toolbar">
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
}

export function StitchCanvasViewport({ children }: StitchCanvasViewportProps) {
  return <div className="rv-canvas-viewport">{children}</div>;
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
      className={`rv-tab ${active ? 'active' : ''}`}
      title={label}
      aria-label={label}
    >
      {icon}
      <span className="text-xs">{label}</span>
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
      className={`${base} ${variantClass} ${className}`}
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
      className={`rv-btn-icon ${active ? 'active' : ''} ${className}`}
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
