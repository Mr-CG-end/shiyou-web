---
name: shiyou-frontend-workflow
description: Repo workflow for shiyou-web — read before committing, creating branches, editing code, writing copy, or running scripts.
---

# ShiYou Frontend Workflow

Use when working in shiyou-web to ensure actions follow project conventions.

## Before editing code

1. Read `docs/conventions/coding.md` — TypeScript, React, module rules.
2. Read `docs/conventions/frontend.md` — page structure, component design, styling, accessibility.
3. Stay within project boundaries defined in `docs/product/frontend-scope.md`.
4. Do not add dependencies or abstractions not required by the current task.

## Before writing or changing user-facing copy

1. Read `docs/conventions/copywriting.md`.
2. All Chinese copy must be centrally managed — never hardcode scattered strings in components.

## Before Git operations

1. Read `docs/conventions/git.md`.
2. Check `git status` and current branch.
3. Do not commit, push, merge, rebase, or rewrite history unless explicitly asked.
4. Commit format: `<type>(<模块名>): <描述>`.

## Before running commands

1. Read `docs/conventions/commands.md`.
2. Only use allowed scripts: `pnpm run build-local`, `pnpm run lint`, `pnpm run check:types`, `pnpm run check:deps`, `pnpm run test`, `pnpm run test:e2e`.

## Before AI collaboration decisions

1. Read `docs/conventions/ai-collaboration.md`.
2. Follow the agent discipline rules in `AGENTS.md`.

## General principles

- Docs are the source of truth — this skill only navigates, never overrides.
- Minimal change per task. No speculative refactoring.
- Environment variables go through `Env.ts`, never read `process.env` directly.
