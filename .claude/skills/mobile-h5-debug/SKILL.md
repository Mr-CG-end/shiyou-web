---
name: mobile-h5-debug
description: Mobile H5 browser debugging workflow for the ShiYou frontend using chrome-devtools MCP. Use when the user asks to debug, inspect, screenshot, verify H5/mobile layout, check console errors, test interactions in a browser, emulate iPhone viewport, or compare implementation with docs/design images.
---

# Mobile H5 Debug

Use this workflow for real browser checks of ShiYou H5 pages. Prefer mobile-first verification over desktop-only inspection.

## Before Opening The Browser

1. Confirm the target route and expected state from the user request, `docs/design/<module>/ui-spec.md`, or the code.
2. Check whether a dev server is already reachable, commonly `http://localhost:3000`.
3. If no server is running and browser verification is necessary, start the project dev server with `pnpm dev`. It is a long-running process — always launch it in the background (`run_in_background: true`) and read the streamed output to capture the printed URL (Next.js defaults to `http://localhost:3000`, but may pick a different port if 3000 is taken). Do not run `pnpm clean`.

## Chrome DevTools MCP Workflow

The MCP keeps a single browser session that persists across calls. Reuse it instead of stacking tabs.

1. Call `list_pages` first. If a tab already points at the target route (or origin), use `select_page` to switch to it. Only call `new_page` when no existing tab matches.
2. Emulate a mobile viewport before judging layout. Prefer an iPhone-sized viewport such as 390 x 844 unless the task specifies another device.
3. Navigate to the target route and wait for the first stable render.
4. Capture a screenshot for visual review.
5. Capture an accessibility/DOM snapshot when checking text, roles, labels, disabled state, or layout structure.
6. Read console messages and network-visible errors. Report only actionable warnings/errors.
7. Interact with the page as a user would: tap controls, open dialogs/popups/pickers, submit forms, trigger empty/error/loading states when possible.
8. Re-check screenshot and console after interaction.

## What To Inspect

- Mobile layout fits the viewport without accidental horizontal scroll.
- Bottom navigation, sticky headers, popups, dialogs, and fixed elements do not overlap content.
- Text is not clipped, hidden, or overflowing controls.
- Loading, empty, error, disabled, and success states match the relevant spec.
- Chinese copy matches `src/content/copy.ts` and the module `ui-spec.md`.
- Touch targets are usable on mobile.
- Icon buttons have accessible names; decorative icons use `aria-hidden="true"`.
- `antd-mobile` components render correctly under React 19 and do not emit relevant console errors.

## Reporting

Keep the report compact:

- Route and viewport tested
- Screenshot status, with path only if a screenshot artifact was created
- Console errors/warnings that matter
- Confirmed behavior
- Gaps with file references when the source location is known
- Skipped checks and why, for example "dev server not reachable" or "state requires backend"

Do not treat browser screenshots as a substitute for lint, type checks, or tests. Use this skill to verify the user-visible H5 experience.
