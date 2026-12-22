import { Eye, EyeOff, Lock, Unlock, ArrowUp, ArrowDown, Trash2, Layers, Copy, Edit3 } from 'lucide-react';
import type { CanvasOverlayElement, ElementStyleConfig, WebsiteSectionId } from '@/types';

interface StudioLayersDrawerProps {
  selectedSection: WebsiteSectionId | null;
  selectedElementId: string | null;
  multiSelectedIds: string[];
  elementIdsOnCanvas: string[];
  canvasElements: CanvasOverlayElement[];
  elementStyles: Record<string, ElementStyleConfig>;
  onSelectElement: (id: string, additive?: boolean) => void;
  onUpdateElementStyle: (id: string, patch: Partial<ElementStyleConfig>) => void;
  onDuplicateCanvasElement: (el: CanvasOverlayElement) => void;
  onRenameCanvasElement?: (id: string, label: string) => void;
  onDeleteCanvasElement: (id: string) => void;
  onGroupSelected: () => void;
  onUngroupSelected: () => void;
}

export function StudioLayersDrawer({
  selectedSection,
  selectedElementId,
  multiSelectedIds,
  elementIdsOnCanvas,
  canvasElements,
  elementStyles,
  onSelectElement,
  onUpdateElementStyle,
  onDuplicateCanvasElement,
  onRenameCanvasElement,
  onDeleteCanvasElement,
  onGroupSelected,
  onUngroupSelected,
}: StudioLayersDrawerProps) {
  const customMap = new Map(canvasElements.map((c) => [c.id, c]));
  const sortedIds = [...elementIdsOnCanvas].sort(
    (a, b) => (elementStyles[b]?.zIndex ?? 0) - (elementStyles[a]?.zIndex ?? 0)
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-champagne-700">
          {selectedSection ? `Layers on "${selectedSection}"` : 'All Canvas Layers'} ({sortedIds.length})
        </p>
        {multiSelectedIds.length > 1 && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onGroupSelected}
              className="px-2 py-0.5 rounded bg-burgundy-950 text-white text-[10px] font-semibold"
            >
              Group ({multiSelectedIds.length})
            </button>
            <button
              type="button"
              onClick={onUngroupSelected}
              className="px-2 py-0.5 rounded bg-champagne-200 text-burgundy-950 text-[10px] font-semibold"
            >
              Ungroup
            </button>
          </div>
        )}
      </div>

      <p className="text-[11px] text-champagne-600">
        Shift+Click elements to multi-select, reorder z-index, lock, or toggle visibility.
      </p>

      {sortedIds.length === 0 ? (
        <div className="p-6 text-center rounded-xl border border-dashed border-champagne-300 text-xs text-champagne-600">
          <Layers className="w-6 h-6 mx-auto mb-1.5 opacity-60" />
          No draggable elements detected on this view yet.
        </div>
      ) : (
        <div className="space-y-1.5">
          {sortedIds.map((id) => {
            const st = elementStyles[id] || {};
            const custom = customMap.get(id);
            const isSelected = selectedElementId === id || multiSelectedIds.includes(id);
            const z = st.zIndex ?? 0;

            return (
              <div
                key={id}
                onClick={(e) => onSelectElement(id, e.shiftKey)}
                className={`flex items-center justify-between gap-1.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-rv-antique-gold bg-rv-primary-tint/60'
                    : 'border-champagne-200 bg-white hover:border-antique-gold-400'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-burgundy-950 truncate">
                    {custom ? custom.label : id}
                  </p>
                  <p className="text-[10px] text-champagne-600 truncate">
                    {custom ? `Custom ${custom.kind}` : 'Template element'} · z:{z}
                    {st.groupId ? ` · Group` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    title="Bring forward"
                    onClick={() => onUpdateElementStyle(id, { zIndex: z + 1 })}
                    className="p-1 rounded hover:bg-champagne-100 text-dark-brown-700"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Send backward"
                    onClick={() => onUpdateElementStyle(id, { zIndex: z - 1 })}
                    className="p-1 rounded hover:bg-champagne-100 text-dark-brown-700"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title={st.locked ? 'Unlock' : 'Lock'}
                    onClick={() => onUpdateElementStyle(id, { locked: !st.locked })}
                    className={`p-1 rounded hover:bg-champagne-100 ${st.locked ? 'text-amber-700' : 'text-dark-brown-600'}`}
                  >
                    {st.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    title={st.hidden ? 'Show' : 'Hide'}
                    onClick={() => onUpdateElementStyle(id, { hidden: !st.hidden })}
                    className={`p-1 rounded hover:bg-champagne-100 ${st.hidden ? 'text-rose-600' : 'text-dark-brown-600'}`}
                  >
                    {st.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                  {custom && (
                    <>
                      {onRenameCanvasElement && (
                        <button
                          type="button"
                          title="Rename element"
                          onClick={() => {
                            const next = window.prompt('Rename layer:', custom.label);
                            if (next && next.trim()) onRenameCanvasElement(custom.id, next.trim());
                          }}
                          className="p-1 rounded hover:bg-champagne-100 text-dark-brown-700"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        title="Duplicate element"
                        onClick={() => onDuplicateCanvasElement(custom)}
                        className="p-1 rounded hover:bg-champagne-100 text-dark-brown-700"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete element"
                        onClick={() => onDeleteCanvasElement(custom.id)}
                        className="p-1 rounded hover:bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
