# RoyalVows Studio Stitch Design Implementation

## Status

Approved for implementation planning.

## Context

RoyalVows Studio is an existing React/Vite frontend with a FastAPI backend.
The attached Stitch editor archive is the visual source of truth for the
invitation editor. The existing `design-brief.txt` and
`StitchStudioLayout.tsx` provide supporting direction and component
vocabulary.

The current frontend build fails in `WebsiteStudioPage.tsx` because of stale
imports, unused state, invalid React attributes, and `StudioTab` values that
do not match the declared union. The implementation must fix these defects
instead of suppressing TypeScript.

## Scope

This specification covers the complete application:

- Stabilize the frontend build and runtime.
- Implement the attached Stitch editor layout in the Website Studio.
- Preserve all existing editor behavior and state.
- Apply the Stitch visual tokens and shell patterns to the remaining pages.
- Audit and fix backend defects demonstrated by runtime/API checks.
- Verify desktop and mobile behavior, API endpoints, exports, and navigation.

## Design Source

The attached `stitch_royalvows_studio_design_editor.zip` is authoritative for
the editor layout and visual details. The implementation must translate the
HTML into reusable React components rather than embedding the exported HTML
as a separate page.

The implementation will use:

- `design-brief.txt` for the premium editorial tone.
- `StitchStudioLayout.tsx` for existing layout component names and intent.
- Existing Studio state, hooks, API clients, exporters, and preview components
  as the behavior source of truth.

## Architecture

The application remains a React/Vite frontend and FastAPI backend. The
implementation will not rewrite API contracts or replace the existing editor
engine.

The Website Studio will be stabilized before visual replacement:

1. Remove stale imports and unused state.
2. Replace invalid HTML-style JSX attributes with valid React attributes.
3. Align `StudioTab` values with the editor's declared union.
4. Keep existing project state, autosave, undo/redo, preview, export, publish,
   template, media, animation, and page behavior connected.

The Stitch editor will be translated into reusable components:

- 60px top toolbar.
- 300px asset rail and expandable drawer.
- Center canvas viewport with rulers, dotted studio mat, selection controls,
  zoom, snapping, and fit controls.
- 280px contextual properties inspector.
- 112px page/timeline strip.

Existing editor functionality will be mapped into these components. The
attached HTML is a visual reference, not a second application.

The dashboard and other pages will share the Stitch tokens and shell patterns,
but only the Website Studio will use the editor-specific canvas and inspector
layout.

## Visual System

The editor uses the attached Stitch design:

- Primary burgundy: `#641C2D`.
- Deep wine text: `#2C101A`.
- Antique gold: `#C6A15B`.
- Warm ivory surface: `#F8F0E3`.
- White surface: `#FFFEFC`.
- Canvas grey: `#EAE8E5`.
- Hairline border: `#E8E1D9`.
- Muted text: `#6D5A5C`.
- Success: `#175131`.
- Error: `#BA1A1A`.

Typography:

- Cormorant Garamond for editorial headings and display text.
- Inter for interface labels and body text.
- Noto Serif Devanagari for Hindi text.

Spacing follows the attached 4/8/12/16/24/32px rhythm. Borders are restrained,
shadows are limited to the selected artboard and floating controls, and the
design avoids glassmorphism, oversized rounded cards, and generic purple
styling.

Desktop behavior retains the full editor shell. At narrower widths, the asset
drawer and inspector become collapsible overlays, and the canvas remains the
primary workspace. The application is usable on mobile, but the editor keeps
the attached desktop-first density.

## Behavior and State

Existing React state and API hooks remain the source of truth. The editor
will expose explicit states:

- Saving.
- Saved.
- Unsaved changes.
- Save failure.

The following interactions must remain functional:

- Undo and redo.
- Invitation, website, and video mode tabs.
- Desktop/mobile preview switching.
- Asset rail tabs and search.
- Inspector style and motion tabs.
- Page/timeline mode toggle.
- Zoom, snapping, fit, and panel collapse.
- Project save, preview, export, publish, and navigation.

Loading, empty, error, and success states must be visible and recoverable.
An empty project list explains how to create a project. A failed API call
shows the error and allows retry. Slow operations show progress. Destructive
actions retain confirmation behavior.

## Error Handling

The frontend must not suppress TypeScript errors or use broad success-shaped
fallbacks. Invalid inputs and API errors must be surfaced through existing
notification patterns or explicit inline errors.

Backend fixes are evidence-driven. The backend audit will check:

- Startup and lifespan initialization.
- Health endpoint.
- Project CRUD.
- Media upload and deletion.
- Events, templates, and render endpoints.
- CORS and configured frontend ports.
- Storage directory creation and file access.

Only defects demonstrated by these checks will be changed.

## Validation

The implementation will be considered complete when:

- `npm run build --workspace=apps/web` succeeds.
- Backend syntax/import checks succeed.
- Frontend and backend servers start on ports 3001 and 8001.
- API health and CRUD checks succeed.
- Studio editor navigation and core interactions work.
- Save, preview, export, publish, undo/redo, and panel controls work.
- No TypeScript errors or browser console errors appear in the exercised
  flows.
- Desktop and mobile screenshots show the intended Stitch layout without
  clipped controls or horizontal page overflow.
- Dashboard and remaining pages use consistent Stitch tokens and responsive
  states.

## Non-Goals

- Rewriting the FastAPI API contract.
- Replacing the existing invitation renderer or animation engine.
- Embedding the attached Stitch HTML as a separate runtime application.
- Rebuilding unrelated video-engine behavior.
- Adding features not represented by the attached design or current product
  behavior.
