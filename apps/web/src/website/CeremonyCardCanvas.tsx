import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Copy, ImagePlus, Plus, Trash2, Calendar, MapPin, Download } from 'lucide-react';
import type { Project, WebsiteThemeConfig, WebsiteEventItem } from '@/types';
import { EventIllustration, getEventStyle } from '@/website/EventIllustration';
import { buildGoogleCalendarUrl, downloadEventIcs, getCoupleNames } from '@/website/calendarLinks';

/**
 * On-canvas editing API for the Celebration Schedule section.
 * All mutations flow through the studio page's commitChange so the sidebar,
 * Properties panel, undo/redo history and save/export stay in sync.
 */
export interface CeremonyCanvasApi {
  onUpdateEvent: (id: string, patch: Partial<WebsiteEventItem>) => void;
  onMoveEvent: (id: string, dir: -1 | 1) => void;
  onDuplicateEvent: (id: string) => void;
  onDeleteEvent: (id: string) => void;
  /** Appends a default ceremony and returns the new event id. */
  onAddEvent: () => string;
  /** Uploads/replaces the card photo (page handles optimization + state). */
  onUpdateEventPhoto: (id: string, file: File) => void;
}

/* ------------------------------------------------------------------ */
/* Inline click-to-edit text                                          */
/* ------------------------------------------------------------------ */

interface InlineEditableTextProps {
  value: string;
  onCommit: (value: string) => void;
  ariaLabel: string;
  multiline?: boolean;
  placeholder?: string;
  /** Card is selected — a single click starts editing. */
  selected?: boolean;
  /** First click on unselected text selects the card instead of editing. */
  onSelectCard?: () => void;
  /** Start editing immediately (used right after adding a card). */
  autoEdit?: boolean;
  inputClassName?: string;
}

export function InlineEditableText({
  value,
  onCommit,
  ariaLabel,
  multiline = false,
  placeholder = 'Add text…',
  selected = false,
  onSelectCard,
  autoEdit = false,
  inputClassName = '',
}: InlineEditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancelledRef = useRef(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  const startEdit = () => {
    setDraft(value);
    setEditing(true);
    requestAnimationFrame(() => inputRef.current?.select());
  };

  const commit = () => {
    setEditing(false);
    if (draft !== value) onCommit(draft);
  };

  const cancel = () => {
    cancelledRef.current = true;
    setDraft(value);
    setEditing(false);
  };

  useEffect(() => {
    if (autoEdit && !editing) startEdit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoEdit]);

  if (editing) {
    const sharedProps = {
      ref: inputRef as React.RefObject<HTMLInputElement>,
      className: `rv-canvas-edit-input ${inputClassName}`.trim(),
      value: draft,
      'aria-label': ariaLabel,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
      onBlur: () => {
        if (!cancelledRef.current) commit();
        cancelledRef.current = false;
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          cancel();
        } else if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          e.stopPropagation();
          commit();
        } else if (e.key === 'Enter' && multiline && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          commit();
        }
      },
      onClick: (e: React.MouseEvent) => e.stopPropagation(),
      onDoubleClick: (e: React.MouseEvent) => e.stopPropagation(),
    };
    return multiline ? (
      <textarea {...sharedProps} ref={inputRef as React.RefObject<HTMLTextAreaElement>} rows={2} />
    ) : (
      <input {...sharedProps} type="text" />
    );
  }

  const isEmpty = !value;
  return (
    <span
      className={`rv-canvas-editable${isEmpty ? ' rv-canvas-placeholder' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${ariaLabel} (click to edit)`}
      title="Click to edit"
      onClick={(e) => {
        e.stopPropagation();
        if (selected) startEdit();
        else onSelectCard?.();
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        startEdit();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          startEdit();
        }
      }}
    >
      {isEmpty ? placeholder : value}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Floating card toolbar                                              */
/* ------------------------------------------------------------------ */

interface CeremonyCardToolbarProps {
  event: WebsiteEventItem;
  isFirst: boolean;
  isLast: boolean;
  visible: boolean;
  api: CeremonyCanvasApi;
}

function CeremonyCardToolbar({ event, isFirst, isLast, visible, api }: CeremonyCardToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div
      className={`rv-card-toolbar${visible ? ' rv-visible' : ''}`}
      role="toolbar"
      aria-label={`Actions for ${event.name || 'ceremony'}`}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="rv-card-toolbar-btn"
        disabled={isFirst}
        onClick={() => api.onMoveEvent(event.id, -1)}
        title="Move left"
        aria-label="Move ceremony left"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        className="rv-card-toolbar-btn"
        disabled={isLast}
        onClick={() => api.onMoveEvent(event.id, 1)}
        title="Move right"
        aria-label="Move ceremony right"
      >
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        className="rv-card-toolbar-btn"
        onClick={() => api.onDuplicateEvent(event.id)}
        title="Duplicate"
        aria-label="Duplicate ceremony"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        className="rv-card-toolbar-btn"
        onClick={() => fileRef.current?.click()}
        title="Swap photo"
        aria-label="Swap ceremony photo"
      >
        <ImagePlus className="w-3.5 h-3.5" />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="rv-hidden-file-input"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) api.onUpdateEventPhoto(event.id, file);
        }}
      />
      <button
        type="button"
        className="rv-card-toolbar-btn rv-danger"
        onClick={() => api.onDeleteEvent(event.id)}
        title="Delete"
        aria-label="Delete ceremony"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* In-place "+ Add Ceremony" card                                     */
/* ------------------------------------------------------------------ */

function AddCeremonyCard({ onAdd }: { onAdd: () => void }) {
  return (
    <button
      type="button"
      className="rv-add-ceremony-card"
      onClick={(e) => {
        e.stopPropagation();
        onAdd();
      }}
      aria-label="Add ceremony to the schedule"
    >
      <Plus className="w-6 h-6" aria-hidden="true" />
      <span>Add Ceremony</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Editable Celebration Schedule grid (studio canvas only)            */
/* ------------------------------------------------------------------ */

interface CeremonyScheduleGridProps {
  project: Project;
  theme: WebsiteThemeConfig;
  events: WebsiteEventItem[];
  isMobilePreview?: boolean;
  headingStyle: React.CSSProperties;
  api: CeremonyCanvasApi;
}

export function CeremonyScheduleGrid({
  project,
  theme,
  events,
  isMobilePreview = false,
  headingStyle,
  api,
}: CeremonyScheduleGridProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingAutoEditId, setPendingAutoEditId] = useState<string | null>(null);

  const isOdd = events.length % 2 === 1;

  // Scroll a freshly added card into view so the reveal observer picks it up
  // and the user immediately sees the selected, editable card.
  useEffect(() => {
    if (!pendingAutoEditId) return;
    const el = document.querySelector(`[data-event-wrap="${CSS.escape(pendingAutoEditId)}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [pendingAutoEditId, events.length]);

  const handleAdd = () => {
    const newId = api.onAddEvent();
    if (newId) {
      setSelectedId(newId);
      setPendingAutoEditId(newId);
    }
  };

  return (
    <div className={`rv-ceremony-grid${isMobilePreview ? ' rv-ceremony-grid--single' : ''}`}>
      {events.map((ev, idx) => {
        const evStyle = getEventStyle(ev.name);
        const centerLast = !isMobilePreview && isOdd && idx === events.length - 1;
        const isSelected = selectedId === ev.id;
        return (
          <div
            key={ev.id}
            data-event-wrap={ev.id}
            className={`rv-event-wrap${centerLast ? ' rv-event-wrap-centered' : ''}${isSelected ? ' rv-selected' : ''}`}
          >
            <CeremonyCardToolbar
              event={ev}
              isFirst={idx === 0}
              isLast={idx === events.length - 1}
              visible={isSelected}
              api={api}
            />
            <article
              className="rv-event-card rv-reveal relative overflow-hidden p-7 rounded-2xl border shadow-sm flex flex-col items-center text-center"
              style={{
                borderColor: '#C5A059',
                background: ev.background || '#FFFFFF',
                '--rv-delay': `${idx * 120}ms`,
              } as React.CSSProperties}
              onClick={() => setSelectedId(ev.id)}
            >
              {ev.imageUrl ? (
                <div className="w-[88px] h-[88px] rounded-xl overflow-hidden mb-3 shadow-sm mx-auto" style={{ border: '1px solid #C5A059' }}>
                  <img src={ev.imageUrl} alt={ev.name} className="w-full h-full object-cover" />
                </div>
              ) : (
                <EventIllustration name={ev.name} />
              )}
              <h3 className="text-2xl font-semibold mb-3" style={{ ...headingStyle, color: theme.primaryColor }}>
                <InlineEditableText
                  value={ev.name}
                  ariaLabel="Ceremony title"
                  selected={isSelected}
                  onSelectCard={() => setSelectedId(ev.id)}
                  autoEdit={pendingAutoEditId === ev.id}
                  onCommit={(name) => api.onUpdateEvent(ev.id, { name })}
                />
              </h3>
              <span
                className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-medium mb-3 border"
                style={{ backgroundColor: '#FBF7F0', borderColor: '#C5A059', color: evStyle.accent }}
              >
                <Calendar className="w-3.5 h-3.5" />
                <InlineEditableText
                  value={ev.date}
                  ariaLabel="Ceremony date"
                  selected={isSelected}
                  onSelectCard={() => setSelectedId(ev.id)}
                  onCommit={(date) => api.onUpdateEvent(ev.id, { date })}
                  inputClassName="rv-edit-input-inline"
                />
                <span aria-hidden="true">·</span>
                <InlineEditableText
                  value={ev.time}
                  ariaLabel="Ceremony time"
                  selected={isSelected}
                  onSelectCard={() => setSelectedId(ev.id)}
                  onCommit={(time) => api.onUpdateEvent(ev.id, { time })}
                  inputClassName="rv-edit-input-inline"
                />
              </span>
              <p className="text-sm font-medium text-dark-brown-800 flex items-center justify-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#C5A059' }} />
                <InlineEditableText
                  value={ev.venue}
                  ariaLabel="Ceremony venue"
                  selected={isSelected}
                  onSelectCard={() => setSelectedId(ev.id)}
                  onCommit={(venue) => api.onUpdateEvent(ev.id, { venue })}
                />
              </p>
              <p className="text-xs italic text-dark-brown-600 mt-3 max-w-xs leading-relaxed">
                <InlineEditableText
                  value={ev.description || ''}
                  ariaLabel="Ceremony description"
                  multiline
                  placeholder="Add a description…"
                  selected={isSelected}
                  onSelectCard={() => setSelectedId(ev.id)}
                  onCommit={(description) => api.onUpdateEvent(ev.id, { description })}
                />
              </p>
              <div className="mt-4 pt-3 border-t flex flex-wrap items-center gap-2 justify-center" style={{ borderColor: '#C5A05966' }}>
                <a
                  href={buildGoogleCalendarUrl(ev, getCoupleNames(project.groom_name || 'Groom', project.bride_name || 'Bride'))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                  style={{ backgroundColor: theme.primaryColor, color: '#FAF5EC', border: `1px solid ${theme.secondaryColor}` }}
                  aria-label={`Add "${ev.name}" to Google Calendar`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Google Calendar
                </a>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadEventIcs(ev, getCoupleNames(project.groom_name || 'Groom', project.bride_name || 'Bride'));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors"
                  style={{ backgroundColor: theme.secondaryColor, color: theme.primaryColor, border: `1px solid ${theme.secondaryColor}` }}
                  aria-label={`Download "${ev.name}" as .ics file`}
                >
                  <Download className="w-3.5 h-3.5" />
                  Add .ics
                </button>
              </div>
            </article>
          </div>
        );
      })}
      <AddCeremonyCard onAdd={handleAdd} />
    </div>
  );
}