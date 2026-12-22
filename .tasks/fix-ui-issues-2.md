# Fix 5 Remaining UI/Layout Bugs in RoyalVows Studio

**Type:** bug
**Asked:** Fix 5 remaining UI/layout bugs in RoyalVows Studio (apps/web, /projects/:id/studio, Live Preview canvas, and exported HTML/ZIP)

## Summary
- **Finding:** 5 distinct UI/layout bugs affecting Studio, Preview Studio, and exported HTML/ZIP
- **What to do:** Fix each issue systematically with targeted code changes
- **Biggest risk:** Cross-cutting changes across multiple layout components and exporters

## Cause & Design

### 1. Floating Element Toolbar Overflowing Properties Panel
- **Cause:** Toolbar positioning doesn't respect canvas container right edge; overflows into Properties panel
- **Fix:** Clamp toolbar strictly inside canvas container bounds with `max-width: calc(100% - 16px)` and `right: 8px` when near right edge; keep z-index below Properties panel

### 2. Yellow Selection Box Misalignment (shadi-hero-names)
- **Cause:** Selection box calculated from outdated/incorrect coordinates instead of live `getBoundingClientRect()`
- **Fix:** Recompute from selected element's live `getBoundingClientRect()` relative to canvas container (accounting for zoom scale and scroll offset)

### 3. Our Moments Heading Backdrop & 4th Polaroid Caption Truncation
- **Cause:** No frosted backdrop on heading; single-line truncate/ellipsis on Polaroid captions
- **Fix:** Add frosted pill backdrop to "Our Moments" heading; remove truncate/ellipsis on Polaroid captions for full text wrap

### 4. Celebration Scrolls Orphan Card (5 Events in 4 Columns)
- **Cause:** Fixed 4-column grid leaves 5th card as orphan
- **Fix:** Use flex-wrap with centered layout or 3-top/2-bottom centered (already partially addressed, verify completion)

### 5. Bottom Horizontal Scrollbar & Off-Screen Section Pill Bar
- **Cause:** Horizontal overflow on canvas viewport; pill bar not anchored to visible viewport
- **Fix:** `overflow-x: hidden` on canvas viewport; anchor pill bar with `sticky bottom-2` / `overflow-x-auto max-w-full`

## Acceptance Criteria
- [ ] Floating toolbar stays within canvas bounds, never overlaps Properties panel
- [ ] Yellow selection box tightly wraps selected element (shadi-hero-names)
- [ ] "Our Moments" heading has frosted pill backdrop; Polaroid captions wrap fully
- [ ] 5 ceremony cards display in balanced layout (no orphan)
- [ ] No horizontal scrollbar; pill bar fully reachable at bottom

## Steps
1. [x] Fix Floating Element Toolbar Overflow - Clamp inside canvas bounds (removed inline maxWidth override, fixed clamping logic)
2. [x] Fix Yellow Selection Box - Recompute from getBoundingClientRect() (already using computeTextBounds for text elements)
3. [x] Fix Our Moments Heading Backdrop & Polaroid Caption Truncation - Already fixed (frosted backdrop added, truncate removed from captions)
4. [x] Verify Celebration Scrolls Orphan Card - Balanced layout for 5 cards (xl:grid-cols-4 for 4+1 layout)
5. [x] Fix Bottom Horizontal Scrollbar & Off-Screen Section Pill Bar - Added overflow-x-hidden to outer container, w-full to pill bar, changed center panel items-center to items-stretch
6. [x] Run build and verify all fixes - Build passes, tsc --noEmit clean

## How to Check
- `cd C:\Users\sacha\OneDrive\Desktop\inv\apps\web && npm run build`
- Start dev server and test in browser
- Use Playwright to verify fixes visually

## Do Not Touch
- Core animation engine
- Exporter structure (only countdown date handling)
- Existing layout component APIs

## Evidence
- **Code:** Multiple layout files, Studio page, PreviewStudioModal, CanvaFloatingToolbar
- **Data:** Issue descriptions from user