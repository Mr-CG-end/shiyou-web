# Docs structure

This directory separates project knowledge by stability and purpose, so humans and AI agents can find the right source of truth quickly.

## Writing rules

- Keep each document focused and reasonably short.
- If a document grows too large or mixes multiple topics, split it by domain, flow, page, or decision.
- Prefer indexes that link to smaller files over one large catch-all document.
- Long imported references may stay in `reference/`, but stable project rules should be summarized into shorter documents.

## Layers

### `architecture/`

Stable technical structure.

Use this for long-lived frontend system decisions, module boundaries, routing, self-built phone verification/password authentication integration points, API contracts, rendering strategy, and technical architecture records.

Do not put temporary implementation plans, backend/database design, or external template notes here.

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

Use this for template project notes, third-party documentation summaries, competitor research, examples, and imported references.

Reference documents are not automatically project decisions. If a reference becomes a project decision, move or summarize it into the appropriate stable layer.

## Current files

- `product/requirements.md`: ShiYou product requirements and acceptance boundaries.
- `product/frontend-scope.md`: Current frontend repository scope, non-scope, and API contract boundary.
- `product/technical-design.md`: Older full-stack/front-end design reference; backend, admin, database, and RBAC sections are not current implementation scope.
- `design/README.md`: Frontend design document index.
- `design/auth-flow.md`: Frontend login/register user flow based on the uploaded reference image.
- `conventions/README.md`: Frontend project conventions index.
- `reference/template-architecture.md`: Architecture notes for the original template project.
