import type {
  Project,
  WebsiteThemeConfig,
  WebsiteContentConfig,
  WebsiteSectionMeta,
  ElementStyleConfig,
  CanvasOverlayElement,
  AnimationSettings,
} from '@/types';

export interface DesignDocumentTokens {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  accentColor: string;
  textColor: string;
  headingFont: string;
  bodyFont: string;
  blessingFont?: string;
}

export interface DesignDocumentElement {
  id: string;
  sectionId?: string;
  kind: 'template-node' | 'text' | 'svg' | 'image';
  position: { x: number; y: number };
  style: ElementStyleConfig;
  overlay?: CanvasOverlayElement;
}

export interface DesignDocumentV1 {
  version: 1;
  projectId: string;
  templateId: string;
  layoutVariant: string;
  tokens: DesignDocumentTokens;
  sections: WebsiteSectionMeta[];
  elements: Record<string, DesignDocumentElement>;
  animations?: AnimationSettings;
  updatedAt: string;
}

export type DesignViewport = 'desktop' | 'tablet' | 'mobile';

/**
 * Resolve effective element style for a given viewport.
 * Desktop uses base style; Tablet merges `style.tablet`; Mobile merges `style.mobile` over base without mutating desktop.
 */
export function resolveElementStyle(
  style: ElementStyleConfig | undefined,
  viewport: DesignViewport
): ElementStyleConfig {
  const base: ElementStyleConfig = style ? { ...style } : {};
  if (viewport === 'tablet' && base.tablet) {
    return { ...base, ...base.tablet };
  }
  if (viewport === 'mobile' && base.mobile) {
    return { ...base, ...base.mobile };
  }
  return base;
}

/** Resolve effective element position for a given viewport. */
export function resolveElementPosition(
  pos: { x: number; y: number } | undefined,
  style: ElementStyleConfig | undefined,
  viewport: DesignViewport
): { x: number; y: number } {
  if (viewport === 'tablet' && style?.tabletPosition) {
    return { ...style.tabletPosition };
  }
  if (viewport === 'mobile' && style?.mobilePosition) {
    return { ...style.mobilePosition };
  }
  return pos ? { ...pos } : { x: 0, y: 0 };
}

/**
 * Convert existing RoyalVows project/theme/content into the canonical versioned DesignDocumentV1.
 * Acts as the single source of truth shared by Visual Canvas, Properties Inspector, Code Mode, and Exporters.
 */
export function toDesignDocument(
  project: Project,
  theme: WebsiteThemeConfig,
  content: WebsiteContentConfig
): DesignDocumentV1 {
  const positions = content.elementPositions || {};
  const styles = content.elementStyles || {};
  const overlays = content.canvasElements || [];
  const overlayMap = new Map(overlays.map((o) => [o.id, o]));

  const allIds = new Set<string>([
    ...Object.keys(positions),
    ...Object.keys(styles),
    ...overlays.map((o) => o.id),
  ]);

  const elements: Record<string, DesignDocumentElement> = {};
  allIds.forEach((id) => {
    const ov = overlayMap.get(id);
    elements[id] = {
      id,
      sectionId: ov?.sectionId,
      kind: ov ? ov.kind : 'template-node',
      position: positions[id] || { x: 0, y: 0 },
      style: styles[id] || {},
      overlay: ov,
    };
  });

  return {
    version: 1,
    projectId: project.id,
    templateId: theme.templateId,
    layoutVariant: theme.layoutVariant || 'classic-arch',
    tokens: {
      primaryColor: theme.primaryColor,
      secondaryColor: theme.secondaryColor,
      backgroundColor: theme.backgroundColor,
      accentColor: theme.accentColor,
      textColor: theme.textColor || '#291711',
      headingFont: theme.headingFont,
      bodyFont: theme.bodyFont,
      blessingFont: theme.blessingFont,
    },
    sections: content.sections,
    elements,
    animations: content.animations,
    updatedAt: new Date().toISOString(),
  };
}

/** Convert an ElementStyleConfig + position into CSS declarations (for Canvas -> CSS sync & exports). */
export function elementStyleToCssDeclarations(
  st: ElementStyleConfig,
  pos?: { x: number; y: number }
): string[] {
  const decls: string[] = [];
  const tf: string[] = [];
  if (pos && (pos.x !== 0 || pos.y !== 0)) tf.push(`translate(${pos.x}px, ${pos.y}px)`);
  if (st.scale !== undefined && st.scale !== 1) tf.push(`scale(${st.scale})`);
  if (st.flipX) tf.push('scaleX(-1)');
  if (st.flipY) tf.push('scaleY(-1)');
  if (st.rotate !== undefined && st.rotate !== 0) tf.push(`rotate(${st.rotate}deg)`);
  if (tf.length) decls.push(`transform: ${tf.join(' ')};`);

  if (st.opacity !== undefined && st.opacity !== 1) decls.push(`opacity: ${st.opacity};`);
  if (st.color) decls.push(`color: ${st.color};`);
  if (st.bgColor) decls.push(`background-color: ${st.bgColor};`);
  if (st.fontSize) decls.push(`font-size: ${st.fontSize}px;`);
  if (st.fontFamily) decls.push(`font-family: '${st.fontFamily}', Georgia, serif;`);
  if (st.fontWeight) decls.push(`font-weight: ${st.fontWeight};`);
  if (st.letterSpacing !== undefined) decls.push(`letter-spacing: ${st.letterSpacing}em;`);
  if (st.lineHeight !== undefined) decls.push(`line-height: ${st.lineHeight};`);
  if (st.textAlign) decls.push(`text-align: ${st.textAlign};`);
  if (st.textTransform) decls.push(`text-transform: ${st.textTransform};`);
  if (st.textDecoration) decls.push(`text-decoration: ${st.textDecoration};`);
  if (st.borderRadius !== undefined) decls.push(`border-radius: ${st.borderRadius}px;`);
  if (st.width !== undefined) decls.push(`width: ${st.width}px;`);
  if (st.height !== undefined) decls.push(`height: ${st.height}px;`);
  if (st.minWidth !== undefined) decls.push(`min-width: ${st.minWidth}px;`);
  if (st.maxWidth !== undefined) decls.push(`max-width: ${st.maxWidth}px;`);
  if (st.minHeight !== undefined) decls.push(`min-height: ${st.minHeight}px;`);
  if (st.maxHeight !== undefined) decls.push(`max-height: ${st.maxHeight}px;`);
  if (st.margin) decls.push(`margin: ${st.margin};`);
  if (st.padding) decls.push(`padding: ${st.padding};`);
  if (st.overflow) decls.push(`overflow: ${st.overflow};`);
  if (st.zIndex !== undefined) decls.push(`z-index: ${st.zIndex};`);
  return decls;
}

/** Generate clean, readable CSS for a section directly from the Design Document (Canvas -> CSS). */
export function generateSectionCssFromDocument(
  sectionId: string,
  doc: DesignDocumentV1,
  viewport: DesignViewport = 'desktop'
): string {
  const blocks: string[] = [];
  const prefix = sectionId.replace(/[^a-zA-Z0-9_-]/g, '');

  Object.values(doc.elements).forEach((el) => {
    const belongs =
      el.sectionId === sectionId ||
      el.id.startsWith(`${prefix}-`) ||
      (sectionId === 'footer' && el.id.startsWith('rsvp-'));
    if (!belongs) return;

    const effStyle = resolveElementStyle(el.style, viewport);
    const effPos = resolveElementPosition(el.position, el.style, viewport);
    const decls = elementStyleToCssDeclarations(effStyle, effPos);
    if (decls.length > 0) {
      blocks.push(`[data-rv-drag="${el.id}"] {\n  ${decls.join('\n  ')}\n}`);
    }
  });

  return blocks.join('\n\n');
}

/** Generate clean starter HTML snippet for a section with stable data-rv-drag IDs (Canvas -> HTML). */
export function generateSectionHtmlFromDocument(section: WebsiteSectionMeta): string {
  if (section.customHtml?.trim()) return section.customHtml;
  const parts: string[] = [];
  parts.push(`<div class="rv-section-block" data-rv-section-id="${section.id}">`);
  if (section.subtitle) {
    parts.push(`  <p data-rv-drag="${section.id}-subtitle">${section.subtitle}</p>`);
  }
  parts.push(`  <h2 data-rv-drag="${section.id}-title">${section.label}</h2>`);
  if (section.body) {
    parts.push(`  <p data-rv-drag="${section.id}-body">${section.body}</p>`);
  }
  if (section.imageUrl) {
    parts.push(`  <img data-rv-drag="${section.id}-image" src="${section.imageUrl}" alt="${section.label}" />`);
  }
  parts.push(`</div>`);
  return parts.join('\n');
}

/** Generate responsive @media CSS rules for Tablet (<=1024px) & Mobile (<=640px) overrides in standalone exports. */
export function generateMobileOverridesCss(
  elementStyles: Record<string, ElementStyleConfig> | undefined
): string {
  if (!elementStyles) return '';
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];
  Object.entries(elementStyles).forEach(([id, st]) => {
    if (st.tablet || st.tabletPosition) {
      const decls = elementStyleToCssDeclarations(st.tablet || {}, st.tabletPosition);
      if (decls.length > 0) tabletRules.push(`  [data-rv-drag="${id}"] { ${decls.join(' ')} }`);
    }
    if (st.mobile || st.mobilePosition) {
      const decls = elementStyleToCssDeclarations(st.mobile || {}, st.mobilePosition);
      if (decls.length > 0) mobileRules.push(`  [data-rv-drag="${id}"] { ${decls.join(' ')} }`);
    }
  });
  const blocks: string[] = [];
  if (tabletRules.length > 0) blocks.push(`@media (max-width: 1024px) {\n${tabletRules.join('\n')}\n}`);
  if (mobileRules.length > 0) blocks.push(`@media (max-width: 640px) {\n${mobileRules.join('\n')}\n}`);
  return blocks.join('\n');
}
