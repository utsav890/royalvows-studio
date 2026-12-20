# Website Studio Royal Atelier Redesign

## Status

Approved for implementation planning.

## Scope

This specification covers a full visual redesign of the Website Studio editor
at `/studio` and `/projects/:id/studio`. It is limited to the editor shell,
canvas workspace, side panels, and bottom page/timeline strip.

The dashboard and unrelated application pages are not in scope.

## Design Direction

**Royal Atelier** is an editorial wedding-workbench direction. It combines:

- Warm ivory surfaces and deep burgundy controls.
- Antique-gold hairlines and framing.
- Cormorant Garamond for display and project headings.
- Inter for interface labels and body text.
- Noto Serif Devanagari for Hindi text.
- 4px base radius, with 8px reserved for larger controls.
- Two shadows only: a tight contact shadow and a wider floating shadow.
- Restrained 120ms/200ms transitions with reduced-motion support.

The invitation artwork remains the primary visual focus. The surrounding
workbench becomes quieter, more structured, and more clearly organized.

## Layout

The desktop editor keeps the existing three-panel structure:

- 60px top command bar.
- 300px left asset rail and expandable drawer.
- Flexible center canvas viewport.
- 280px right properties inspector.
- 112px bottom page/timeline strip.

The top command bar will clearly group project identity, save status, undo/
redo, project mode, preview-device controls, and primary actions. The primary
Publish action will remain visually dominant without competing with the
invitation artwork.

The left rail will use consistent icon labels, active-state framing, and
clear separation between the rail and the drawer. The drawer header will
use a stable title/search row and grouped controls.

The properties inspector will use a consistent section rhythm, clear
section headings, compact inputs, and stable action rows. The existing
`Add Page Below` and `Remove Page` actions remain a single line.

The bottom strip will use explicit header spacing and an internal horizontal
scroll area for page thumbnails. The Pages/Animation Timeline controls will
remain visible and grouped.

## Canvas

The canvas mat will use a quieter dotted pattern and stronger ruler contrast.
The invitation artboard will receive a subtle gold frame and a more distinct
active-artboard boundary.

The zoom/snap control remains a single pill anchored to the bottom center of
the canvas viewport:

- `position: absolute`
- `bottom: 12px`
- `left: 50%`
- `transform: translateX(-50%)`
- `z-index: 25`

The selection frame uses a 6px padded inset, eight resize handles, and a
rotation control below the selection. Existing drag/resize/pointer handlers
remain attached to the current elements.

## Components and States

The redesign uses named Vanilla CSS classes and existing `--rv-*` theme
tokens. Tailwind utility classes may remain in unrelated existing markup,
but the redesigned Studio shell must use reusable CSS classes for the
affected regions.

Every interactive control will have rest, hover, active, focus-visible, and
disabled states. Loading and save-status states will reserve their space
instead of shifting the toolbar.

The existing state matrix remains:

- Saving.
- Saved.
- Unsaved changes.
- Save failure.
- Empty project list.
- API failure with retry.
- Slow operations with progress.
- Destructive-action confirmation behavior.

The redesign does not change the API contracts or the editor data model.

## Behavior and State Sync

The existing React state and API hooks remain the behavior source of truth.
The redesign must preserve:

- Project save and autosave behavior.
- Undo and redo.
- Invitation, website, and video mode tabs.
- Desktop/mobile preview switching.
- Asset rail tabs and search.
- Inspector style and motion tabs.
- Page/timeline mode switching.
- Zoom, snapping, fit, and panel collapse.
- Drag, resize, rotate, duplicate, delete, and element state.
- Project preview, export, publish, and navigation.

No handler, state key, API call, or undo/redo stack may be replaced by a
visual-only implementation.

## Responsive Behavior

Desktop keeps the full editor shell. At narrower widths:

- Live Preview is the default mobile pane.
- Edit Content and Properties remain switchable tabs.
- The canvas remains the primary workspace.
- The left asset drawer and right inspector become focused panes.
- The bottom page strip remains horizontally scrollable.
- No primary control is clipped or covered.

At 390px, the layout must not introduce horizontal page overflow.

## Accessibility

- Focus-visible outlines remain visible on every interactive control.
- Icon-only controls retain accessible names.
- State is not communicated by color alone.
- Touch targets remain usable on mobile.
- Reduced motion disables nonessential transitions.
- The existing landmarks and heading hierarchy remain intact.

## Validation

The redesign is complete when:

- `npm run build --workspace=apps/web` succeeds.
- `/studio` renders at 1440×900 and 390×844 without console errors.
- No horizontal page overflow occurs.
- The top bar, asset rail, canvas, inspector, and bottom strip align to the
  Royal Atelier visual system.
- Save, undo/redo, zoom/Fit, pane switching, preview, export, publish, and
  page/timeline controls work.
- Drag, resize, rotate, duplicate, delete, and state sync continue to work.
- Existing loading, empty, error, and disabled states remain recoverable.

## Non-Goals

- Restyling the dashboard or unrelated pages.
- Rewriting invitation rendering or animation engines.
- Changing API contracts or persistence shape.
- Embedding exported Stitch HTML as a separate application.
- Adding new editor features.
