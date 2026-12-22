# Fix Preview Studio ↔ Open HTML/Export Parity

## Objective
Ensure "Open HTML", "Download HTML", and "Download ZIP" always render the exact same invitation shown in Preview Studio, using the current in-memory studio state.

## Root Cause
- Export functions (`handlePreviewTab`, `handleExportHtml`, `handleExportZip`) use `draft` but may have stale closures
- Exporters (`generateStandaloneHtml`, `generateUdaipurStandaloneHtml`) have hardcoded HTML that diverges from React layout components
- Blob URLs not revoked on re-open → cached older snapshots
- Missing: Scoped CSS (desktop/tablet/mobile), element inline overrides, countdown sync, animation studio settings

## Requirements
1. **Single Source of Truth**: Use current in-memory `project`, `theme`, `content` (from `draft` destructured in render) for all exports
2. **Fresh Blob on Every Click**: Generate new HTML string + `new Blob()`, revoke previous `URL.createObjectURL()`
3. **Inject All Customizations**: Google Fonts, Scoped CSS (desktop/tablet/mobile), theme colors, element overrides (`data-rv-drag` transforms, typography, colors, hiding/locking), live countdown script synced to `weddingDate` + `weddingTime`
4. **Optional: Real HTTP Preview Route** (`/preview/:projectId`) for shareable, refreshable, inspectable preview

## Steps
1. [x] Fix `handlePreviewTab` - use current state, revoke previous blob URL, store blob URL in state
2. [x] Fix `handleExportHtml` / `handleExportZip` - already use current state via `draft`
3. [x] Enhance `generateStandaloneHtml` - dynamic Google Fonts, countdown typography from section meta, all element style properties
4. [x] Enhance `generateUdaipurStandaloneHtml` similarly - dynamic Google Fonts, countdown typography, all element style properties
5. [x] Add `/preview/:projectId` route with `PreviewPage` component that renders `RoyalBurgundyWebsite` with device switcher
6. [x] Update `handlePreviewTab` to navigate to `/preview/:projectId` instead of blob URL
7. [x] Build and verify parity - TypeScript clean, build successful

## Files to Modify
- `apps/web/src/pages/WebsiteStudioPage.tsx` - export handlers, preview route integration
- `apps/web/src/website/exporter.ts` - enhance standalone HTML generation
- `apps/web/src/website/udaipurExporter.ts` - enhance udaipur standalone HTML
- `apps/web/src/App.tsx` or routing - add `/preview/:projectId` route
- New: `apps/web/src/components/studio/InvitationRenderer.tsx` - shared renderer component