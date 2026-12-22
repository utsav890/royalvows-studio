# Fix 8 UI, Contrast, and Layout Bugs in RoyalVows Studio

**Type:** bug
**Asked:** Fix 8 UI, contrast, and layout bugs in RoyalVows Studio (apps/web, /projects/:id/studio, Preview Studio, and exported standalone HTML/ZIP)

## Summary
- **Finding:** 8 distinct UI, contrast, and layout bugs affecting Studio, Preview Studio, and exported HTML/ZIP
- **What to do:** Fix each issue systematically with targeted code changes
- **Biggest risk:** Cross-cutting changes across multiple layout components and exporters

## Cause & Design

### 1. Closing Section Heading Invisible (opacity: 0)
- **Cause:** Scroll-reveal animation sets `opacity: 0` initially, but in Studio/Preview Studio the IntersectionObserver doesn't fire properly
- **Fix:** Add `isPreview` prop to layout components, bypass scroll-reveal hiding in preview/edit modes

### 2. Bottom Section Pill Bar Clipping
- **Cause:** `overflow-x-clip` on bottom navigator strip clips long section labels
- **Fix:** Change to `overflow-x-auto` with proper padding/fade

### 3. Floating Element Toolbar Overlapping Top Canvas Edge
- **Cause:** Toolbar positioning doesn't respect canvas viewport bounds
- **Fix:** Clamp toolbar position within canvas viewport bounds with proper z-index

### 4. Couple Introduction Low Contrast
- **Cause:** Labels use light gold/cream on beige/stone background
- **Fix:** Change to deep navy (#163055) or add light frosted scrim

### 5. Our Moments Heading & Polaroid Caption Truncation
- **Cause:** Single-line truncate/ellipsis on Polaroid captions, no frosted backdrop on heading
- **Fix:** Remove truncate, allow 2-line wrap; add frosted backdrop to heading

### 6. Celebration Scrolls Orphan Card (5 Events)
- **Cause:** Fixed 4-column grid leaves 5th card as orphan
- **Fix:** Use flex-wrap with centered layout or 3/2 split

### 7. Mobile Preview Date Wrapping
- **Cause:** Date+venue inline-flex doesn't wrap properly on 390px
- **Fix:** Use flex-wrap with centered text and proper gap

### 8. Live Countdown Sync with Wedding Date
- **Cause:** Countdown useEffect doesn't re-run when wedding_date changes
- **Fix:** Add wedding_date/wedding_time as dependencies, use local date parsing

## Acceptance Criteria
- [ ] Closing section heading visible (opacity: 1) in Studio and Preview Studio
- [ ] Bottom section pill bar shows all pills without clipping
- [ ] Floating element toolbar stays within canvas bounds
- [ ] Couple names in deep navy (#163055) with good contrast
- [ ] Polaroid captions wrap to 2 lines, heading has frosted backdrop
- [ ] 5 ceremony cards display in balanced layout (3/2 or flex-wrap)
- [ ] Mobile date wraps cleanly with centered icon+text
- [ ] Countdown updates immediately when wedding date changes

## Steps
1. [x] Fix Closing Section Heading Invisible - Set data-rv-scroll="none" in preview/edit modes
2. [x] Fix Bottom Section Pill Bar Clipping - Change overflow-x-clip to overflow-x-auto
3. [x] Fix Floating Element Toolbar - Clamp within canvas viewport (increased headerOffset to 88)
4. [x] Fix Couple Introduction Low Contrast - Change labels to deep navy (#163055)
5. [x] Fix Our Moments Heading & Polaroid Caption - Remove truncate, add frosted backdrop
6. [x] Fix Celebration Scrolls Orphan Card - Balanced layout for 5 cards
6. [x] Fix Mobile Preview Date Wrapping - Center with flex-wrap
7. [x] Fix Live Countdown Sync - Add wedding_date dependency, local date parsing
8. [x] Fix Closing Section Heading in Exports - Exporter already uses high-contrast colors
9. [x] Run build and verify all fixes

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