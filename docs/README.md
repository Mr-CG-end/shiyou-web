---
title: Docs structure
status: active
owner: engineering
scope: conventions
updated: 2026-05-06
---

# Docs structure

This directory separates project knowledge by stability and purpose, so humans and AI agents can find the right source of truth quickly.

## Writing rules

- Keep each document focused and reasonably short.
- If a document grows too large or mixes multiple topics, split it by domain, flow, page, or decision.
- Prefer indexes that link to smaller files over one large catch-all document.
- Long imported references may stay in `reference/`, but stable project rules should be summarized into shorter documents.
- Key documents should start with YAML front matter containing `title`, `status`, `owner`, `scope`, and `updated`.

## Metadata

Use this lightweight front matter for stable project documents:

```yaml
---
title: Document title
status: active | draft | legacy
owner: frontend | product | design | engineering
scope: architecture | product | design | conventions | reference
updated: YYYY-MM-DD
---
```

`active` means the document is current guidance, `draft` means it is not final, and `legacy` means historical reference only.

## Layers

### `architecture/`

Stable technical structure.

Use this for long-lived frontend system decisions, module boundaries, routing, self-built phone verification/password authentication integration points, API contracts, rendering strategy, and technical architecture records.

Do not put temporary implementation plans, backend/database design, or external reference notes here.

### `conventions/`

Project working rules.

Use this for coding conventions, naming rules, commit rules, testing rules, documentation rules, and project-specific AI collaboration guidance.

Do not duplicate rules from `AGENTS.md` unless the document adds project-specific detail.

### `design/`

Product and interface design.

Use this for user flows, page structure, interaction design, visual direction, wireframe notes, and prototype explanations.

Do not put backend architecture or raw product requirements here unless they directly describe a user flow or screen.

### `plans/`

Execution plans.

Use this for milestone plans, implementation breakdowns, migration plans, task records, and rollout notes.

Plans may become outdated. When a plan is completed or replaced, mark its status clearly instead of treating it as stable truth.

### `product/`

Product source of truth.

Use this for PRDs, requirements, business rules, user roles, permissions from a product perspective, and acceptance criteria.

This layer describes what the product should do, not how the code is implemented.

For this repository, product documents must be read through the frontend scope boundary: backend, admin, database, RBAC, Drizzle/ORM/migrations, Clerk, Arcjet, Sentry, and next-intl multilingual requirements may exist in references or legacy documents, but they are not implemented in this frontend workspace.

### `reference/`

External or inherited reference material.

Use this for imported references, third-party documentation summaries, competitor research, and examples.

Reference documents are not automatically project decisions. If a reference becomes a project decision, move or summarize it into the appropriate stable layer.

## Current files

- `architecture/frontend-architecture.md`: Current frontend architecture, route conventions, module boundaries, and authentication strategy.
- `architecture/auth-login-register-code-guide.md`: Login/register module code guide, covering route entry, component tree, form state, mock APIs, session storage, and redirect flow.
- `product/requirements.md`: ShiYou product requirements and acceptance boundaries.
- `product/frontend-scope.md`: Current frontend repository scope, non-scope, and API contract boundary.
- `product/technical-design.md`: Older full-stack/front-end design reference; backend, admin, database, and RBAC sections are not current implementation scope.
- `design/README.md`: Frontend design document index.
- `design/auth-login-register/auth-flow.md`: Frontend login/register user flow based on the uploaded reference image.
- `conventions/README.md`: Frontend project conventions index.
- `plans/auth-login-register-phase-plan.md`: Login/register module phase plan, current completion status, gaps, implementation phases, and acceptance checks.
- `plans/rankings-review-2026-05-16.md`: Ranking module static page review (2026-05-16), with gap list, risks, and prioritized fix queue (P0/P1/P2). Mark as `legacy` once the queue is cleared.
- `plans/review-detail-phase-plan.md`: Review detail module phase plan, covering current placeholder status, UI spec work, detail page, interactions, comments/replies, API integration, and H5 validation.
- `project-structure.md`: Root project structure and configuration file reference.

`plans/` and `reference/` are reserved layers. They may be empty when there is no active plan or imported reference to keep.
