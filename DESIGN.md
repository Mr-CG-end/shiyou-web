---
title: ShiYou Design System
status: active
owner: design
scope: design
updated: 2026-05-07
---

# ShiYou Design System

This file is the single source of truth for global visual tokens, design rules, and implementation constraints in `shiyou-web`. When implementing a specific page, always follow the module `ui-spec.md` and reference images first; this file fills in global defaults for states, responsiveness, and accessibility — it does not override reference images into a uniform template.

## 1. Document Hierarchy

| Priority | Source | Responsibility |
|----------|--------|----------------|
| 1 | `docs/design/<module>/ui-spec.md` | Module-level page structure, interactions, states |
| 2 | `docs/design/<module>/images/*.png` | Module visual direction reference |
| 3 | **This file `DESIGN.md`** | Global visual tokens and design rules |
| 4 | `docs/conventions/frontend.md` | Engineering conventions |

This file does not duplicate coding standards, component responsibility rules, or environment variable conventions already defined in `docs/conventions/`.

---

## 2. Brand & Tone

ShiYou is a campus food review community for college students in Xinxiang.

**Design keywords**: warm, lightweight, trustworthy, campus-life feel, food-content-first.

**Avoid**: admin-dashboard aesthetics, cold tech style, excessive decoration, large complex gradients, meaningless marketing landing pages, fake data without real business structure.

---

## 3. Design Tokens

Tokens use the `--sy-` prefix (ShiYou) and are declared in `src/styles/global.css`. An `@theme` block registers them into Tailwind v4 so utilities like `bg-sy-primary`, `text-sy-text`, `rounded-sy-lg`, `shadow-sy-md` work natively. `--adm-*` variables only override antd-mobile defaults and must not be used as business tokens.

### 3.1 Color

| Token | Hex | Usage |
|-------|-----|-------|
| `--sy-color-primary` | `#FF5F7E` | Primary buttons, selected state, brand accent |
| `--sy-color-primary-hover` | `#F43F6E` | Primary button hover / pressed |
| `--sy-color-primary-strong` | `#BE185D` | High-contrast text accent, dark emphasis state |
| `--sy-color-primary-light` | `#FFF1F3` | Light primary background, selected background |
| `--sy-color-primary-foreground` | `#FFFFFF` | Primary button text |
| `--sy-color-bg` | `#FFFBF7` | Page background (warm white) |
| `--sy-color-bg-card` | `#FFFFFF` | Card / panel background |
| `--sy-color-success` | `#15803D` | Verified, review approved |
| `--sy-color-warning` | `#B45309` | Pending confirmation, pending review |
| `--sy-color-error` | `#B91C1C` | Failure, rejection, destructive action |
| `--sy-color-text` | `#1C1917` | Body text |
| `--sy-color-text-secondary` | `#78716C` | Secondary text, descriptions |
| `--sy-color-text-placeholder` | `#A8A29E` | Placeholder text |
| `--sy-color-border` | `#E7E5E4` | Input borders, dividers |

### 3.2 Typography

| Token | Value |
|-------|-------|
| `--sy-font-family-base` | `system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif` |

| Level | Size | Weight | Line-height | Usage |
|-------|------|--------|-------------|-------|
| Display | 24px | 700 | 1.3 | Brand title |
| Heading 1 | 20px | 600 | 1.4 | Page title |
| Heading 2 | 17px | 600 | 1.4 | Section title |
| Body | 15px | 400 | 1.6 | Body content |
| Body Small | 13px | 400 | 1.5 | Supplementary text, labels |
| Caption | 12px | 400 | 1.4 | Timestamps, footnotes |

### 3.3 Border Radius

| Token | Value | Tailwind | Usage |
|-------|-------|----------|-------|
| `--sy-radius-sm` | 4px | `rounded-sy-sm` | Tags, badges |
| `--sy-radius-md` | 8px | `rounded-sy-md` | Buttons, inputs |
| `--sy-radius-lg` | 12px | `rounded-sy-lg` | Cards, panels |
| `--sy-radius-xl` | 16px | `rounded-sy-xl` | Modals, popovers |
| `--sy-radius-full` | 9999px | `rounded-sy-full` | Avatars, pill tags |

### 3.4 Shadows

| Token | Value | Tailwind | Usage |
|-------|-------|----------|-------|
| `--sy-shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | `shadow-sy-sm` | Subtle elevation |
| `--sy-shadow-md` | `0 2px 8px rgba(0,0,0,0.08)` | `shadow-sy-md` | Default card shadow |
| `--sy-shadow-lg` | `0 4px 16px rgba(0,0,0,0.10)` | `shadow-sy-lg` | Modals, floating layers |

No heavy drop shadows, strong glows, or glassmorphism.

### 3.5 Breakpoints

| Name | Width | Tailwind | Scenario |
|------|-------|----------|----------|
| Mobile | < 640px | default | H5 primary scenario |
| Tablet | >= 640px | `sm:` | Landscape / small tablet |
| Desktop | >= 1024px | `lg:` | Desktop browsing |

Mobile design baseline: 375px / 390px.

---

## 4. Layout

### Mobile (primary scenario)

- Single-column layout, 100% content width.
- Primary action buttons in the thumb zone (bottom of viewport or end of form).
- Form input height >= 44px.
- Long content must be scrollable; bottom action bars must not obscure content.
- Safe areas: top `env(safe-area-inset-top)`, bottom `env(safe-area-inset-bottom)`.

### Desktop

- Main content area max-width `1200px`, centered.
- Prioritize information density: tables, filter bars, detail drawers are encouraged.
- Do not port mobile bottom tab bars to desktop.

### Responsive Rules

- Mobile card lists may switch to grid or table on desktop.
- Filter sections collapse to drawers / popovers on mobile.
- Module `ui-spec.md` must specify key breakpoint behaviors.

---

## 5. Components

### 5.1 Buttons

| Type | Style | Usage |
|------|-------|-------|
| Primary | `--sy-color-primary` solid background + `--sy-color-primary-foreground` text | Most important action on current page |
| Secondary | Transparent background + `--sy-color-primary` border/text | Back, cancel, auxiliary |
| Danger | `--sy-color-error` background or border | Delete, deactivate, irreversible actions |
| Ghost | No background, no border + text color | Inline link-style actions |

- Default border radius: `--sy-radius-md` (8px).
- Minimum height on mobile: 44px.
- Use clear action verbs in button labels.
- Destructive actions require a confirmation step.
- Auth, publish, and other high-guidance pages may use `--sy-radius-full` pill buttons per reference images; visual fidelity takes priority over the default 8px radius.

### 5.2 Cards

- Background: `--sy-color-bg-card`.
- Border radius: `--sy-radius-lg` (12px).
- Shadow: `--sy-shadow-md`.
- No nested cards.
- Card content must have a clear visual hierarchy.

### 5.3 Forms

- Input height >= 44px, border radius `--sy-radius-md`.
- Border uses `--sy-color-border`; focus state uses `--sy-color-primary`.
- Required fields must be clearly marked.
- Error messages appear below the input using `--sy-color-error`.
- Upload controls must show format and quantity limits.

### 5.4 Status Labels

| Status | Color | Scenario |
|--------|-------|----------|
| Pending review | `--sy-color-warning` | After content submission |
| Approved / Verified | `--sy-color-success` | Review completed |
| Rejected | `--sy-color-error` | Review failed |
| Draft | `--sy-color-text-secondary` | Not yet submitted |
| Published | `--sy-color-primary` | Currently visible |
| Unpublished | `--sy-color-text-placeholder` | No longer visible |

Status must be conveyed through **both color and text** — never rely on color alone.

---

## 6. Motion & Transitions

| Scenario | Duration | Easing |
|----------|----------|--------|
| Button hover / active | 150ms | `ease-in-out` |
| Modal enter | 250ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Modal exit | 200ms | `ease-in` |
| Page transition | 300ms | `ease-in-out` |
| Toast appear | 200ms | `ease-out` |

Principles:

- Motion serves feedback and spatial relationships, not decoration.
- No bounce, prolonged spinners, or complex keyframe sequences.
- When `prefers-reduced-motion` is enabled, all non-essential animations must be removed or reduced to 0.

---

## 7. Accessibility

- Text-to-background contrast ratio >= 4.5:1 (body text), >= 3:1 (large text / UI controls).
- Interactive elements must have a visible focus state (`outline` or `ring`); do not use `outline: none` without a replacement.
- Icon buttons must have `aria-label` or an accessible name.
- Decorative icons use `aria-hidden="true"`.
- Form controls must be associated with `<label>` or `aria-labelledby`.
- Color must not be the sole information carrier (states need text labels).

---

## 8. Required States

### General Pages

Every new page must cover at minimum:

- **Loading** — skeleton screen or loading indicator
- **Empty** — no-data guidance (icon + message + suggested action)
- **Error** — request failure (error message + retry entry)
- **Success** — action completion feedback
- **Disabled** — non-interactive state
- **Network retry** — offline or timeout recovery

### Business Flow Pages

Review, publish, upload, and credential flows must also cover:

- Pending submission / Pending confirmation / Under review / Approved / Rejected / Resubmission

---

## 9. Design Assets

Module design asset directory:

```text
docs/design/<module-name>/
├── ui-spec.md      <- Module interaction and state spec
└── images/         <- Reference images
```

**Implementation rules**:

- Check the corresponding module directory before implementation.
- Reference images provide visual direction; implement with real components and maintainable CSS.
- Do not sacrifice responsiveness or accessibility for pixel-perfect reproduction.
- When reference images conflict with `ui-spec.md`, follow `ui-spec.md` and document the discrepancy in the PR.
- When reference images lack certain states, fill in from this file (section 8) and existing project patterns.

### Reference Image Fidelity

Reference images are the primary basis for visual reproduction; `ui-spec.md` is the primary basis for interactions, states, and business rules. When implementing a specific page:

- Visual reproduction should prioritize the layout proportions, visual hierarchy, key spacing, primary action placement, content density, color tendencies, and key visual features shown in module images.
- Interactions, states, business rules, and breakpoint behaviors follow the module `ui-spec.md`.
- This file provides global tokens, component defaults, responsive baselines, and accessibility requirements.
- This file must not override page structure and visual hierarchy clearly expressed in reference images.
- When reference images and this file have detail-level differences, reproduce the reference image; this file fills in tokens, states, responsive, and accessibility rules not defined by the reference image.
- Do not break the core look-and-feel of reference images to apply global tokens; use the closest `--sy-*` token or document the difference in the module `ui-spec.md`.
- Do not port mobile reference image patterns to desktop unless the module `ui-spec.md` explicitly requires it.
- Do not sacrifice accessibility, touch targets, responsive stability, or content readability for 1:1 reproduction; these baselines take precedence over visual details.

