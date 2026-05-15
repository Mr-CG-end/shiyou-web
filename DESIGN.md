---
version: 0.1.0
name: ShiYou Design System
description: Campus food review H5/Web design system for ShiYou.
colors:
  primary: "#FF5F7E"
  primary-hover: "#F43F6E"
  primary-strong: "#BE185D"
  primary-light: "#FFF1F3"
  primary-foreground: "#FFFFFF"
  bg: "#FFFBF7"
  bg-card: "#FFFFFF"
  success: "#15803D"
  warning: "#B45309"
  error: "#B91C1C"
  text: "#1C1917"
  text-secondary: "#78716C"
  text-placeholder: "#A8A29E"
  border: "#E7E5E4"
  brand-bg: "#FFF1E5"
  rank-gold: "#FFB547"
  rank-silver: "#C0C5CC"
  rank-bronze: "#D88753"
  tag-bg-junior: "#FFE7AC"
  tag-text-junior: "#7A4F0A"
  tag-bg-senior: "#D8E8FF"
  tag-text-senior: "#1E4FAA"
typography:
  display:
    fontFamily: system-ui, -apple-system, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif
    fontSize: 24px
    fontWeight: 700
    lineHeight: "1.3"
  heading-1:
    fontFamily: system-ui, -apple-system, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif
    fontSize: 20px
    fontWeight: 600
    lineHeight: "1.4"
  heading-2:
    fontFamily: system-ui, -apple-system, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif
    fontSize: 17px
    fontWeight: 600
    lineHeight: "1.4"
  body:
    fontFamily: system-ui, -apple-system, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif
    fontSize: 15px
    fontWeight: 400
    lineHeight: "1.6"
  body-small:
    fontFamily: system-ui, -apple-system, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif
    fontSize: 13px
    fontWeight: 400
    lineHeight: "1.5"
  caption:
    fontFamily: system-ui, -apple-system, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif
    fontSize: 12px
    fontWeight: 400
    lineHeight: "1.4"
rounded:
  sm: 4px
  md: 8px
  lg: 12px
  xl: 16px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
shadows:
  sm: "0 1px 2px rgba(0,0,0,0.05)"
  md: "0 2px 8px rgba(0,0,0,0.08)"
  lg: "0 4px 16px rgba(0,0,0,0.10)"
motion:
  button-feedback:
    duration: 150ms
    easing: ease-in-out
  modal-enter:
    duration: 250ms
    easing: "cubic-bezier(0.16, 1, 0.3, 1)"
  modal-exit:
    duration: 200ms
    easing: ease-in
  page-transition:
    duration: 300ms
    easing: ease-in-out
  toast-appear:
    duration: 200ms
    easing: ease-out
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 16px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 16px
  button-secondary:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 16px
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 16px
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 16px
  card:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 16px
  input:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 44px
    padding: 12px
  status-success:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.success}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-warning:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.warning}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-error:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.error}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-draft:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-published:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.primary}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 8px
  status-unpublished:
    backgroundColor: "{colors.bg-card}"
    textColor: "{colors.text-placeholder}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: 8px
---

# ShiYou Design System

This file is the single source of truth for global visual tokens, design rules, and implementation constraints in `shiyou-web`. It follows the DESIGN.md convention: YAML front matter provides machine-readable tokens, and the Markdown body explains how those tokens should be applied.

When implementing a specific page, always follow the module `ui-spec.md` and reference images first. This file fills in global defaults for states, responsiveness, and accessibility; it must not override a module reference image into a uniform template.

## Overview

ShiYou is a campus food review community for college students in Xinxiang.

Design keywords: warm, lightweight, trustworthy, campus-life feel, food-content-first.

Avoid: admin-dashboard aesthetics, cold tech style, excessive decoration, large complex gradients, meaningless marketing landing pages, and fake data without real business structure.

### Document Hierarchy

| Priority | Source | Responsibility |
| --- | --- | --- |
| 1 | `docs/design/<module>/ui-spec.md` | Module-level page structure, interactions, states |
| 2 | `docs/design/<module>/images/*.png` | Module visual direction reference |
| 3 | `DESIGN.md` | Global visual tokens and design rules |
| 4 | `docs/conventions/frontend.md` | Engineering conventions |

This file does not duplicate coding standards, component responsibility rules, or environment variable conventions already defined in `docs/conventions/`.

## Colors

Tokens declared in YAML front matter and registered to Tailwind v4 via the `@theme` block in `src/styles/global.css`. Use them as utilities: `bg-sy-primary`, `text-sy-text`, `rounded-sy-lg`, `shadow-sy-md`.

Content-specific global tokens such as `bg-sy-brand-bg`, `bg-sy-rank-gold`, and `bg-sy-tag-bg-junior` support recurring ShiYou surfaces, rankings, and campus year tags.

`--adm-*` variables only override antd-mobile defaults and must not be used as business tokens.

Color must not be the only information carrier. Status states always need text labels in addition to color.

## Typography

Tokens declared in YAML front matter (`display`, `heading-1`, `heading-2`, `body`, `body-small`, `caption`). Base font family is `system-ui` with Chinese fallbacks (`PingFang SC`, `Hiragino Sans GB`, `Microsoft YaHei`).

Use smaller, tighter headings inside compact panels, cards, sidebars, and tool surfaces. Reserve display-scale text for true page or brand moments.

## Layout & Spacing

Mobile is the primary scenario.

- Single-column layout, 100% content width.
- Figma design baseline: 375px / 390px (artboard).
- Runtime container: `max-w-md` (448px), letterboxed on tablets and desktop.
- Form input height must be at least 44px.
- Primary action buttons should stay in the thumb zone: bottom of viewport or end of form.
- Long content must be scrollable; bottom action bars must not obscure content.
- Safe areas use `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.

Spacing tokens (`xs` / `sm` / `md` / `lg` / `xl`) are declared in YAML front matter. Default content padding is `md`; section vertical rhythm uses `lg`.

Desktop scenario:

The app is mobile-first and currently letterboxed at `max-w-md` (448px) on larger viewports. Module-specific desktop layouts (multi-column, density-first tables, side drawers) are out of scope until a module `ui-spec.md` explicitly requires them. Do not preemptively port mobile bottom tab bars to desktop.

## Elevation & Motion

Shadow tokens (`shadow-sm` / `shadow-md` / `shadow-lg`) and motion tokens (`button-feedback` / `modal-enter` / `modal-exit` / `page-transition` / `toast-appear`) are declared in YAML front matter.

No heavy drop shadows, strong glows, or glassmorphism.

Motion should communicate feedback and spatial relationships, not decoration. When `prefers-reduced-motion` is enabled, all non-essential animations must be removed or reduced to 0.

## Shapes

Radius tokens (`sm` / `md` / `lg` / `xl` / `full`) are declared in YAML front matter. Default component radius is `md`. Auth, publish, and other high-guidance pages may use `full` pill buttons when required by reference images.

## Components

### Buttons

| Type | Style | Usage |
| --- | --- | --- |
| Primary | `primary` solid background + `primary-foreground` text | Most important action on current page |
| Secondary | Transparent or card background + `primary` border/text | Back, cancel, auxiliary |
| Danger | `error` background or border | Delete, deactivate, irreversible actions |
| Ghost | No background, no border + text color | Inline link-style actions |

- Default border radius: `md` (8px).
- Minimum height on mobile: 44px.
- Use clear action verbs in button labels.
- Destructive actions require a confirmation step.

### Cards

- Background: `bg-card`.
- Border radius: `lg` (12px).
- Shadow: `shadow-md`.
- No nested cards.
- Card content must have a clear visual hierarchy.

### Forms

- Input height is at least 44px, border radius `md`.
- Border uses `border`; focus state uses `primary`.
- Required fields must be clearly marked.
- Error messages appear below the input using `error`.
- Upload controls must show format and quantity limits.

### Status Labels

| Status | Color | Scenario |
| --- | --- | --- |
| Pending review | `warning` | After content submission |
| Approved / Verified | `success` | Review completed |
| Rejected | `error` | Review failed |
| Draft | `text-secondary` | Not yet submitted |
| Published | `primary` | Currently visible |
| Unpublished | `text-placeholder` | No longer visible |

Status must be conveyed through both color and text.

### Required States

Every new page must cover at minimum:

- Loading: skeleton screen or loading indicator.
- Empty: no-data guidance with message and suggested action.
- Error: request failure with retry entry.
- Success: action completion feedback.
- Disabled: non-interactive state.
- Network retry: offline or timeout recovery.

Review, publish, upload, and credential flows must also cover pending submission, pending confirmation, under review, approved, rejected, and resubmission states.

### Accessibility

- Text-to-background contrast ratio must be at least 4.5:1 for body text and 3:1 for large text / UI controls.
- Interactive elements must have a visible focus state; do not use `outline: none` without a replacement.
- Icon buttons must have `aria-label` or an accessible name.
- Decorative icons use `aria-hidden="true"`.
- Form controls must be associated with `<label>` or `aria-labelledby`.
- Color must not be the sole information carrier.

## Do's and Don'ts

Do:

- Check the corresponding module directory before implementation.
- Use real components and maintainable CSS.
- Prioritize layout proportions, visual hierarchy, key spacing, primary action placement, content density, color tendencies, and key visual features shown in module images.
- Follow module `ui-spec.md` for interactions, states, business rules, and breakpoint behaviors.
- Use the closest `--sy-*` token when a reference image needs a nearby visual value.

Don't:

- Do not sacrifice responsiveness or accessibility for pixel-perfect reproduction.
- Do not break the core look-and-feel of reference images to apply global tokens mechanically.
- Do not port mobile reference image patterns to desktop unless the module `ui-spec.md` explicitly requires it.
- Do not sacrifice touch targets, responsive stability, or content readability for 1:1 reproduction.
- Do not use `--adm-*` variables as business tokens.

### Design Assets

Module design asset directory:

```text
docs/design/<module-name>/
├── ui-spec.md      <- Module interaction and state spec
└── images/         <- Reference images
```

Reference images are the primary basis for visual reproduction; `ui-spec.md` is the primary basis for interactions, states, and business rules.
