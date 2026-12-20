# Website Studio Layout Fixes

## Status

Approved for implementation planning.

## Scope

This specification is limited to the Website Studio canvas layout in
`apps/web/src/pages/WebsiteStudioPage.tsx` and the reusable CSS in
`apps/web/src/index.css`.

The change must preserve all existing React state, drag/resize handlers,
undo/redo behavior, API synchronization, and project data flow.

## Architecture

Use named Vanilla CSS classes for the affected layout regions. The existing
JSX remains the behavior source of truth; only class names and the small
element-type changes needed for the requested UI behavior will be adjusted.

The CSS classes will reuse existing `--rv-*` variables and theme tokens.
No Tailwind utility classes will be added for these fixes.

## Canvas Zoom Bar

The zoom bar will be positioned relative to the canvas viewport:

- `position: absolute`
- `bottom: 12px`
- `left: 50%`
- `transform: translateX(-50%)`
- `z-index: 25`

The control remains a single pill and keeps its existing Snap, zoom, and Fit
handlers. It will not overlap the invitation artwork.

## Selection Handles

The selected `Aarav & Ananya` heading will use a padded selection frame:

- A selection-frame pseudo-element uses `inset: -6px`
- Resize handles remain attached to the frame
- Rotation handle is positioned below the frame:
  `bottom: -28px`, `left: 50%`, `transform: translateX(-50%)`

The existing pointer handlers and state updates remain unchanged.

## Left Sidebar

The wedding date and time fields will use a responsive two-column layout that
stacks at narrow widths. Inputs will have enough width to show the full year
and PM marker without clipping behind native picker icons.

The search field will have dedicated horizontal spacing from the collapse
button. The search input and collapse control remain separate interactive
elements.

## Properties Panel

The Hero `Announcement` field will be a compact two-row textarea with
`rows={2}`. It will retain the existing `content.announcement` state binding.

The `Add Page Below` and `Remove Page` actions will stay on one line with
`white-space: nowrap` and a 12px font size.

The Hero card display name will be `Aarav & Ananya`, matching the current
Groom Name (`Aarav`) and Bride Name (`Ananya`) inputs in `SECTION TEXT`.

## Bottom Page Selector

The bottom header will use explicit gap and padding values so the Pages and
Animation Timeline controls do not sit flush against the left edge. Existing
page/timeline state and handlers remain unchanged.

## Validation

- Frontend TypeScript/Vite build succeeds.
- Desktop and mobile browser checks show no overlap or clipping in the five
  requested regions.
- Zoom, Fit, pane switching, drag/resize, undo/redo, and state synchronization
  continue to work.
- No console errors or horizontal page overflow are introduced.
