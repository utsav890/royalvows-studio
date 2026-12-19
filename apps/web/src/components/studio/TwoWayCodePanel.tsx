import { useMemo, useState } from 'react';
import {
  Code2,
  RefreshCw,
  ArrowDownToLine,
  AlertTriangle,
  CheckCircle2,
  Smartphone,
  Monitor,
  Tablet,
  Plus,
  Maximize2,
  X,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import type { CanvasOverlayElement, ElementStyleConfig, WebsiteSectionMeta } from '@/types';
import type { DesignDocumentV1, DesignViewport } from '@/website/designDocument';
import {
  generateSectionCssFromDocument,
  generateSectionHtmlFromDocument,
} from '@/website/designDocument';
import { parseAndValidateCss, parseAndValidateHtml } from '@/website/codeSync';

const CODE_SNIPPETS: { label: string; category: string; css?: string; html?: string }[] = [
  {
    label: 'Royal Gold Border',
    category: 'Frame',
    css: 'border: 3px double #C8A45D;\nbox-shadow: inset 0 0 0 4px rgba(200, 164, 93, 0.18);',
  },
  {
    label: 'Floral Frame',
    category: 'Frame',
    css: 'border: 2px solid #D9BFA0;\nborder-radius: 24px;\nbox-shadow: 0 12px 32px rgba(82, 13, 32, 0.14);',
  },
  {
    label: 'Palace Arch',
    category: 'Frame',
    css: 'img { border-radius: 999px 999px 14px 14px; border: 3px solid #C8A45D; }',
  },
  {
    label: 'Glass Card',
    category: 'Surface',
    css: 'background: rgba(255, 253, 249, 0.78);\nbackdrop-filter: blur(8px);\nborder-radius: 14px;',
  },
  {
    label: 'Glowing Title',
    category: 'Text',
    css: 'h1, h2 { text-shadow: 0 2px 14px rgba(212, 163, 89, 0.55); }',
  },
  {
    label: 'Gradient Text',
    category: 'Text',
    css: 'h1, h2 {\n  background: linear-gradient(135deg, #F3D882, #C8A45D, #8A692C);\n  -webkit-background-clip: text;\n  color: transparent;\n}',
  },
  {
    label: 'Animated Heading',
    category: 'Motion',
    css: '@keyframes rvGlowRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: translateY(0); } }\nh1, h2 { animation: rvGlowRise 0.9s ease both; }',
  },
  {
    label: 'Image Reveal',
    category: 'Motion',
    css: 'img { transition: transform 0.8s ease, filter 0.8s ease; }\nimg:hover { transform: scale(1.04); }',
  },
  {
    label: 'Parallax Backdrop',
    category: 'Motion',
    css: 'background-attachment: fixed;\nbackground-size: cover;\nbackground-position: center;',
  },
  {
    label: 'Decorative Divider',
    category: 'Element',
    html: '<div style="display:flex;align-items:center;justify-content:center;gap:12px;margin:16px auto;max-width:260px;">\n  <span style="height:1px;flex:1;background:#C8A45D;"></span>\n  <span style="color:#C8A45D;font-size:14px;">✦</span>\n  <span style="height:1px;flex:1;background:#C8A45D;"></span>\n</div>',
  },
  {
    label: 'Royal Button',
    category: 'Element',
    html: '<div style="text-align:center;margin-top:16px;">\n  <a href="#venue" style="display:inline-block;padding:10px 26px;border-radius:999px;background:#520D20;color:#F8EBD5;border:1.5px solid #C8A45D;text-decoration:none;font-size:13px;font-weight:600;">Explore Details</a>\n</div>',
  },
  {
    label: 'Marigold Accent',
    category: 'Element',
    html: '<p style="text-align:center;letter-spacing:0.3em;color:#D97724;font-size:12px;text-transform:uppercase;margin:8px 0;">✦ Auspicious Celebration ✦</p>',
  },
  {
    label: 'Floating Petals Note',
    category: 'Motion',
    css: 'position: relative;\noverflow: hidden;',
  },
  {
    label: 'Save The Date Pill',
    category: 'Element',
    html: '<div style="text-align:center;margin:12px auto;">\n  <span style="display:inline-block;padding:6px 18px;border-radius:999px;border:1px solid #C8A45D;background:#FAF5EC;color:#520D20;font-size:11px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;">Save The Date</span>\n</div>',
  },
];

interface TwoWayCodePanelProps {
  section: WebsiteSectionMeta;
  designDoc: DesignDocumentV1;
  viewport: DesignViewport;
  onUpdateSection: (patch: Partial<WebsiteSectionMeta>) => void;
  onAddElement?: (el: CanvasOverlayElement) => void;
  onApplySyncedPatches: (
    stylePatches: Record<string, Partial<ElementStyleConfig>>,
    positionPatches: Record<string, { x: number; y: number }>,
    textOverrides: Record<string, string>,
    viewport: DesignViewport
  ) => void;
}

export function TwoWayCodePanel({
  section,
  designDoc,
  viewport: initialViewport,
  onUpdateSection,
  onAddElement,
  onApplySyncedPatches,
}: TwoWayCodePanelProps) {
  const [codeViewport, setCodeViewport] = useState<DesignViewport>(initialViewport);
  const [activeTab, setActiveTab] = useState<'css' | 'html' | 'snippets'>('css');
  const [editorTheme, setEditorTheme] = useState<'dark' | 'light'>('dark');
  const [isExpanded, setIsExpanded] = useState(false);

  const cssVal = section.customCss || '';
  const htmlVal = section.customHtml || '';

  const cssCheck = useMemo(() => parseAndValidateCss(cssVal), [cssVal]);
  const htmlCheck = useMemo(() => parseAndValidateHtml(htmlVal), [htmlVal]);

  const handleGenerateFromCanvas = () => {
    const genCss = generateSectionCssFromDocument(section.id, designDoc, codeViewport);
    const genHtml = generateSectionHtmlFromDocument(section);
    onUpdateSection({ customCss: genCss || cssVal, customHtml: genHtml });
  };

  const handleSyncToCanvas = () => {
    if (!cssCheck.valid) return;
    onApplySyncedPatches(
      cssCheck.stylePatches,
      cssCheck.positionPatches,
      htmlCheck.textOverrides,
      codeViewport
    );
  };

  const insertSnippet = (snip: (typeof CODE_SNIPPETS)[number]) => {
    if (snip.css) {
      const next = cssVal.trim() ? `${cssVal.trim()}\n\n${snip.css}` : snip.css;
      onUpdateSection({ customCss: next });
      setActiveTab('css');
    }
    if (snip.html) {
      const next = htmlVal.trim() ? `${htmlVal.trim()}\n\n${snip.html}` : snip.html;
      onUpdateSection({ customHtml: next });
      if (!snip.css) setActiveTab('html');
    }
  };

  const addQuickElement = (kind: 'heading' | 'text' | 'button' | 'card') => {
    if (!onAddElement) return;
    const id = `${section.id}-${kind}-${Date.now().toString().slice(-4)}`;
    const defaults: Record<typeof kind, { label: string; content: string }> = {
      heading: { label: 'Heading', content: 'New Royal Heading' },
      text: { label: 'Paragraph', content: 'Add your wedding note or message here.' },
      button: { label: 'Button', content: 'View Details' },
      card: { label: 'Card Box', content: 'Highlighted celebration detail' },
    };
    const d = defaults[kind];
    onAddElement({
      id,
      sectionId: section.id,
      kind: 'text',
      label: d.label,
      content: d.content,
      x: 40,
      y: 40,
      width: kind === 'button' ? 160 : 280,
    });
  };

  const syncableCount =
    Object.keys(cssCheck.stylePatches).length +
    Object.keys(cssCheck.positionPatches).length +
    Object.keys(htmlCheck.textOverrides).length;

  const editorBg =
    editorTheme === 'dark'
      ? 'bg-[#0f172a] text-[#fde68a] border-champagne-300'
      : 'bg-[#fffdf9] text-[#291711] border-antique-gold-300';
  const htmlBg =
    editorTheme === 'dark'
      ? 'bg-[#0f172a] text-[#e2e8f0] border-champagne-300'
      : 'bg-[#fffdf9] text-[#291711] border-antique-gold-300';

  const panelBody = (
    <div className={`space-y-3 ${isExpanded ? 'h-full flex flex-col' : 'pt-2 border-t border-champagne-200'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-burgundy-950">
          <Code2 className="w-3.5 h-3.5 text-antique-gold-950" />
          Code Workspace
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setEditorTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className="p-1 rounded hover:bg-champagne-100 text-dark-brown-700"
            title="Toggle editor theme"
          >
            {editorTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsExpanded((v) => !v)}
            className="p-1 rounded hover:bg-champagne-100 text-dark-brown-700"
            title={isExpanded ? 'Close fullscreen editor' : 'Expand fullscreen editor'}
          >
            {isExpanded ? <X className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Responsive Breakpoint Selector */}
      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-champagne-100 border border-champagne-200">
        {([
          { id: 'desktop' as const, label: 'Desktop', Icon: Monitor },
          { id: 'tablet' as const, label: 'Tablet', Icon: Tablet },
          { id: 'mobile' as const, label: 'Mobile', Icon: Smartphone },
        ]).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setCodeViewport(id)}
            className={`inline-flex items-center justify-center gap-1 py-1 px-1.5 rounded-md text-[10px] font-semibold transition-colors ${
              codeViewport === id ? 'bg-white text-burgundy-950 shadow-sm' : 'text-dark-brown-600 hover:text-burgundy-950'
            }`}
          >
            <Icon className="w-3 h-3" />
            {label}
          </button>
        ))}
      </div>

      {/* Code Panel Tabs */}
      <div className="grid grid-cols-3 gap-1 border-b border-champagne-200 pb-1">
        {([
          { id: 'css' as const, label: 'CSS' },
          { id: 'html' as const, label: 'HTML' },
          { id: 'snippets' as const, label: 'Snippets' },
        ]).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`py-1 rounded text-[11px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-burgundy-950 text-ivory-50'
                : 'text-dark-brown-700 hover:bg-champagne-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Structural Quick-Add */}
      {onAddElement && (
        <div className="grid grid-cols-4 gap-1">
          {(['heading', 'text', 'button', 'card'] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => addQuickElement(kind)}
              className="inline-flex items-center justify-center gap-0.5 py-1 rounded border border-champagne-300 bg-white hover:bg-champagne-50 text-[10px] font-semibold text-burgundy-950 capitalize"
            >
              <Plus className="w-2.5 h-2.5" />
              {kind}
            </button>
          ))}
        </div>
      )}

      {/* Two-Way Sync Buttons */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={handleGenerateFromCanvas}
          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold border border-champagne-300 bg-white text-dark-brown-800 hover:bg-champagne-50"
        >
          <ArrowDownToLine className="w-3 h-3" />
          Canvas → Code
        </button>
        <button
          type="button"
          onClick={handleSyncToCanvas}
          disabled={!cssCheck.valid || syncableCount === 0}
          className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-burgundy-950 text-ivory-50 hover:bg-burgundy-900 disabled:opacity-40"
        >
          <RefreshCw className="w-3 h-3" />
          Code → Canvas{syncableCount > 0 ? ` (${syncableCount})` : ''}
        </button>
      </div>

      {/* Active Tab Body */}
      {activeTab === 'css' && (
        <div className="space-y-1.5 flex-1 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold text-dark-brown-700">
              Scoped CSS ({codeViewport})
            </span>
            {cssVal.trim() && cssCheck.valid && (
              <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3 h-3" />
                Valid
              </span>
            )}
          </div>
          <textarea
            rows={isExpanded ? 20 : 8}
            spellCheck={false}
            value={cssVal}
            onChange={(e) => onUpdateSection({ customCss: e.target.value })}
            placeholder={'[data-rv-drag="shadi-hero-names"] {\n  font-size: 48px;\n  color: #FAF5EC;\n}'}
            className={`w-full p-2.5 rounded-lg border font-mono text-[11px] leading-relaxed focus:outline-none focus:ring-1 ${
              !cssCheck.valid ? 'border-amber-500 focus:ring-amber-500' : 'focus:ring-antique-gold-950'
            } ${editorBg} ${isExpanded ? 'flex-1' : ''}`}
          />
          {cssCheck.issues.slice(0, 4).map((issue, idx) => (
            <p
              key={idx}
              className={`flex items-start gap-1.5 text-[10px] rounded px-2 py-1 border ${
                issue.severity === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
              <span><strong>Line {issue.line}:</strong> {issue.message}</span>
            </p>
          ))}
        </div>
      )}

      {activeTab === 'html' && (
        <div className="space-y-1.5 flex-1 flex flex-col">
          <span className="text-[10px] font-semibold text-dark-brown-700">
            Sanitized HTML (preserves data-rv-drag IDs)
          </span>
          <textarea
            rows={isExpanded ? 20 : 8}
            spellCheck={false}
            value={htmlVal}
            onChange={(e) => onUpdateSection({ customHtml: e.target.value })}
            placeholder={'<div class="rv-block">\n  <p data-rv-drag="note">Custom content</p>\n</div>'}
            className={`w-full p-2.5 rounded-lg border font-mono text-[11px] leading-relaxed focus:outline-none focus:ring-1 focus:ring-antique-gold-950 ${htmlBg} ${isExpanded ? 'flex-1' : ''}`}
          />
          {htmlCheck.issues.slice(0, 3).map((issue, idx) => (
            <p
              key={idx}
              className="flex items-start gap-1.5 text-[10px] rounded px-2 py-1 border bg-amber-50 border-amber-200 text-amber-800"
            >
              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
              <span><strong>Line {issue.line}:</strong> {issue.message}</span>
            </p>
          ))}
        </div>
      )}

      {activeTab === 'snippets' && (
        <div className="grid grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
          {CODE_SNIPPETS.map((snip) => (
            <button
              key={snip.label}
              type="button"
              onClick={() => insertSnippet(snip)}
              className="text-left p-2 rounded-lg border border-champagne-200 bg-white hover:border-antique-gold-400 hover:bg-champagne-50 transition-colors"
            >
              <p className="text-[10px] font-semibold text-burgundy-950 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-antique-gold-950 shrink-0" />
                <span className="truncate">{snip.label}</span>
              </p>
              <p className="text-[9px] text-champagne-600 mt-0.5">{snip.category}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  if (isExpanded) {
    return (
      <div className="fixed inset-0 z-[95] bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div className="w-full max-w-4xl h-[85vh] bg-ivory-50 rounded-2xl border border-antique-gold-300 shadow-2xl p-5 overflow-hidden">
          {panelBody}
        </div>
      </div>
    );
  }

  return panelBody;
}
