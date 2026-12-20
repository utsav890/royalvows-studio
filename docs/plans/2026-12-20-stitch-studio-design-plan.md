# RoyalVows Studio Stitch Design Implementation Plan

## Objective

Stabilize the current application, implement the attached Stitch invitation
editor layout, apply the shared Stitch visual system to the remaining frontend
pages, and fix backend defects demonstrated by runtime checks.

## Phase 1 — Stabilize the Frontend

1. Run the frontend build and capture the exact TypeScript failures.
2. In `apps/web/src/pages/WebsiteStudioPage.tsx`:
   - Remove stale imports and unused state/setters.
   - Replace invalid JSX attributes (`class`, `tabindex`) with React attributes.
   - Align `StudioTab` with every rail tab.
   - Add real drawer content or existing component mappings for `text`,
     `uploads`, `audio`, `pages`, and `designs`.
   - Preserve existing state, handlers, and API calls.
3. Re-run `npm run build --workspace=apps/web`.

Acceptance:

- The frontend TypeScript build succeeds without suppressing errors.
- The Studio page still loads an existing project.

## Phase 2 — Build the Stitch Studio Shell

1. Use `apps/web/src/components/studio/StitchStudioLayout.tsx` as the
   component boundary, extending it only when needed.
2. Refactor `WebsiteStudioPage.tsx` into the attached design structure:
   - 60px top toolbar.
   - 300px asset rail and drawer.
   - Center canvas viewport with rulers, dotted mat, selection controls,
     zoom, snapping, and fit controls.
   - 280px properties inspector.
   - 112px page/timeline strip.
3. Wire existing handlers and state to the new components:
   - Save, preview, publish, export, undo, redo, project mode, device mode.
   - Asset search/tabs.
   - Inspector style/motion tabs.
   - Page/timeline toggle.
   - Panel collapse.
4. Keep existing rendering components and exporters as the source of truth.

Acceptance:

- The attached Stitch structure is visible at desktop width.
- Existing Studio actions remain functional.
- No editor-specific behavior is lost in the refactor.

## Phase 3 — Apply Shared Stitch Tokens and Shell

1. Consolidate the Stitch tokens in `apps/web/src/index.css`.
2. Update `apps/web/src/layouts/MainLayout.tsx` to use the shared visual
   language without applying the editor-only canvas layout.
3. Update dashboard and remaining page surfaces to use consistent:
   - Burgundy, ivory, gold, deep-wine, canvas, border, and muted tokens.
   - Cormorant Garamond, Inter, and Noto Serif Devanagari typography.
   - Compact control sizing, restrained borders, and visible focus states.
   - Loading, empty, error, success, and confirmation states.
4. Preserve existing routing and page behavior.

Acceptance:

- All frontend pages use consistent Stitch tokens.
- Responsive layouts do not overflow or clip primary actions.
- Existing navigation and API behavior remain intact.

## Phase 4 — Backend Audit and Targeted Fixes

1. Start the FastAPI server on port 8001.
2. Check `/api/health`, root, CORS, and OpenAPI startup.
3. Exercise project CRUD, events, media, templates, and render endpoints.
4. Check storage directory creation and file access.
5. Fix only defects demonstrated by these checks.

Acceptance:

- Backend imports and syntax checks succeed.
- Health and exercised API endpoints return expected responses.
- CORS allows the frontend origin on port 3001.
- No broad fallback or silent error handling is introduced.

## Phase 5 — Browser and Runtime Verification

1. Start frontend on port 3001 and backend on port 8001.
2. Verify:
   - Dashboard and route navigation.
   - Studio load, save, undo/redo, preview, export, publish.
   - Asset rail and drawer interactions.
   - Inspector controls.
   - Page/timeline strip.
   - Empty/error/loading states.
3. Capture desktop and mobile screenshots.
4. Check browser console and network failures.
5. Run the frontend build and backend syntax/import checks again.

Acceptance:

- No TypeScript errors.
- No browser console errors in exercised flows.
- No horizontal page overflow or clipped primary controls.
- API health and CRUD checks succeed.
- The attached Stitch layout is visibly matched at desktop width.

## Files Expected to Change

- `apps/web/src/pages/WebsiteStudioPage.tsx`
- `apps/web/src/components/studio/StitchStudioLayout.tsx`
- `apps/web/src/index.css`
- `apps/web/src/layouts/MainLayout.tsx`
- Dashboard and remaining page components as needed
- Backend files only where runtime checks identify defects
- Directly related tests or focused validation scripts

## Out of Scope

- API contract redesign.
- Invitation renderer or animation-engine rewrite.
- Embedding exported Stitch HTML as a second application.
- Unrelated video-engine changes.
