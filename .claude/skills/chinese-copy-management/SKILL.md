---
name: chinese-copy-management
description: Chinese single-language copy management workflow for the ShiYou H5 frontend. Use when creating or modifying pages, components, forms, empty/error/loading states, accessibility labels, validation messages, or tests that add/change user-visible Chinese copy; use when checking for hardcoded Chinese literals and moving copy into the central copy entry.
---

# Chinese Copy Management

This project is Chinese single-language and does not use `next-intl`. User-visible copy must be centralized and context-aware.

## Sources

- Read `docs/conventions/copywriting.md` before substantial copy work.
- Use `src/content/copy.ts` as the current central copy entry.
- For module pages, compare against `docs/design/<module>/ui-spec.md` and `docs/product/requirements.md` when the task mentions a requirement or spec.

## Workflow

1. Identify every user-visible string affected by the change: headings, buttons, placeholders, helper text, errors, empty states, loading text, alt text, `aria-label`, Toast/Dialog text, and validation messages.
2. Put new or changed copy under `appCopy` in `src/content/copy.ts`, grouped by page or business context such as `homePage`, `authPage`, `rankingPage`, or a more specific nested object.
3. Use specific key names such as `emptyState`, `submitButton`, `phonePlaceholder`, or `retryAriaLabel`. Avoid vague keys like `title1`, `text`, `label`, or `desc`.
4. Use functions for dynamic copy, for example `(count: number) => \`${count} 条评论\``. Keep formatting decisions in the copy entry rather than duplicating string templates in components.
5. For copy that needs markup, split it into clear text parts or compose safe React nodes. Do not concatenate HTML strings.
6. Import `appCopy` in components and read copy through a local `copy` variable when it improves readability.
7. After deleting or renaming copy keys, search the repo for stale references.

## Hardcoded Chinese Check

When reviewing or editing source files, scan touched `.tsx`, `.ts`, `.jsx`, and `.js` files for Chinese literals. A useful search is:

```bash
rg "[\u4e00-\u9fff]" src --glob "*.tsx" --glob "*.ts" --glob "*.jsx" --glob "*.js"
```

Flag or move Chinese literals that are user-visible. Acceptable exceptions include:

- `src/content/copy.ts`
- tests asserting displayed copy
- mock data or domain sample data such as store names, university names, tags, and review content
- comments or documentation-like strings that are not rendered to users

## Verification

- For copy-only changes, inspect the diff and run the smallest relevant check.
- For component behavior changes, run `pnpm run check:types` and targeted tests if present.
- If the change is visual or state-driven, verify the page state that displays the new copy.
