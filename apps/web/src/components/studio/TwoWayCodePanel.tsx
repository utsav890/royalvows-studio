import { useMemo } from 'react';
import { Code2, RefreshCw, ArrowDownToLine, AlertTriangle, CheckCircle2, Smartphone, Monitor } from 'lucide-react';
import type { ElementStyleConfig, WebsiteSectionMeta } from '@/types';
import type { DesignDocumentV1 } from '@/website/designDocument';
import {
  generateSectionCssFromDocument,
  generateSectionHtmlFromDocument,
} from '@/website/designDocument';
import { parseAndValidateCss, parseAndValidateHtml } from '@/website/codeSync';

interface TwoWayCodePanelProps {
  section: WebsiteSectionMeta;
  designDoc: DesignDocumentV1;
  viewport: 'desktop' | 'mobile';
  onUpdateSection: (patch: Partial<WebsiteSectionMeta>) => void;
  onApplySyncedPatches: (
    stylePatches: Record<string, Partial<ElementStyleConfig>>,
    positionPatches: Record<string, { x: number; y: number }>,
    textOverrides: Record<string, string>,
    viewport: 'desktop' | 'mobile'
  ) => void;
}

export function TwoWayCodePanel({
  section,
  designDoc,
  viewport,
  onUpdateSection,
  onApplySyncedPatches,
}: TwoWayCodePanelProps) {
  const cssVal = section.customCss || '';
  const htmlVal = section.customHtml || '';

  const cssCheck = useMemo(() => parseAndValidateCss(cssVal), [cssVal]);
  const htmlCheck = useMemo(() => parseAndValidateHtml(htmlVal), [htmlVal]);

  const handleGenerateFromCanvas = () => {
    const genCss = generateSectionCssFromDocument(section.id, designDoc, viewport);
    const genHtml = generateSectionHtmlFromDocument(section);
    onUpdateSection({
      customCss: genCss || cssVal,
      customHtml: genHtml,
    });
  };

  const handleSyncToCanvas = () => {
    if (!cssCheck.valid) return;
    onApplySyncedPatches(
      cssCheck.stylePatches,
      cssCheck.positionPatches,
      htmlCheck.textOverrides,
      viewport
    );
  };

  const syncableCount =
    Object.keys(cssCheck.stylePatches).length +
    Object.keys(cssCheck.positionPatches).length +
    Object.keys(htmlCheck.textOverrides).length;

  return (
    <div className="space-y-3 pt-2 border-t border-champagne-200">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy-950">
          <Code2 className="w-3.5 h-3.5 text-antique-gold-950" />
          Two-Way Code Mode
        </span>
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
            viewport === 'mobile'
              ? 'bg-amber-100 text-amber-800 border border-amber-200'
              : 'bg-blue-50 text-blue-800 border border-blue-200'
          }`}
        >
          {viewport === 'mobile' ? <Smartphone className="w-3 h-3" /> : <Monitor className="w-3 h-3" />}
          {viewport === 'mobile' ? 'Mobile' : 'Desktop'}
        </span>
      </div>

      {/* Two-way sync action bar */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={handleGenerateFromCanvas}
          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold border border-champagne-300 bg-white text-dark-brown-800 hover:bg-champagne-50 transition-colors"
          title="Regenerate HTML & CSS from current Design Document"
        >
          <ArrowDownToLine className="w-3 h-3" />
          Canvas → Code
        </button>
        <button
          type="button"
          onClick={handleSyncToCanvas}
          disabled={!cssCheck.valid || syncableCount === 0}
          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-burgundy-950 text-ivory-50 hover:bg-burgundy-900 disabled:opacity-40 transition-colors"
          title="Parse HTML & CSS and update the Design Document"
        >
          <RefreshCw className="w-3 h-3" />
          Code → Canvas{syncableCount > 0 ? ` (${syncableCount})` : ''}
        </button>
      </div>

      {/* CSS Editor */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-semibold text-dark-brown-700">
            Section CSS ({viewport})
          </label>
          {cssVal.trim() && cssCheck.valid && (
            <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-700">
              <CheckCircle2 className="w-3 h-3" />
              Valid
            </span>
          )}
        </div>
        <textarea
          rows={7}
          spellCheck={false}
          value={cssVal}
          onChange={(e) => onUpdateSection({ customCss: e.target.value })}
          placeholder={'[data-rv-drag="hero-couple-names"] {\n  font-size: 48px;\n  color: #FAF5EC;\n}'}
          className={`w-full p-2.5 rounded-lg border bg-[#0f172a] text-[#fde68a] font-mono text-[11px] leading-relaxed focus:outline-none focus:ring-1 ${
            !cssCheck.valid ? 'border-amber-500 focus:ring-amber-500' : 'border-champagne-300 focus:ring-antique-gold-950'
          }`}
        />
        {cssCheck.issues.length > 0 && (
          <div className="space-y-1">
            {cssCheck.issues.slice(0, 4).map((issue, idx) => (
              <p
                key={idx}
                className={`flex items-start gap-1.5 text-[10px] rounded px-2 py-1 border leading-snug ${
                  issue.severity === 'error'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                <span>
                  <strong>Line {issue.line}:</strong> {issue.message}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* HTML Editor */}
      <div className="space-y-1">
        <label className="block text-[10px] font-semibold text-dark-brown-700">
          Section HTML (preserves data-rv-drag IDs)
        </label>
        <textarea
          rows={6}
          spellCheck={false}
          value={htmlVal}
          onChange={(e) => onUpdateSection({ customHtml: e.target.value })}
          placeholder={'<div class="rv-note">\n  <p data-rv-drag="hero-note">Edit me</p>\n</div>'}
          className="w-full p-2.5 rounded-lg border border-champagne-300 bg-[#0f172a] text-[#e2e8f0] font-mono text-[11px] leading-relaxed focus:outline-none focus:ring-1 focus:ring-antique-gold-950"
        />
        {htmlCheck.issues.length > 0 && (
          <div className="space-y-1">
            {htmlCheck.issues.slice(0, 3).map((issue, idx) => (
              <p
                key={idx}
                className="flex items-start gap-1.5 text-[10px] rounded px-2 py-1 border bg-amber-50 border-amber-200 text-amber-800 leading-snug"
              >
                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                <span>
                  <strong>Line {issue.line}:</strong> {issue.message}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      <p className="text-[10px] text-champagne-600 leading-snug">
        Unsupported CSS selectors remain safely active as scoped CSS fallback so no code is silently discarded.
      </p>
    </div>
  );
}
