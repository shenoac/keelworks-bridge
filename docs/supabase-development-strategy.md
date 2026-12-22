# Proposal: Reproducible Supabase Development Environment

**Related issue:** [#13 — Supabase backup and development environment strategy](https://github.com/shenoac/keelworks-bridge/issues/13)  
**Scope:** Technical proposal only. No database, migration, workflow, or infrastructure changes.

## Summary

KeelWorks Bridge should support a reproducible, isolated development database without requiring contributors to access the shared or production Supabase project. I recommend documenting and validating the existing schema first, then adding a reviewed baseline migration and local-only synthetic seed data, followed by a pull-request validation workflow. This should be incremental, with no changes to existing production migration history.

## Observations from the repository snapshot

- The repository contains four SQL migrations, dated **2026-10-28**, **2026-11-04**, **2026-11-12**, and **2026-11-13**.
- The earliest included migration begins with `ALTER TABLE public.developers`, and later statements reference `public.project_assignments`, `public.projects`, and `public.requests`. No `CREATE TABLE` definitions for these relations are present in the checked-in migrations. Consequently, the committed migrations **cannot independently bootstrap an empty database**.
- `HANDOFF.md` refers to `20261020000000_update_developers_and_developer_overview.sql`, which is absent from the supplied snapshot. This should be investigated before any baseline is designed; documentation is not evidence that the migration was applied to production.
- The `2026-10-28` migration creates `public.developer_overview`, based on existing tables. The `2026-11-12` migration adds columns to that view. Any baseline must account for these dependencies and view-column compatibility.
- `.github/workflows/supabase-migrations.yml` runs `supabase db push --remote --yes` on relevant pushes to `main` and via manual dispatch, using production secrets. It is **not** a safe place to experiment with a schema baseline.
- No `supabase/config.toml`, `supabase/seed.sql`, or separate pull-request migration-validation workflow is included in the snapshot.
- `.env.example` includes public Supabase settings and a server-side service-role key placeholder. Development instructions should distinguish local credentials from remote credentials and never commit actual secrets.

These findings are based on the supplied repository archive, not on inspection of the live production database. The actual remote schema, applied migration history, policies, grants, triggers, and storage configuration remain to be confirmed by an authorized maintainer.

## Options and trade-offs

| Option | Benefits | Limitations / risks | Recommendation |
|---|---|---|---|
| **A. Local Supabase CLI + Docker** | Isolated per developer; repeatable resets; no remote production access; realistic Supabase services | Requires Docker resources; existing migrations lack a baseline; local OAuth behavior may differ | **Primary development path** after schema reconstruction |
| **B. Separate hosted Supabase development project** | Accessible to contributors unable to run Docker; useful for shared integration testing | Free-tier limits; shared state can drift; needs separate credentials, access controls and cleanup | **Optional fallback**, not a production clone |
| **C. Continue using the shared database** | Minimal initial setup | Shared-state collisions, risk to real data, limited repeatability | **Avoid for routine development** |

## Proposed phased implementation

### Phase 1: Audit and establish a reviewed schema baseline

1. With maintainer approval, inventory the **schema only** from the authoritative database or trusted schema export: tables, types, constraints, indexes, functions, triggers, views, RLS policies, grants, and relevant extensions. Do not export personal data or secrets.
2. Compare the schema with the four committed migrations and the missing 2026-10-20 migration referenced in `HANDOFF.md`.
3. Agree on a migration-history reconciliation strategy **before committing a baseline**. An ordinary new migration added after existing migrations will not fix empty-database bootstrapping, because earlier `ALTER TABLE` statements would fail first. Do not silently edit or renumber migrations that may already be applied remotely.
4. Have maintainers review how to introduce the baseline for fresh installations while preserving the remote migration history. Verify the plan on a disposable database first.

**Acceptance criterion:** A clean, disposable local database can apply the approved migration sequence from scratch, without relying on production data.

### Phase 2: Document an isolated local setup

1. Add reviewed `supabase/config.toml` settings and a developer setup guide.
2. Document how to start the local stack and reset **only the local database**, with explicit warnings against remote reset/link/push commands.
3. Use local CLI-generated URL and keys for `.env.local`; keep service-role credentials server-side and out of Git.
4. Provide troubleshooting for Docker resource constraints and local auth differences.

**Acceptance criterion:** A new contributor can reproduce the local schema using only documented steps and non-production credentials.

### Phase 3: Synthetic test data

1. Add a local-only `supabase/seed.sql` with fictional projects, developers, requests and assignments, respecting actual constraints and foreign keys.
2. Avoid real names, emails, tokens, production dumps, and customer information.
3. Where authentication is needed, use supported local testing mechanisms rather than copying production auth users.

**Acceptance criterion:** Seeded sample workflows can be exercised without exposing or depending on live records.

### Phase 4: CI validation (separate follow-up issue)

1. Introduce a pull-request workflow that starts a disposable local Supabase instance and verifies a clean migration application.
2. Pin action and CLI versions; limit permissions and avoid production secrets.
3. Keep the existing production migration workflow unchanged until the team has reviewed deployment safety and rollback procedures.

**Acceptance criterion:** A migration PR fails clearly when the local schema cannot be rebuilt; CI cannot reach the production project.

## Backup and recovery considerations (related issue scope)

Backup policy should be evaluated separately from local-development bootstrapping. Compare the available Supabase plan capabilities with scheduled PostgreSQL logical exports, encryption, access restrictions, retention, and periodic restore drills. A PostgreSQL dump alone does not necessarily capture Supabase Storage objects, external secrets, or all service settings. Never restore a production backup into a contributor-accessible environment without an approved data-protection procedure.

## Risks and open questions for maintainers

1. What is the authoritative schema source, and can a sanitized **schema-only** export be shared?
2. Was the 2026-10-20 migration applied, removed, or replaced? Are there other historical migrations missing from Git?
3. Which RLS policies, grants, functions, triggers, and auth dependencies must be preserved?
4. Are local Google OAuth and administrator-only flows required for initial testing, or can these be tested separately?
5. Which Supabase CLI and Docker versions should the team standardize on?
6. Who can approve a baseline/migration-history change, and what is the rollback plan?

## Suggested next small issue

**Title:** Audit missing Supabase schema baseline and document local bootstrap prerequisites.

**Deliverable:** An approved schema inventory and documented reconciliation plan, without changes to the shared/production database. Follow-on implementation should be scoped and reviewed separately.

---

*This document is a proposal based on repository inspection; no database restoration, schema reset, or live Supabase connection was performed.*
