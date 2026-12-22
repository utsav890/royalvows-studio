# Website Studio UI Bug Fixes

## Status

Approved for implementation planning.

## Scope

This specification covers the eight targeted UI, contrast, and layout bugs
listed in `.tasks/fix-ui-issues.md`. The work applies to the Website Studio,
Preview Studio, and exported standalone HTML/ZIP paths where the affected
behavior is shared.

The change is intentionally surgical. It preserves existing React state,
handlers, drag/resize behavior, undo/redo, API synchronization, project data
flow, animation engine, and exporter structure.

## Architecture

Use the existing component and CSS boundaries as the source of truth:

- Keep the existing React state and event handlers in `WebsiteStudioPage.tsx`
  and the existing layout components.
- Add or adjust named Vanilla CSS classes only where the current UI needs
  layout or visual fixes.
- Preserve existing component APIs unless an explicit `isPreview`-style
  prop is already needed to distinguish editor/preview behavior.
- Keep the existing export model. Only countdown date handling may change
  where required by the synchronization fix.

No new data model, API contract, shared editor subsystem, or broad visual
restyle is introduced.

## Component Design

### Closing Section Heading

The closing section heading must be visible in Studio and Preview Studio.

- Preview/edit modes will explicitly bypass scroll-reveal hiding.
- The heading will be visible at rest and will not depend on
  IntersectionObserver firing.
- Existing reveal behavior remains unchanged for normal public-page use.

### Bottom Section Pill Bar

The bottom section navigator must expose every pill without clipping.

- The navigator will use a horizontal scroll container with appropriate
  padding and fade/edge treatment.
- The strip will remain reachable at desktop and mobile widths.
- Existing section selection handlers remain unchanged.

### Floating Element Toolbar

The floating element toolbar must stay within the canvas viewport.

- Position calculations will use the canvas container bounds.
- The toolbar will be clamped on both axes with a safe fallback when
  measurements are unavailable.
- The toolbar will remain below the canvas header and above the artwork,
  and will never overlap the properties panel.
- Existing toolbar actions and state updates remain unchanged.

### Couple Introduction Contrast

The couple introduction labels will use deep navy `#163055`.

- The fix applies to the labels only; existing copy, spacing, and layout
  remain unchanged.
- Contrast will be verified against the light beige/stone background.

### Our Moments Heading and Polaroid Captions

The Our Moments heading and captions will remain readable.

- Add a frosted pill backdrop to the heading.
- Remove single-line truncation from Polaroid captions.
- Allow captions to wrap to two lines without changing the card structure.

### Celebration Card Layout

Five celebration events will use a balanced centered layout.

- Desktop widths will render three cards on the first row and two centered
  cards on the second row.
- Smaller widths will use a centered flex-wrap layout.
- Existing event content, links, and interactions remain unchanged.

### Mobile Date and Venue

The date and venue row will wrap cleanly at 390px.

- Use centered flex wrapping with a consistent gap.
- The icon and text may move to separate rows without clipping or overflow.

### Countdown Synchronization

The countdown will update immediately when wedding date or time changes.

- Include both wedding date and wedding time in the effect dependencies.
- Parse local date/time values without timezone drift.
- Retain the existing fallback behavior for missing or invalid values.

## State and Error Handling

No new data model or API contract is introduced. Existing project state remains
authoritative.

- Loading, save, preview, and export behavior remain unchanged.
- Toolbar clamping uses a safe fallback if viewport measurements are
  unavailable.
- Invalid or missing countdown date/time values retain the existing fallback
  rather than displaying an invalid timer.
- The fixes do not catch errors broadly or create success-shaped fallbacks.

## Validation

The implementation is complete when:

- `npm run build --workspace=apps/web` succeeds.
- Focused Playwright checks pass at 1440×900 and 390×844.
- There is no horizontal page overflow or clipping in the affected regions.
- The closing heading is visible in Studio and Preview Studio.
- The floating toolbar stays inside the canvas and never overlaps the
  properties panel.
- The bottom pill strip exposes every section label.
- Couple labels use deep navy `#163055` with sufficient contrast.
- The Our Moments heading and caption wrapping render correctly.
- Five celebration cards appear in a balanced 3 + 2 layout.
- The mobile date/venue row wraps cleanly.
- Countdown updates immediately after wedding date/time changes.
- Existing zoom, pane switching, drag/resize, undo/redo, and state sync
  continue to work.

## Non-Goals

- A full editor shell redesign.
- New editor features.
- API or persistence changes.
- Rewriting the animation engine.
- Rewriting exporter structure.
- Unrelated dashboard or application page changes.
