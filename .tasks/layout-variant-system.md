# Layout Variant System for Website Studio

**Type:** feature
**Asked:** Upgrade Website Studio so users can switch between genuinely different, fully editable template styles—not just color/font palettes.

## Summary
- Current system ties visual structure to `decorativeStyle` which is baked into each template preset
- Need to separate **layout variant** (4 distinct structural layouts) from **color theme** (palette + fonts)
- Each layout variant must be 100% editable with all existing controls
- Visual template switcher with mini-thumbnails in Theme/Templates panel

## Design

### 1. New Type Definitions (`apps/web/src/types/index.ts`)
- Add `layoutVariant` field to `WebsiteThemeConfig`: `'classic-arch' | 'editorial-split' | 'modern-minimal' | 'royal-framed'`
- Add `LayoutVariant` type export
- Keep existing `decorativeStyle` for backwards compatibility (maps to layout variant defaults)

### 2. Layout Variant Registry (`apps/web/src/website/templates/layoutRegistry.ts`)
New file defining 4 layout variants with their structural characteristics:
- `classic-arch`: Centered arched hero, 2-column Celebration Schedule cards, boxed countdown tiles
- `editorial-split`: Asymmetric 2-column split hero (image left, names/details right), vertical timeline for events, hairline borders
- `modern-minimal`: Full-width hero banner, compact flat event cards with top-accent bars, spacious whitespace
- `royal-framed`: Outer double antique gold page frame, centered crest/blessing header, ornate stacked schedule cards, framed countdown banner

Each variant defines: `heroStructure`, `coupleLayout`, `eventLayout`, `countdownStyle`, `sectionBorders`, `pageFrame`

### 3. Layout Renderer Components (`apps/web/src/website/layouts/`)
Create 4 renderer components implementing each layout:
- `ClassicArchLayout.tsx` - Current Udaipur Lakefront style (arch hero, grid cards, boxed countdown)
- `EditorialSplitLayout.tsx` - Split hero, vertical timeline, hairline borders
- `ModernMinimalLayout.tsx` - Full-width hero, flat cards with accent bars, spacious
- `RoyalFramedLayout.tsx` - Page frame, crest header, ornate stacked cards, framed countdown

Each receives: `project`, `theme`, `content`, `isMobilePreview`, `selectedSection`, `onSelectSection`

### 4. Layout Dispatcher (`apps/web/src/website/LayoutRenderer.tsx`)
New component that selects and renders the active layout variant based on `theme.layoutVariant`.

### 5. Update RoyalBurgundyWebsite (`apps/web/src/website/RoyalBurgundyWebsite.tsx`)
- Replace internal `renderSection` switch with delegation to `LayoutRenderer`
- Keep countdown timer, click handlers, CSS variable injection
- Pass through all props to layout renderer

### 6. Update Template Registry (`apps/web/src/website/templates/registry.ts`)
- Add `layoutVariant` to each `TemplateDefinition.theme`
- Map existing templates to appropriate layout variants:
  - `royal-burgundy` → `classic-arch`
  - `royal-palace` → `royal-framed`
  - `minimal-ivory` → `modern-minimal`
  - `pastel-floral` → `classic-arch` (or new)
  - `botanical-romance` → `editorial-split`
  - etc.

### 7. Update WebsiteStudioPage (`apps/web/src/pages/WebsiteStudioPage.tsx`)
- In Theme tab: Replace dropdown with visual mini-thumbnail cards showing:
  - Layout variant preview (icon + name)
  - Color palette swatches
  - "Apply" button per template
- Group templates by layout variant visually
- When switching template: update both `theme` (colors/fonts) AND `theme.layoutVariant`

### 8. Update Defaults (`apps/web/src/website/defaults.ts`)
- Ensure `buildInitialWebsiteState` includes `layoutVariant` from template
- Default to `classic-arch` if not specified

## Acceptance Criteria
- [ ] 4 distinct layout variants render visibly different page structures
- [ ] Switching template in Theme tab updates both colors AND layout instantly
- [ ] All existing editor controls (Wedding details, Couple, Photos, Events, Sections, Properties) work identically across all layouts
- [ ] No data loss when switching layouts - all content fields preserved
- [ ] Visual template selector shows thumbnail + palette + Apply button
- [ ] Properties panel section-level overrides (spacing, borders, colors) still work
- [ ] Export (HTML/ZIP) produces correct output for active layout
- [ ] Mobile preview works for all 4 layouts

## Steps
1. Add `layoutVariant` to types (`types/index.ts`)
2. Create layout variant registry (`website/templates/layoutRegistry.ts`)
3. Create 4 layout renderer components (`website/layouts/*.tsx`)
4. Create LayoutRenderer dispatcher (`website/LayoutRenderer.tsx`)
5. Refactor RoyalBurgundyWebsite to use LayoutRenderer (`website/RoyalBurgundyWebsite.tsx`)
6. Update template registry with layoutVariant mappings (`website/templates/registry.ts`)
7. Update defaults to include layoutVariant (`website/defaults.ts`)
8. Redesign Theme tab with visual template selector (`pages/WebsiteStudioPage.tsx`)

## How to Check
```bash
cd apps/web && npm run dev
# Open http://localhost:13301/projects/<id>/studio
# Click Theme tab → verify visual template cards with thumbnails
# Click Apply on different templates → verify layout changes instantly
# Edit content in all tabs → verify changes reflect in all layouts
# Export HTML → verify output matches preview
```

## Do Not Touch
- `apps/api/` - Backend unchanged
- `packages/video-engine/` - Video engine unchanged
- `apps/web/src/hooks/` - Data fetching hooks unchanged
- `apps/web/src/services/api.ts` - API client unchanged
- Database schema - No migrations needed

## Evidence
- **Code:** `types/index.ts:1-21` - Current `WebsiteThemeConfig` missing `layoutVariant`
- **Code:** `website/RoyalBurgundyWebsite.tsx:525` - Single renderSection switch handles all sections
- **Code:** `website/templates/registry.ts:13-21` - `TemplateArtDirection` has heroShape etc but not full layout variant
- **Code:** `pages/WebsiteStudioPage.tsx:1017-1067` - Theme tab currently uses simple dropdown
- **Code:** `website/defaults.ts:183-282` - `buildInitialWebsiteState` builds theme from presets

## Open Questions
1. Should layout variant be editable independently from template (i.e., user picks template for colors, then separately picks layout variant)?
2. Should we add a "Custom" option where user mixes any palette with any layout?
3. Do the 4 layout variants need different section ordering capabilities?