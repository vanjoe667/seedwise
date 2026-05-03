# Seedwise Product Specification

## Overview

**Seedwise** is a smart database seeding tool that brings migration-style tracking to seeders. It solves the fundamental problem that most ORM seeders run every time with no history tracking.

---

## Problem Statement

### Current Pain Points

1. **No run-once tracking** — Seeders execute on every run, causing duplicate data
2. **No environment awareness** — Can't easily have dev-only or prod-only seeds
3. **No ordering guarantees** — Seed dependencies are manual and error-prone
4. **No concurrent protection** — Multiple CI jobs can seed simultaneously
5. **No visibility** — No history of what seeded, when, or how long it took

### Who Feels This Pain?

- Backend developers using Knex, Prisma, Sequelize, Drizzle
- Teams with shared databases (staging, dev)
- CI/CD pipelines that reset test databases
- Projects with complex seed dependencies

---

## Solution

Seedwise adds a tracking layer on top of existing ORM seeders:

```
[Your Seeders] → [Seedwise] → [History Table] → [Database]
```

### Core Value Props

1. **Run-once tracking** — Seeds only execute when they haven't before
2. **Multiple run modes** — `once`, `always`, `changed`, `manual`
3. **Environment filtering** — Control which seeds run where
4. **Dependency ordering** — Declare dependencies, we sort them
5. **Locking** — Prevent concurrent seeding
6. **History** — Full audit trail of seed execution

---

## Feature Set

### P0 — Must Have (MVP)

| Feature | Description |
|---------|-------------|
| History tracking | `_seedwise_history` table |
| Run-once mode | Default: only run if not in history |
| Always mode | Run every time |
| Lock mechanism | Prevent concurrent execution |
| CLI: run | Execute pending seeds |
| CLI: status | Show history and pending |
| CLI: reset | Clear history |
| Knex adapter | Full Knex/Objection support |

### P1 — Should Have (v1.1)

| Feature | Description |
|---------|-------------|
| Changed mode | Re-run if file checksum differs |
| Manual mode | Only with --force flag |
| Environment filtering | `environments: ['dev']` |
| Tags | Filter by tag: `--tag auth` |
| Dependencies | `dependsOn: ['001_roles']` |
| CLI: create | Generate seed file |
| CLI: init | Initialize project |
| Dry run | `--dry-run` flag |

### P2 — Nice to Have (v1.2+)

| Feature | Description |
|---------|-------------|
| Prisma adapter | Full Prisma support |
| Sequelize adapter | Full Sequelize support |
| Drizzle adapter | Full Drizzle support |
| Rollback | Undo seed with down() function |
| Hooks | beforeAll, afterAll, beforeEach |
| Parallel execution | Run independent seeds in parallel |
| JSON output | `--json` for CI integration |

---

## User Stories

### Developer: First Time Setup

```
As a developer joining a project,
I want to run all seeds once to set up my local database,
So I can start developing immediately.

Acceptance:
- `npx seedwise run` seeds the database
- Running again does NOT re-seed
- I see clear output of what ran
```

### Developer: Add New Seed

```
As a developer,
I want to add a new seed that only runs once,
So I can add reference data without affecting existing environments.

Acceptance:
- `npx seedwise create user-roles` generates a file
- New seed runs on next `seedwise run`
- Seed does NOT run on subsequent runs
```

### DevOps: CI Pipeline

```
As a DevOps engineer,
I want seeds to run safely in CI/CD,
So parallel jobs don't corrupt the database.

Acceptance:
- Lock prevents concurrent seeding
- Clear exit codes (0 = success, 1 = failure)
- `--dry-run` shows what would run
```

### Developer: Environment-Specific Seeds

```
As a developer,
I want some seeds to only run in development,
So I don't seed test data into production.

Acceptance:
- `environments: ['development']` restricts seed
- Seed is skipped in production with clear message
```

---

## Technical Decisions

### Architecture: Core + Adapters

**Decision:** Monorepo with `@seedwise/core` + per-ORM adapters

**Rationale:**
- Users only install what they need
- Clean peer dependencies
- Independent versioning
- Industry standard pattern

### Storage: Database Table

**Decision:** Track history in `_seedwise_history` table

**Rationale:**
- Source of truth IS the database
- Works across team, CI, environments
- No external state to sync

### Locking: Database Row Lock

**Decision:** Single-row `_seedwise_lock` table

**Rationale:**
- Simple, portable across databases
- Stale lock detection via timestamp
- No external dependencies (Redis, etc.)

### Checksum: SHA-256 of File Content

**Decision:** Hash seed file for `changed` mode

**Rationale:**
- Detects meaningful changes
- Fast to compute
- Standard algorithm

---

## Database Schema

### `_seedwise_history`

```sql
CREATE TABLE _seedwise_history (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  batch INTEGER NOT NULL,
  mode VARCHAR(50) NOT NULL,
  environment VARCHAR(50),
  checksum VARCHAR(64),
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  duration_ms INTEGER,
  status VARCHAR(20) NOT NULL
);

CREATE INDEX idx_seedwise_history_name ON _seedwise_history(name);
CREATE INDEX idx_seedwise_history_batch ON _seedwise_history(batch);
```

### `_seedwise_lock`

```sql
CREATE TABLE _seedwise_lock (
  index INTEGER PRIMARY KEY,
  is_locked INTEGER NOT NULL DEFAULT 0,
  locked_at TIMESTAMP,
  locked_by VARCHAR(255)
);

INSERT INTO _seedwise_lock (index, is_locked) VALUES (1, 0);
```

---

## CLI Interface

```
seedwise <command> [options]

Commands:
  init                    Initialize Seedwise in project
  create <name>           Create a new seed file
  run                     Execute pending seeds
  status                  Show seed status
  reset                   Clear seed history
  unlock                  Force-release lock

Global Options:
  --config <path>         Config file path
  --verbose               Verbose output
  --help                  Show help
  --version               Show version
```

---

## Success Metrics

### Adoption

- npm downloads per week
- GitHub stars
- Number of adapters in use

### Quality

- Test coverage > 80%
- Zero critical bugs in stable releases
- < 50ms overhead per seed

### Community

- Contributors
- Issues resolved
- Stack Overflow questions

---

## Competitive Analysis

| Tool | Tracking | Multi-ORM | Modes | Lock |
|------|----------|-----------|-------|------|
| Knex seed:run | ❌ | Knex only | ❌ | ❌ |
| Prisma seed | ❌ | Prisma only | ❌ | ❌ |
| Laravel Seeder | ❌ | Eloquent | ❌ | ❌ |
| **Seedwise** | ✅ | ✅ | ✅ | ✅ |

---

## Roadmap

### Phase 1: MVP (Week 1)

- [x] Project setup, monorepo
- [ ] Core: config, discovery, runner
- [ ] Core: CLI (run, status, reset)
- [ ] Knex adapter
- [ ] Basic tests
- [ ] Documentation
- [ ] Publish to npm

### Phase 2: Features (Week 2-3)

- [ ] Changed mode (checksum)
- [ ] Manual mode
- [ ] Environment filtering
- [ ] Tags
- [ ] Dependencies
- [ ] CLI: init, create
- [ ] Dry run

### Phase 3: Adapters (Week 4-6)

- [ ] Prisma adapter
- [ ] Sequelize adapter
- [ ] Drizzle adapter

### Phase 4: Polish (Week 7-8)

- [ ] Documentation site
- [ ] Examples repository
- [ ] Blog post / launch
- [ ] Community feedback

---

## Open Questions

1. **Rollback support?** — Should seeds have a `down()` function?
2. **Parallel execution?** — Should independent seeds run in parallel?
3. **Seed versioning?** — Should we support multiple versions of the same seed?
4. **Cloud dashboard?** — Future SaaS opportunity?

---

## References

- [Knex Migrations](https://knexjs.org/guide/migrations.html)
- [Laravel Seeding](https://laravel.com/docs/seeding)
- [Prisma Seeding](https://www.prisma.io/docs/guides/migrate/seed-database)
