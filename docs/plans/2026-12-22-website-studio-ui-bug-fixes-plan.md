# Website Studio UI Bug Fixes Implementation Plan

## Objective

Implement the eight targeted UI, contrast, and layout fixes approved in
`docs/specs/2026-12-22-website-studio-ui-bug-fixes-design.md` without
changing editor behavior or broad visual design.

## Preconditions

- Preserve unrelated dirty worktree changes.
- Inspect the exact diff in each file before editing.
- Do not rewrite the animation engine, exporter structure, API contracts, or
  project data model.
- Use existing React state and handlers as the source of truth.

## Phase 1 — Establish the Baseline

1. Run `npm run build --workspace=apps/web`.
2. Run the focused existing Studio checks:
   - `apps/web/tests/website-studio.spec.ts`
   - `apps/web/tests/studio-layout.spec.ts`
3. Capture any current failures and inspect the relevant source diff.
4. Record which of the eight fixes are already present in the dirty worktree
   and which are still missing.

Acceptance:

- Baseline build/test results are known.
- No unrelated files are modified.
- Any existing partial fix is preserved.

## Phase 2 — Closing Section Heading Visibility

1. Inspect `RoyalBurgundyWebsite.tsx` and the layout components that render
   the closing section.
2. Confirm the root `data-scroll-anim` behavior in preview/edit modes.
3. Ensure preview/edit modes explicitly disable scroll-reveal hiding for the
   closing heading.
4. Preserve normal public-page reveal behavior.

Expected files:

- `apps/web/src/website/RoyalBurgundyWebsite.tsx`
- The specific layout component that renders the closing heading
- Directly related focused test

Acceptance:

- Closing heading is visible in Studio and Preview Studio.
- Public-page reveal behavior remains unchanged.

## Phase 3 — Bottom Section Pill Bar

1. Inspect `WebsiteStudioPage.tsx` bottom strip markup and the matching
   `.studio-bottom-strip-*` classes in `index.css`.
2. Make the pill container horizontally scrollable with enough padding and
   edge spacing for every label.
3. Keep Pages and Animation Timeline controls visible and preserve existing
   mode handlers.

Expected files:

- `apps/web/src/pages/WebsiteStudioPage.tsx`
- `apps/web/src/index.css`
- `apps/web/tests/website-studio.spec.ts`

Acceptance:

- Every section pill is reachable.
- No label is clipped.
- Bottom controls remain visible at desktop and mobile widths.

## Phase 4 — Floating Element Toolbar Bounds

1. Inspect `CanvaFloatingToolbar.tsx` and the canvas container passed by
   `WebsiteStudioPage.tsx`.
2. Verify toolbar width/height measurement and canvas-bound clamping.
3. Keep the toolbar below the canvas header and above the artwork.
4. Ensure it cannot overlap the properties panel.
5. Preserve existing toolbar actions and element style updates.

Expected files:

- `apps/web/src/components/studio/CanvaFloatingToolbar.tsx`
- `apps/web/src/pages/WebsiteStudioPage.tsx`
- `apps/web/tests/website-studio.spec.ts`

Acceptance:

- Toolbar stays inside the canvas viewport.
- Toolbar never overlaps the properties panel.
- Existing scale, rotate, opacity, typography, alignment, and reset actions
  continue to work.

## Phase 5 — Couple Contrast and Our Moments

1. Inspect the active Udaipur layout and the couple-label markup.
2. Change only the affected couple labels to deep navy `#163055`.
3. Verify the existing frosted heading backdrop and caption wrapping in
   `UdaipurShadiKaGharLayout.tsx`.
4. Remove single-line truncation from Polaroid captions and allow two-line
   wrapping.

Expected files:

- `apps/web/src/website/layouts/UdaipurShadiKaGharLayout.tsx`
- `apps/web/src/index.css` if a named caption or backdrop class is needed
- Directly related focused test

Acceptance:

- Couple labels use `#163055`.
- "Our Moments" heading retains a readable frosted backdrop.
- Polaroid captions wrap fully to at most two lines.

## Phase 6 — Celebration Card Layout

1. Inspect the five-event celebration grid in
   `UdaipurShadiKaGharLayout.tsx`.
2. Use a centered flex-wrap layout for the event cards.
3. At desktop widths, render three cards on the first row and two centered
   cards on the second row.
4. Preserve event content and calendar/download handlers.

Expected files:

- `apps/web/src/website/layouts/UdaipurShadiKaGharLayout.tsx`
- Directly related focused test

Acceptance:

- Five cards appear in a balanced 3 + 2 layout at desktop width.
- Smaller widths wrap cleanly without overflow.

## Phase 7 — Mobile Date and Venue

1. Inspect the hero date/venue row in
   `UdaipurShadiKaGharLayout.tsx`.
2. Verify the row uses flex wrapping and centered alignment.
3. Keep the date, venue, calendar icon, and map-pin icon readable at 390px.

Expected files:

- `apps/web/src/website/layouts/UdaipurShadiKaGharLayout.tsx`
- Directly related focused test

Acceptance:

- Date and venue wrap cleanly at 390px.
- No horizontal overflow or clipped icon/text occurs.

## Phase 8 — Countdown Synchronization

1. Inspect both countdown implementations:
   - `UdaipurShadiKaGharLayout.tsx`
   - `CinematicElements.tsx`
2. Confirm the effect dependencies include wedding date and wedding time.
3. Parse local date/time values without timezone drift.
4. Preserve the existing fallback for missing or invalid values.
5. Verify exported countdown behavior only where the existing exporter uses
   the same date/time handling.

Expected files:

- `apps/web/src/website/layouts/UdaipurShadiKaGharLayout.tsx`
- `apps/web/src/website/CinematicElements.tsx`
- `apps/web/src/website/exporter.ts` only if the baseline proves a shared
  countdown mismatch
- Directly related focused test

Acceptance:

- Countdown updates immediately after date/time changes.
- Invalid or missing values retain the existing fallback.
- No timezone-shifted target is introduced.

## Phase 9 — Focused Browser Verification

1. Start the frontend on the configured local port.
2. Run the focused Playwright tests at 1440×900 and 390×844.
3. Verify:
   - Closing heading visibility.
   - Bottom pill reachability.
   - Toolbar bounds.
   - Couple-label contrast.
   - Our Moments heading/captions.
   - 3 + 2 celebration layout.
   - Mobile date wrapping.
   - Countdown synchronization.
4. Check browser console errors and horizontal page overflow.

Acceptance:

- All focused checks pass.
- No console errors or horizontal overflow are introduced.
- Existing zoom, pane switching, drag/resize, undo/redo, and state sync
  continue to work.

## Phase 10 — Final Validation

1. Run `npm run build --workspace=apps/web`.
2. Re-run the focused Playwright tests.
3. Review the exact diff in each changed file.
4. Confirm no unrelated dirty worktree changes were touched.

Acceptance:

- Frontend TypeScript/Vite build succeeds.
- Focused browser checks pass.
- The diff is limited to the approved UI fixes and directly related tests.

## Files Expected to Change

- `apps/web/src/pages/WebsiteStudioPage.tsx`
- `apps/web/src/components/studio/CanvaFloatingToolbar.tsx`
- `apps/web/src/website/RoyalBurgundyWebsite.tsx`
- `apps/web/src/website/layouts/UdaipurShadiKaGharLayout.tsx`
- `apps/web/src/website/CinematicElements.tsx`
- `apps/web/src/index.css`
- `apps/web/tests/website-studio.spec.ts`
- A directly related focused test file if existing test coverage is
  insufficient

## Out of Scope

- Full Royal Atelier redesign.
- New editor features.
- API or persistence changes.
- Animation-engine rewrite.
- Exporter rewrite.
- Unrelated dashboard or application pages.
