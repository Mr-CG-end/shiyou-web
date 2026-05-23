# AGENTS

This repository is the frontend workspace for ShiYou. It is responsible only for the user-facing H5/Web UI and frontend engineering implementation.

## Read These First

- `docs/README.md`: documentation structure and the responsibility of each document category.
- `docs/product/requirements.md`: source of product requirements and acceptance boundaries.
- `docs/product/frontend-scope.md`: frontend responsibilities, non-responsibilities, and API collaboration boundaries for this repository.
- `docs/conventions/`: project conventions, coding standards, testing standards, and collaboration rules. Add or update conventions here first.

## Repository Scope

- This repository only implements the ShiYou user-facing H5/Web pages, interactions, styles, Chinese copy, frontend state, and API integration contracts or mocks for college students around all universities in Xinxiang.
- This repository does not implement the admin console, backend services, databases, Drizzle/ORM/migrations, RBAC, server-side authorization checks, SMS/email sending, file storage, review tasks, or ranking calculation tasks.
- This repository does not use Clerk, Arcjet, Sentry, or next-intl multilingual support. Frontend authentication only integrates with the in-house phone verification code / password login APIs.
- Requirements involving the admin console, backend, database, or permission system should only be represented on the frontend through page navigation, API contracts, error states, empty states, or mock data.

## Working Rules

- Prefer clarity and consistency over showing off. Make only the smallest change directly relevant to the current task.
- Respect the existing project structure, TypeScript style, ESLint configuration, Tailwind v4 utilities, and shared component usage.
- Do not hardcode scattered user-facing copy. Single-language Chinese copy should be centrally managed with context-aware keys or constants.
- Do not read `process.env` directly. Use the existing environment variable validation entry point.
- When verification is needed, use only these scripts: `pnpm run build-local`, `pnpm run lint`, `pnpm run check:types`, `pnpm run check:deps`, `pnpm run test`, `pnpm run test:e2e`.
- Git branch, commit, and merge rules are defined in `docs/conventions/git.md`. When committing, use `<type>(<模块名>): <描述>`.

## Tech Stack & Quality Constraints

- **React 19 & Compiler**: We use Next.js App Router with React Compiler enabled for production builds. Do not add `useMemo`, `useCallback`, or `memo` boilerplate by default; only use manual memoization when the codebase has a concrete need for it.
- **Strict Linting & Dead Code Avoidance**: This project enforces strict quality checks using `oxlint`, `ultracite`, and `knip`. Unused exports, implicit `any`, and orphaned dependencies will break the build.
- **UI Architecture**: We use `antd-mobile` and Tailwind CSS v4. Since this uses the Next.js App Router, ensure `antd-mobile` layout components correctly specify `'use client'` where interactions are necessary, and follow the established [AntdMobileReact19Patch](src/components/providers/AntdMobileReact19Patch.tsx) patterns.

## Agent Execution Discipline

When modifying code or project documentation, follow these Karpathy-style coding principles:

- Think before acting: state assumptions first when they may affect the result. If the request has multiple reasonable interpretations, clarify or explain the tradeoff before editing.
- Simplicity first: solve the task with the smallest sufficient approach. Do not add speculative features, future extension points, or one-off abstractions.
- Make surgical changes: every changed line should trace back to the current request. Do not refactor, reorder formatting, rename, or delete adjacent code unless necessary.
- Only clean up issues you caused: remove imports, variables, files, or docs made unnecessary by this change. Mention unrelated existing dead code instead of deleting it without permission.
- Execute toward verifiable goals: turn non-trivial tasks into verifiable goals, choose the lowest-cost check that proves the change works, and clearly state any verification gap.
- Use judgment for simple tasks: obvious typo fixes or one-line documentation changes do not need excessive process.
