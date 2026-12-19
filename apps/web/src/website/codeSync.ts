import type { ElementStyleConfig } from '@/types';

export interface CodeValidationIssue {
  line: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface CssSyncResult {
  valid: boolean;
  issues: CodeValidationIssue[];
  stylePatches: Record<string, Partial<ElementStyleConfig>>;
  positionPatches: Record<string, { x: number; y: number }>;
  unsupportedRules: string[];
}

export interface HtmlSyncResult {
  valid: boolean;
  issues: CodeValidationIssue[];
  textOverrides: Record<string, string>;
  unsupportedTags: string[];
}

/** Find line number (1-based) for a character index in a string. */
function lineOfIndex(src: string, idx: number): number {
  let line = 1;
  for (let i = 0; i < idx && i < src.length; i++) {
    if (src[i] === '\n') line++;
  }
  return line;
}

/** Validate CSS syntax with line numbers & parse [data-rv-drag="id"] rules into structured patches. */
export function parseAndValidateCss(rawCss: string): CssSyncResult {
  const issues: CodeValidationIssue[] = [];
  const stylePatches: Record<string, Partial<ElementStyleConfig>> = {};
  const positionPatches: Record<string, { x: number; y: number }> = {};
  const unsupportedRules: string[] = [];

  if (!rawCss.trim()) {
    return { valid: true, issues, stylePatches, positionPatches, unsupportedRules };
  }

  // Strip comments while preserving newlines so line numbers stay accurate
  const stripped = rawCss.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));

  // Brace balance check with line tracking
  const openStack: number[] = [];
  let inQuote: string | null = null;
  for (let i = 0; i < stripped.length; i++) {
    const ch = stripped[i];
    if (inQuote) {
      if (ch === inQuote && stripped[i - 1] !== '\\') inQuote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inQuote = ch;
      continue;
    }
    if (ch === '{') {
      openStack.push(i);
    } else if (ch === '}') {
      if (openStack.length === 0) {
        issues.push({
          line: lineOfIndex(stripped, i),
          severity: 'error',
          message: 'Unexpected closing "}" brace.',
        });
      } else {
        openStack.pop();
      }
    }
  }
  openStack.forEach((openIdx) => {
    issues.push({
      line: lineOfIndex(stripped, openIdx),
      severity: 'error',
      message: 'Unclosed "{" brace — missing matching "}".',
    });
  });

  if (issues.some((x) => x.severity === 'error')) {
    return { valid: false, issues, stylePatches, positionPatches, unsupportedRules };
  }

  // Parse selector blocks: selector { declarations }
  const blockRegex = /([^{}]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = blockRegex.exec(stripped)) !== null) {
    const selector = match[1].trim();
    const body = match[2].trim();
    const blockLine = lineOfIndex(stripped, match.index);

    const idMatch = selector.match(/\[data-rv-drag\s*=\s*["']([^"']+)["']\]/);
    if (!idMatch) {
      if (selector && !selector.startsWith('@')) {
        unsupportedRules.push(selector);
        issues.push({
          line: blockLine,
          severity: 'warning',
          message: `Selector "${selector}" stays as scoped CSS fallback (use [data-rv-drag="id"] for two-way sync).`,
        });
      }
      continue;
    }

    const elId = idMatch[1];
    const patch: Partial<ElementStyleConfig> = stylePatches[elId] || {};
    const decls = body.split(';');
    decls.forEach((rawDecl) => {
      const colonIdx = rawDecl.indexOf(':');
      if (colonIdx === -1) return;
      const prop = rawDecl.slice(0, colonIdx).trim().toLowerCase();
      const val = rawDecl.slice(colonIdx + 1).trim();
      if (!prop || !val) return;

      switch (prop) {
        case 'color':
          patch.color = val;
          break;
        case 'background-color':
        case 'background':
          if (!val.includes('gradient') && !val.includes('url(')) patch.bgColor = val;
          break;
        case 'font-size': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.fontSize = Math.round(n);
          break;
        }
        case 'font-family':
          patch.fontFamily = val.split(',')[0].replace(/['"]/g, '').trim();
          break;
        case 'font-weight':
          patch.fontWeight = val === 'bold' || Number(val) >= 600 ? 'bold' : 'normal';
          break;
        case 'letter-spacing': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.letterSpacing = n;
          break;
        }
        case 'line-height': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.lineHeight = n;
          break;
        }
        case 'text-align':
          if (val === 'left' || val === 'center' || val === 'right') patch.textAlign = val;
          break;
        case 'text-transform':
          if (val === 'none' || val === 'uppercase' || val === 'capitalize' || val === 'lowercase') {
            patch.textTransform = val;
          }
          break;
        case 'text-decoration':
          if (val === 'none' || val === 'underline' || val === 'line-through') {
            patch.textDecoration = val;
          }
          break;
        case 'opacity': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.opacity = Math.min(1, Math.max(0, n));
          break;
        }
        case 'border-radius': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.borderRadius = Math.round(n);
          break;
        }
        case 'width': {
          const n = parseFloat(val);
          if (!Number.isNaN(n) && val.endsWith('px')) patch.width = Math.round(n);
          break;
        }
        case 'height': {
          const n = parseFloat(val);
          if (!Number.isNaN(n) && val.endsWith('px')) patch.height = Math.round(n);
          break;
        }
        case 'min-width': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.minWidth = Math.round(n);
          break;
        }
        case 'max-width': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.maxWidth = Math.round(n);
          break;
        }
        case 'min-height': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.minHeight = Math.round(n);
          break;
        }
        case 'max-height': {
          const n = parseFloat(val);
          if (!Number.isNaN(n)) patch.maxHeight = Math.round(n);
          break;
        }
        case 'margin':
          patch.margin = val;
          break;
        case 'padding':
          patch.padding = val;
          break;
        case 'overflow':
          if (val === 'visible' || val === 'hidden' || val === 'clip' || val === 'auto') {
            patch.overflow = val;
          }
          break;
        case 'z-index': {
          const n = parseInt(val, 10);
          if (!Number.isNaN(n)) patch.zIndex = n;
          break;
        }
        case 'transform': {
          const tr = val.match(/translate\(\s*(-?[\d.]+)px\s*,\s*(-?[\d.]+)px\s*\)/);
          if (tr) {
            positionPatches[elId] = { x: Math.round(Number(tr[1])), y: Math.round(Number(tr[2])) };
          }
          const rot = val.match(/rotate\(\s*(-?[\d.]+)deg\s*\)/);
          if (rot) patch.rotate = Number(rot[1]);
          const sc = val.match(/scale\(\s*([\d.]+)\s*\)/);
          if (sc) patch.scale = Number(sc[1]);
          if (val.includes('scaleX(-1)')) patch.flipX = true;
          if (val.includes('scaleY(-1)')) patch.flipY = true;
          break;
        }
        default:
          // Keep unknown declarations safely in scoped CSS fallback
          break;
      }
    });

    if (Object.keys(patch).length > 0) {
      stylePatches[elId] = patch;
    }
  }

  return { valid: true, issues, stylePatches, positionPatches, unsupportedRules };
}

/** Validate HTML snippet with line references & extract textOverride patches for [data-rv-drag] nodes. */
export function parseAndValidateHtml(rawHtml: string): HtmlSyncResult {
  const issues: CodeValidationIssue[] = [];
  const textOverrides: Record<string, string> = {};
  const unsupportedTags: string[] = [];

  if (!rawHtml.trim()) {
    return { valid: true, issues, textOverrides, unsupportedTags };
  }

  const lines = rawHtml.split('\n');
  lines.forEach((lineText, idx) => {
    const lineNo = idx + 1;
    if (/<script\b/i.test(lineText)) {
      unsupportedTags.push('script');
      issues.push({
        line: lineNo,
        severity: 'warning',
        message: '<script> tags are stripped for security.',
      });
    }
    if (/<iframe\b/i.test(lineText)) {
      unsupportedTags.push('iframe');
      issues.push({
        line: lineNo,
        severity: 'warning',
        message: '<iframe> tags are stripped for security.',
      });
    }
    if (/\son[a-z]+\s*=/i.test(lineText)) {
      issues.push({
        line: lineNo,
        severity: 'warning',
        message: 'Inline event handler (on*=) will be stripped for security.',
      });
    }
  });

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${rawHtml}</div>`, 'text/html');
    doc.querySelectorAll<HTMLElement>('[data-rv-drag]').forEach((node) => {
      const id = node.getAttribute('data-rv-drag');
      if (!id) return;
      if (node.children.length === 0) {
        textOverrides[id] = (node.textContent || '').trim();
      }
    });
  }

  return { valid: true, issues, textOverrides, unsupportedTags };
}
