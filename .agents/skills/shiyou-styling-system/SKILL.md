---
name: shiyou-styling-system
description: Styling workflow for the ShiYou H5 frontend. Enforces Tailwind CSS v4 CSS-first patterns, safe antd-mobile customization via CSS variables, and use of ShiYou design tokens. Use this skill whenever generating or modifying UI components, Tailwind classes, CSS, layout styling, design tokens, or antd-mobile visual customization.
---

# ShiYou Styling System Guidelines

This project follows a strict set of styling rules tailored to a Next.js 16 + React 19 + Tailwind v4 + antd-mobile tech stack. When writing or modifying styles, you MUST adhere to the following principles.

## 1. Tailwind CSS v4 Paradigm (NO Config Files)
- **No `tailwind.config.js`**: Tailwind v4 is entirely CSS-driven. We DO NOT use JavaScript/TypeScript configuration files for Tailwind.
- **Variable Injection**: All custom theme extensions and design tokens are managed using the `@theme` directive in `src/styles/global.css`.
- **Modern Syntax**: Rely on modern Tailwind v4 utilities. Do not invent v3 legacy configurations or arbitrary values unnecessarily.

## 2. Bridging Tailwind with `antd-mobile`
- **Avoid `!important` Hacks**: DO NOT force-override `antd-mobile` internal classes unconditionally using Tailwind's `!` modifier (e.g., `!bg-red-500`). This breaks component encapsulation.
- **Use CSS Variables**: To customize `antd-mobile` components, override their officially supported CSS variables (e.g., `--adm-color-primary`, `--adm-radius-m`, or component-scoped variables such as `--adm-button-border-radius`) either inline via the `style` prop as React CSSProperties, or mapped to our Tailwind tokens.
- **Client Component Requirement**: Remember that `antd-mobile` components involving interactions require the `'use client'` directive at the top of the file.

## 3. Design Sources and Tokens
- **Source Priority**: For page-specific work, follow `docs/design/<module>/ui-spec.md` for structure, interactions, states, and business rules; follow `docs/design/<module>/images/` for visual direction. Use `DESIGN.md` for global visual tokens and defaults.
- **Existing Assets First**: Before adding new imagery or illustrative assets, check the module design assets under `docs/design/<module>/images/` and reusable runtime assets under `public/assets/`.
- **No Magic Numbers / Colors**: NEVER invent random hex colors (e.g., `#3498db`) or arbitrary spacing in the UI. Map UI styles to project tokens such as `bg-sy-primary`, `text-sy-text`, `border-sy-border`, `rounded-sy-lg`, and `shadow-sy-md`. Use `--adm-*` variables only when customizing antd-mobile component variables.
- **Check Before Write**: If you don't know the exact token for "brand red" or "warning text", read `DESIGN.md` and `src/styles/global.css` first.
- **Mobile-First App**: This is an H5 app (Mobile Web). Always assume a mobile viewport first. Use standard constraints (e.g., `max-w-md mx-auto`) for desktop viewing fallbacks.

## Development Workflow
When asked to create or modify a UI component:
1. Check the relevant module `ui-spec.md` and reference images when the task targets a specific page or flow.
2. Review `DESIGN.md` for global design tokens and visual rules.
3. Review `src/styles/global.css` to see available exported Tailwind v4 theme variables.
4. Reuse existing image assets when they fit the requirement.
5. Write layout constraints using standard Tailwind v4.
6. Style `antd-mobile` items using their semantic CSS variables instead of breaking their DOM structure.
