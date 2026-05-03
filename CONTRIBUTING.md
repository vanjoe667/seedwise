# Contributing to Seedwise

First off, thank you for considering contributing to Seedwise! 🎉

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Project Structure](#project-structure)
- [Making Changes](#making-changes)
- [Testing](#testing)
- [Submitting a Pull Request](#submitting-a-pull-request)
- [Style Guide](#style-guide)
- [Adding a New Adapter](#adding-a-new-adapter)

---

## Code of Conduct

By participating in this project, you agree to maintain a welcoming, inclusive environment. Be respectful, constructive, and patient with others.

---

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm 8+
- PostgreSQL (for integration tests)

### Quick Start

```bash
# Fork and clone the repo
git clone https://github.com/YOUR_USERNAME/seedwise.git
cd seedwise

# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test
```

---

## Development Setup

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Test Database

```bash
# Create a test database
createdb seedwise_test

# Set environment variable
export TEST_DATABASE_URL="postgresql://localhost/seedwise_test"
```

### 3. Build

```bash
# Build all packages
pnpm build

# Build specific package
pnpm --filter @seedwise/core build

# Watch mode
pnpm --filter @seedwise/core dev
```

### 4. Run Tests

```bash
# All tests
pnpm test

# Specific package
pnpm --filter @seedwise/core test

# Watch mode
pnpm --filter @seedwise/core test:watch

# Coverage
pnpm test:coverage
```

---

## Project Structure

```
seedwise/
├── packages/
│   ├── core/                 # @seedwise/core
│   │   ├── src/
│   │   │   ├── cli/          # CLI commands
│   │   │   ├── config/       # Config loading
│   │   │   ├── discovery/    # Seed file discovery
│   │   │   ├── engine/       # Execution engine
│   │   │   ├── adapter/      # Adapter interface
│   │   │   ├── utils/        # Utilities
│   │   │   └── types/        # TypeScript types
│   │   ├── tests/
│   │   └── package.json
│   │
│   ├── knex/                 # @seedwise/knex
│   │   ├── src/
│   │   ├── tests/
│   │   └── package.json
│   │
│   └── [other adapters]/
│
├── docs/                     # Documentation
├── examples/                 # Example projects
├── scripts/                  # Build/release scripts
├── package.json              # Workspace root
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## Making Changes

### Branching

```bash
# Create a feature branch
git checkout -b feature/my-feature

# Or for bug fixes
git checkout -b fix/bug-description
```

### Commit Messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add Prisma adapter support
fix: resolve lock timeout on slow connections
docs: update API reference for run options
test: add integration tests for changed mode
chore: update dependencies
refactor: simplify dependency sorting logic
```

### Development Workflow

1. Make your changes
2. Add/update tests
3. Run `pnpm lint` and fix any issues
4. Run `pnpm test` to ensure all tests pass
5. Update documentation if needed
6. Commit with a descriptive message

---

## Testing

### Unit Tests

```typescript
// packages/core/tests/unit/discovery/finder.test.ts
import { describe, it, expect } from 'vitest';
import { discoverSeeds } from '../../../src/discovery/finder';

describe('discoverSeeds', () => {
  it('should find all seed files in directory', async () => {
    const seeds = await discoverSeeds('./fixtures/seeds', ['.ts', '.js']);
    expect(seeds).toHaveLength(3);
    expect(seeds[0].name).toBe('001_basic');
  });
});
```

### Integration Tests

```typescript
// packages/knex/tests/integration/adapter.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import knex from 'knex';
import { KnexAdapter } from '../../src/adapter';

describe('KnexAdapter', () => {
  let db: knex.Knex;
  let adapter: KnexAdapter;

  beforeEach(async () => {
    db = knex({ client: 'pg', connection: process.env.TEST_DATABASE_URL });
    adapter = new KnexAdapter(db);
    await adapter.ensureHistoryTable();
  });

  afterEach(async () => {
    await db.schema.dropTableIfExists('_seedwise_history');
    await db.schema.dropTableIfExists('_seedwise_lock');
    await db.destroy();
  });

  it('should record seed execution', async () => {
    await adapter.recordRun({
      name: '001_test',
      batch: 1,
      mode: 'once',
      environment: 'test',
      checksum: 'abc123',
      duration_ms: 100,
      status: 'success',
    });

    expect(await adapter.hasRun('001_test')).toBe(true);
  });
});
```

### Running Specific Tests

```bash
# Run a specific test file
pnpm --filter @seedwise/core test -- finder.test.ts

# Run tests matching a pattern
pnpm --filter @seedwise/core test -- -t "should find"
```

---

## Submitting a Pull Request

### Before Submitting

- [ ] All tests pass (`pnpm test`)
- [ ] Linting passes (`pnpm lint`)
- [ ] Types check (`pnpm typecheck`)
- [ ] Documentation updated (if applicable)
- [ ] CHANGELOG updated (for significant changes)

### PR Template

```markdown
## Description

Brief description of changes.

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing

Describe how you tested these changes.

## Checklist

- [ ] Tests added/updated
- [ ] Documentation updated
- [ ] CHANGELOG updated
```

### Review Process

1. Submit your PR
2. CI will run tests automatically
3. A maintainer will review your changes
4. Address any feedback
5. Once approved, your PR will be merged

---

## Style Guide

### TypeScript

```typescript
// Use explicit return types
function getName(): string {
  return 'seedwise';
}

// Use interfaces for objects
interface SeedOptions {
  force?: boolean;
  dryRun?: boolean;
}

// Prefer const assertions
const MODES = ['once', 'always', 'changed', 'manual'] as const;
type Mode = typeof MODES[number];
```

### Naming Conventions

```typescript
// Classes: PascalCase
class SeedRunner {}

// Functions/methods: camelCase
function runSeeds() {}

// Constants: UPPER_SNAKE_CASE
const MAX_RETRIES = 3;

// Files: kebab-case
// seed-runner.ts, knex-adapter.ts
```

### Error Handling

```typescript
// Use custom errors
import { SeedwiseError } from '../utils/errors';

throw new SeedwiseError('Seed not found', 'SEED_NOT_FOUND');

// Always include error codes
class LockTimeoutError extends SeedwiseError {
  constructor() {
    super('Failed to acquire lock', 'LOCK_TIMEOUT');
  }
}
```

---

## Adding a New Adapter

Want to add support for a new ORM? Here's how:

### 1. Create Package Structure

```bash
mkdir -p packages/myorm/src
cd packages/myorm
```

### 2. Create package.json

```json
{
  "name": "@seedwise/myorm",
  "version": "1.0.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "peerDependencies": {
    "@seedwise/core": "^1.0.0",
    "myorm": "^5.0.0"
  },
  "devDependencies": {
    "@seedwise/core": "workspace:*"
  }
}
```

### 3. Implement the Adapter

```typescript
// packages/myorm/src/adapter.ts
import { SeedAdapter, SeedRecord } from '@seedwise/core';
import { MyORM } from 'myorm';

export class MyORMAdapter implements SeedAdapter {
  private client: MyORM;
  private historyTable: string;
  private lockTable: string;

  constructor(client: MyORM, options?: { historyTable?: string; lockTable?: string }) {
    this.client = client;
    this.historyTable = options?.historyTable || '_seedwise_history';
    this.lockTable = options?.lockTable || '_seedwise_lock';
  }

  get connection() {
    return this.client;
  }

  async ensureHistoryTable(): Promise<void> {
    // Create tables using your ORM's API
  }

  async getHistory(): Promise<SeedRecord[]> {
    // Query history table
  }

  async hasRun(seedName: string): Promise<boolean> {
    // Check if seed has run
  }

  // ... implement all interface methods
}
```

### 4. Export Public API

```typescript
// packages/myorm/src/index.ts
export { MyORMAdapter } from './adapter';
```

### 5. Add Tests

```typescript
// packages/myorm/tests/adapter.test.ts
describe('MyORMAdapter', () => {
  // Test all interface methods
});
```

### 6. Update Documentation

- Add to README.md installation section
- Add adapter-specific docs to docs/adapters/

### 7. Submit PR

Include:
- Full adapter implementation
- Tests with >80% coverage
- Documentation
- Example in examples/ directory

---

## Questions?

- Open an issue for bugs or feature requests
- Start a discussion for questions
- Tag maintainers for urgent issues

Thank you for contributing! 🙏
