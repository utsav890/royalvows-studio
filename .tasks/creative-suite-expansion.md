# RoyalVows Studio — Advanced Creative Suite Expansion

**Type:** feature
**Asked:** Expand RoyalVows Studio with 10 advanced professional design modules: Wedding Brand Kit, Monogram Designer, Couple Character Studio, Texture & Material Studio, Advanced Motion Studio, Responsive Design Studio, Smart Sharing Studio, Wedding Stationery Generator, Collaboration & Version History, Print Studio.

## Summary
- Existing codebase has a mature Canva-style editor with animation engine, template system, and project persistence
- Need to add 10 major creative modules as new studio tabs/panels
- Implementation must follow existing patterns (undo/redo, serialization, component structure)
- Will extend types, add new studio components, and integrate with existing save/export pipeline

## Design

### Stage 1: Wedding Brand Kit & Monogram Designer
**New Types** (apps/web/src/types/index.ts):
- `BrandKitConfig` — colors, fonts, monograms, text styles, decorations
- `MonogramDesign` — initials, style, ornaments, SVG output
- `TextStylePreset` — reusable typography configurations
- `ColorPalette` — named palette with roles (primary, secondary, accent, etc.)

**New Components**:
- `apps/web/src/components/studio/BrandKitPanel.tsx` — Brand kit management UI
- `apps/web/src/components/studio/MonogramDesigner.tsx` — Interactive monogram builder
- `apps/web/src/components/studio/ColorPaletteEditor.tsx` — Color palette builder
- `apps/web/src/components/studio/FontPairingSelector.tsx` — Font combination picker

**Integration**:
- Add 'brandkit' and 'monogram' to `StudioTab` type
- Add panels to sidebarTabs in WebsiteStudioPage
- Persist in `content.brandKit` and `content.monogram`
- Apply to preview via theme/context

### Stage 2: Texture & Material Studio
**New Types**:
- `TextureConfig` — material type, intensity, overlay settings
- `MaterialPreset` — predefined textures (gold-foil, embossed, paper, silk, marble, watercolor, velvet)

**New Components**:
- `apps/web/src/components/studio/TextureStudio.tsx` — Texture application panel
- `apps/web/src/website/textureEngine.ts` — CSS texture generation

**Integration**:
- Add 'textures' tab
- Apply via `elementStyles.texture` or section backgrounds
- Export textures as CSS in published HTML

### Stage 3: Couple Character Studio
**New Types**:
- `CharacterDesign` — body type, clothing, pose, expression, accessories
- `CharacterPreset` — traditional clothing styles (Indian regional)
- `CharacterPlacement` — positioning in scenes

**New Components**:
- `apps/web/src/components/studio/CharacterStudio.tsx` — Character builder
- `apps/web/src/website/CharacterRenderer.tsx` — SVG/Canvas character rendering
- `apps/web/src/website/characterPresets.ts` — Predefined character configurations

**Integration**:
- Add 'characters' tab
- Replace photo placeholders with generated characters
- Consistent characters across Storybook/moments sections

### Stage 4: Advanced Motion Studio
**Extend Existing**: animationEngine.ts, AnimationStudioModal.tsx
**New Types**:
- `MotionPath` — bezier paths, keyframes, easing
- `AnimationTimeline` — multi-track timeline with keyframes
- `CameraMovement` — pan, zoom, rotation sequences
- `SceneTransition` — custom transition definitions

**New Components**:
- `apps/web/src/components/studio/MotionTimeline.tsx` — Timeline editor
- `apps/web/src/components/studio/MotionPathEditor.tsx` — Path visualization
- `apps/web/src/components/studio/CameraController.tsx` — Camera movement UI
- Extend `animationEngine.ts` with timeline playback

**Integration**:
- Enhance 'animations' tab with advanced controls
- Timeline persists in `content.animationTimeline`
- Preview with scrubber in AnimationStudioModal

### Stage 5: Responsive Design Studio
**New Types**:
- `ResponsiveConfig` — breakpoints, per-device overrides
- `DeviceViewport` — desktop, tablet, mobile configurations

**New Components**:
- `apps/web/src/components/studio/ResponsiveStudio.tsx` — Device preview & editing
- `apps/web/src/components/studio/DeviceToolbar.tsx` — Device switcher in toolbar
- Extend `CanvaFloatingToolbar` with responsive controls

**Integration**:
- Add responsive toggle to main toolbar
- Store per-device styles in `elementStyles.responsive`
- CSS media query generation in exporter

### Stage 6: Wedding Stationery Generator
**New Types**:
- `StationeryTemplate` — save-the-date, menu, welcome-board, thank-you, gift-tag, schedule
- `StationeryProject` — derived from main project with overrides
- `PrintLayout` — dimensions, bleed, safe margins

**New Components**:
- `apps/web/src/components/studio/StationeryGenerator.tsx` — Multi-output generator
- `apps/web/src/website/stationeryTemplates.ts` — Template definitions
- `apps/web/src/website/stationeryExporter.ts` — PDF/HTML export per type

**Integration**:
- Add 'stationery' tab
- Generate matching designs from main theme
- Batch export as ZIP or individual PDFs

### Stage 7: Smart Sharing Studio
**Extend Existing**: Publishing system, QR generation
**New Types**:
- `SharingConfig` — QR customization, WhatsApp template, social cards
- `GuestLink` — personalized invitation URLs
- `LinkMetadata` — Open Graph, Twitter cards, verification

**New Components**:
- `apps/web/src/components/studio/SharingStudio.tsx` — Sharing configuration
- `apps/web/src/components/studio/QRCodeDesigner.tsx` — Custom QR builder
- `apps/web/src/components/studio/WhatsAppMessageBuilder.tsx` — Message composer
- `apps/web/src/components/studio/SocialCardPreview.tsx` — Link preview tester

**Integration**:
- Add 'sharing' tab
- Extend publish flow with sharing config
- Generate personalized guest links on publish

### Stage 8: Collaboration & Version History
**New Types**:
- `VersionSnapshot` — timestamp, author, description, full state
- `Comment` — thread, position, author, resolved status
- `Collaborator` — user, role, permissions

**New Components**:
- `apps/web/src/components/studio/VersionHistory.tsx` — Timeline with restore
- `apps/web/src/components/studio/CommentThread.tsx` — Inline comments
- `apps/web/src/components/studio/CollaboratorInvite.tsx` — Share for review
- `apps/web/src/components/studio/PrivatePreviewLink.tsx` — Time-limited preview

**Integration**:
- Add 'history' tab (or floating panel)
- Version snapshots on save/publish
- Comments on canvas elements

### Stage 9: Print Studio
**New Types**:
- `PrintConfig` — canvas size, bleed, margins, color profile
- `PrintPreset` — A4, US Letter, 5x7, 4x6, custom
- `PrintExportOptions` — PDF settings, crop marks, registration

**New Components**:
- `apps/web/src/components/studio/PrintStudio.tsx` — Print configuration
- `apps/web/src/website/printExporter.ts` — High-res PDF generation
- `apps/web/src/components/studio/BleedMarginOverlay.tsx` — Visual guides

**Integration**:
- Add 'print' tab
- Export print-ready PDFs with bleed
- Support multi-page stationery

## Acceptance Criteria

### Stage 1 (Brand Kit + Monogram)
- [ ] Brand Kit tab appears with color palette, font pairing, text styles, decorations
- [ ] Monogram Designer creates interlocking initials with 4 styles
- [ ] SVG/PNG export works
- [ ] Applied styles persist and show in preview
- [ ] Undo/redo works for brand kit changes

### Stage 2 (Texture Studio)
- [ ] Texture tab with 7 material presets
- [ ] Real-time preview on elements/sections
- [ ] Intensity/overlay controls work
- [ ] Exported HTML includes texture CSS

### Stage 3 (Character Studio)
- [ ] Character tab with pose/clothing/accessory controls
- [ ] Regional Indian clothing styles available
- [ ] Consistent characters across sections
- [ ] Photo upload still works as alternative

### Stage 4 (Advanced Motion)
- [ ] Timeline editor with keyframes
- [ ] Motion path editor (bezier curves)
- [ ] Camera movement controls
- [ ] Timeline playback with scrubber
- [ ] Reusable animation presets

### Stage 5 (Responsive Design)
- [ ] Device toolbar (desktop/tablet/mobile)
- [ ] Per-device positioning/sizing
- [ ] Responsive typography controls
- [ ] CSS media queries in export

### Stage 6 (Stationery Generator)
- [ ] 6 stationery types generated from theme
- [ ] Batch export as ZIP
- [ ] Individual PDF export
- [ ] Theme consistency maintained

### Stage 7 (Smart Sharing)
- [ ] Custom QR codes with branding
- [ ] WhatsApp message builder with variables
- [ ] Social card preview (FB, Twitter, WhatsApp)
- [ ] Personalized guest links generated

### Stage 8 (Collaboration)
- [ ] Version history with restore
- [ ] Inline comments on elements
- [ ] Private preview links (expiring)
- [ ] Collaborator invite flow

### Stage 9 (Print Studio)
- [ ] Standard sizes + custom dimensions
- [ ] Bleed/safe margin visual guides
- [ ] High-res PDF export (300 DPI)
- [ ] Crop marks and registration

## Steps (Stage 1 Only — Remaining Stages Planned Separately)

### Stage 1: Wedding Brand Kit & Monogram Designer
1. Add BrandKitConfig, MonogramDesign, TextStylePreset, ColorPalette types to types/index.ts
2. Create BrandKitPanel.tsx with color palette editor, font pairing, text styles manager
3. Create MonogramDesigner.tsx with interactive builder (4 styles, ornaments, SVG export)
4. Create ColorPaletteEditor.tsx and FontPairingSelector.tsx as sub-components
5. Add 'brandkit' and 'monogram' tabs to StudioTab type and sidebarTabs
6. Integrate panels in WebsiteStudioPage left sidebar
7. Add commitChange handlers for brand kit/monogram state
8. Apply brand kit to preview via theme context
9. Add brand kit serialization to serializeSnapshot
10. Run build and test

## How to Check It
```bash
cd apps/web && npm run build
cd apps/api && python -m py_compile app/main.py
```

## Do Not Touch
- `apps/api` — No backend changes needed for Stage 1
- `RoyalBurgundyWebsite.tsx` core render logic — only extend via props/context
- Existing animation engine — only extend, not replace
- `CinematicReelModal.tsx` — Keep Convert to Reel separate
- Project data model — extend only, don't restructure

## Evidence
- **Code:** `apps/web/src/pages/WebsiteStudioPage.tsx` — Main editor with tabs, history, snapshot system
- **Code:** `apps/web/src/types/index.ts` — Rich type system with AnimationStudioConfig, ElementStyleConfig
- **Code:** `apps/web/src/components/studio/AnimationStudioModal.tsx` — Modal pattern for complex tools
- **Code:** `apps/web/src/components/studio/CanvaFloatingToolbar.tsx` — Element inspector pattern
- **Code:** `apps/web/src/website/animationEngine.ts` — Reusable engine pattern

## Open Questions
1. Should brand kit be project-level or template-level? (Project-level per requirements)
2. Monogram: SVG inline in HTML or separate asset? (Inline SVG for portability)
3. Character studio: SVG illustration or CSS-based? (SVG for scalability)
4. Stationery: Separate project entries or derived exports? (Derived exports, no new project rows)
5. Collaboration: Real-time or async? (Async with version snapshots per requirements)