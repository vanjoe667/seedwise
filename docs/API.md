# Seedwise API Reference

## Table of Contents

- [Configuration](#configuration)
- [Seed File API](#seed-file-api)
- [Programmatic API](#programmatic-api)
- [CLI Reference](#cli-reference)
- [Types](#types)

---

## Configuration

### seedwise.config.js

The main configuration file. Place in your project root.

```javascript
// seedwise.config.js
module.exports = {
  /**
   * ORM adapter to use
   * @type {'knex' | 'prisma' | 'sequelize' | 'drizzle'}
   * @default 'knex'
   */
  adapter: 'knex',

  /**
   * Path to ORM config file (knexfile, prisma schema, etc.)
   * @type {string}
   * @default './knexfile.js'
   */
  connection: './knexfile.js',

  /**
   * Directory containing seed files
   * @type {string}
   * @default './seeds'
   */
  seedsDir: './seeds',

  /**
   * Name of the history tracking table
   * @type {string}
   * @default '_seedwise_history'
   */
  historyTable: '_seedwise_history',

  /**
   * Name of the lock table
   * @type {string}
   * @default '_seedwise_lock'
   */
  lockTable: '_seedwise_lock',

  /**
   * Default timeout for seed execution (ms)
   * @type {number}
   * @default 30000
   */
  timeout: 30000,

  /**
   * Lock timeout - force release if held longer (ms)
   * @type {number}
   * @default 60000
   */
  lockTimeout: 60000,

  /**
   * File extensions to scan for seeds
   * @type {string[]}
   * @default ['.js', '.ts']
   */
  extensions: ['.js', '.ts'],

  /**
   * How to sort seeds
   * @type {'filename' | 'dependency'}
   * @default 'filename'
   */
  sortBy: 'filename',

  /**
   * Environments where seeding is allowed
   * Leave empty to allow all
   * @type {string[]}
   * @default []
   */
  allowedEnvironments: [],

  /**
   * Enable verbose logging
   * @type {boolean}
   * @default false
   */
  verbose: false,
};
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Current environment | `'development'` |
| `SEEDWISE_CONFIG` | Custom config file path | `'./seedwise.config.js'` |
| `SEEDWISE_DEBUG` | Enable debug logging | `false` |

---

## Seed File API

### Basic Structure

```typescript
// seeds/001_example.ts
import { SeedConfig } from '@seedwise/core';

/**
 * Seed configuration (optional)
 */
export const config: SeedConfig = {
  mode: 'once',
};

/**
 * The seed function (required)
 * @param connection - Database connection (Knex instance, Prisma client, etc.)
 */
export async function seed(connection: any): Promise<void> {
  // Your seeding logic
}
```

### SeedConfig Options

```typescript
interface SeedConfig {
  /**
   * Run mode
   * - 'once': Run one time ever (default)
   * - 'always': Run on every `seedwise run`
   * - 'changed': Re-run if file checksum changed
   * - 'manual': Only run with --force or --name flag
   * @default 'once'
   */
  mode?: 'once' | 'always' | 'changed' | 'manual';

  /**
   * Environments where this seed should run
   * If specified, seed only runs when NODE_ENV matches
   * @example ['development', 'staging']
   */
  environments?: string[];

  /**
   * Environments where this seed should NOT run
   * Mutually exclusive with `environments`
   * @example ['production']
   */
  excludeEnvironments?: string[];

  /**
   * Tags for filtering with --tag flag
   * @example ['auth', 'critical']
   */
  tags?: string[];

  /**
   * Seeds that must run before this one
   * Use the seed name (filename without extension)
   * @example ['001_roles', '002_permissions']
   */
  dependsOn?: string[];

  /**
   * Whether to wrap execution in a transaction
   * @default true
   */
  transaction?: boolean;

  /**
   * Execution timeout in milliseconds
   * Overrides the global timeout
   * @default 30000
   */
  timeout?: number;

  /**
   * Marks seed as idempotent (informational flag)
   * Indicates the seed uses upserts and is safe to re-run
   * @default false
   */
  idempotent?: boolean;

  /**
   * Human-readable description
   * Shown in `seedwise status` output
   */
  description?: string;
}
```

### Example Seeds

#### Once Mode (Default)

```typescript
// seeds/001_admin_user.ts
export const config = {
  mode: 'once',
  description: 'Create the initial admin user',
};

export async function seed(knex) {
  await knex('users').insert({
    email: 'admin@example.com',
    password_hash: '$2b$10$...',
    role: 'admin',
  });
}
```

#### Always Mode

```typescript
// seeds/002_sync_countries.ts
export const config = {
  mode: 'always',
  description: 'Sync country reference data',
  idempotent: true,
};

export async function seed(knex) {
  const countries = await fetchCountries();
  
  for (const country of countries) {
    await knex('countries')
      .insert(country)
      .onConflict('code')
      .merge();
  }
}
```

#### Changed Mode

```typescript
// seeds/003_feature_flags.ts
export const config = {
  mode: 'changed',
  description: 'Feature flag configuration',
};

const FLAGS = {
  dark_mode: true,
  beta_features: false,
  new_checkout: true,
};

export async function seed(knex) {
  await knex('feature_flags').truncate();
  
  const rows = Object.entries(FLAGS).map(([key, enabled]) => ({
    key,
    enabled,
  }));
  
  await knex('feature_flags').insert(rows);
}
```

#### Environment-Specific

```typescript
// seeds/004_test_users.ts
export const config = {
  mode: 'once',
  environments: ['development', 'test'],
  description: 'Fake users for development',
};

export async function seed(knex) {
  await knex('users').insert([
    { email: 'test1@example.com', name: 'Test User 1' },
    { email: 'test2@example.com', name: 'Test User 2' },
  ]);
}
```

#### With Dependencies

```typescript
// seeds/005_user_roles.ts
export const config = {
  mode: 'once',
  dependsOn: ['001_admin_user', '003_roles'],
  description: 'Assign roles to users',
};

export async function seed(knex) {
  const admin = await knex('users').where('email', 'admin@example.com').first();
  const adminRole = await knex('roles').where('name', 'admin').first();
  
  await knex('user_roles').insert({
    user_id: admin.id,
    role_id: adminRole.id,
  });
}
```

#### Manual Mode

```typescript
// seeds/006_dangerous_cleanup.ts
export const config = {
  mode: 'manual',
  description: 'DANGER: Removes all orphaned records',
};

export async function seed(knex) {
  await knex('orphaned_records').delete();
}
```

---

## Programmatic API

### Seedwise Class

```typescript
import { Seedwise } from '@seedwise/core';
import { KnexAdapter } from '@seedwise/knex';
import knex from 'knex';

// Initialize
const db = knex({ /* config */ });
const adapter = new KnexAdapter(db);
const seedwise = new Seedwise({ adapter, seedsDir: './seeds' });
```

### Methods

#### `seedwise.run(options?)`

Execute seeds.

```typescript
interface RunOptions {
  /** Only run seeds with these tags */
  tags?: string[];
  
  /** Run specific seed by name */
  name?: string;
  
  /** Force re-run (ignore history) */
  force?: boolean;
  
  /** Don't actually run, just show what would run */
  dryRun?: boolean;
  
  /** Override NODE_ENV */
  environment?: string;
}

interface RunResult {
  /** Number of seeds executed */
  executed: number;
  
  /** Number of seeds skipped */
  skipped: number;
  
  /** Batch number for this run */
  batch: number;
  
  /** Individual seed results */
  results: SeedResult[];
}

const result = await seedwise.run();
const result = await seedwise.run({ tags: ['auth'] });
const result = await seedwise.run({ force: true, dryRun: true });
```

#### `seedwise.status()`

Get current status.

```typescript
interface StatusResult {
  /** Seeds that have been executed */
  history: SeedRecord[];
  
  /** Seeds that haven't run yet */
  pending: SeedFile[];
  
  /** Whether lock is currently held */
  isLocked: boolean;
}

const status = await seedwise.status();
console.log(`${status.pending.length} seeds pending`);
```

#### `seedwise.reset(name?)`

Clear seed history.

```typescript
// Reset specific seed
await seedwise.reset('001_admin_user');

// Reset all (returns seeds that were reset)
const resetSeeds = await seedwise.reset();
```

#### `seedwise.unlock()`

Force-release a stale lock.

```typescript
await seedwise.unlock();
```

#### `seedwise.create(name, options?)`

Create a new seed file.

```typescript
interface CreateOptions {
  mode?: 'once' | 'always' | 'changed' | 'manual';
  tags?: string[];
  template?: string;
}

await seedwise.create('user-roles', { mode: 'once', tags: ['auth'] });
// Creates: seeds/007_user_roles.ts
```

---

## CLI Reference

### `seedwise init`

Initialize Seedwise in your project.

```bash
seedwise init [options]

Options:
  --adapter <name>    ORM adapter (knex|prisma|sequelize|drizzle)
  --seeds-dir <path>  Seeds directory
  --force             Overwrite existing config
```

**Examples:**

```bash
npx seedwise init
npx seedwise init --adapter prisma
npx seedwise init --seeds-dir ./db/seeds
```

---

### `seedwise create`

Create a new seed file.

```bash
seedwise create <name> [options]

Arguments:
  name                Seed name (will be prefixed with number)

Options:
  --mode <mode>       Run mode (once|always|changed|manual)
  --tags <tags>       Comma-separated tags
  --deps <deps>       Comma-separated dependencies
  --no-transaction    Disable transaction wrapping
```

**Examples:**

```bash
npx seedwise create admin-user
npx seedwise create test-data --mode always --tags dev,test
npx seedwise create large-import --no-transaction
```

---

### `seedwise run`

Execute pending seeds.

```bash
seedwise run [options]

Options:
  --force             Re-run all seeds (ignore history)
  --tag <tag>         Only run seeds with this tag (repeatable)
  --name <name>       Run specific seed by name
  --env <env>         Override NODE_ENV
  --dry-run           Show what would run without executing
  --verbose           Detailed output
  --no-lock           Skip locking (dangerous)
```

**Examples:**

```bash
npx seedwise run
npx seedwise run --force
npx seedwise run --tag auth --tag critical
npx seedwise run --name 001_admin_user
npx seedwise run --env production --dry-run
```

**Output:**

```
🌱 Seedwise v1.0.0
Environment: development

Running seeds...
  ✓ 001_admin_user (once) — 23ms
  ✓ 002_default_roles (once) — 15ms
  ⊘ 003_test_users (skipped: env mismatch)
  ✓ 004_sync_countries (always) — 102ms

Done! 3 executed, 1 skipped.
```

---

### `seedwise status`

Show seed history and pending seeds.

```bash
seedwise status [options]

Options:
  --pending           Only show pending seeds
  --history           Only show history
  --json              Output as JSON
  --verbose           Show detailed info
```

**Examples:**

```bash
npx seedwise status
npx seedwise status --pending
npx seedwise status --json
```

**Output:**

```
🌱 Seedwise Status

Environment: development
Lock: free

┌─────────────────────────┬──────────┬─────────────┬──────────┬────────────────────┐
│ Name                    │ Mode     │ Status      │ Duration │ Executed           │
├─────────────────────────┼──────────┼─────────────┼──────────┼────────────────────┤
│ 001_admin_user          │ once     │ ✓ success   │ 23ms     │ 2024-01-15 10:23   │
│ 002_default_roles       │ once     │ ✓ success   │ 15ms     │ 2024-01-15 10:23   │
│ 003_sync_countries      │ always   │ ✓ success   │ 102ms    │ 2024-01-15 10:23   │
│ 004_new_feature         │ once     │ ◯ pending   │ —        │ —                  │
└─────────────────────────┴──────────┴─────────────┴──────────┴────────────────────┘

Summary: 3 executed, 1 pending
```

---

### `seedwise reset`

Clear seed history.

```bash
seedwise reset [options]

Options:
  --name <name>       Reset specific seed only
  --force             Skip confirmation prompt
```

**Examples:**

```bash
npx seedwise reset                    # Reset all (with confirmation)
npx seedwise reset --name 001_admin   # Reset specific seed
npx seedwise reset --force            # Skip confirmation
```

---

### `seedwise unlock`

Force-release a stale lock.

```bash
seedwise unlock
```

---

## Types

### Core Types

```typescript
// Seed file structure
interface SeedFile {
  name: string;           // Filename without extension
  path: string;           // Full file path
  config: SeedConfig;     // Parsed config
  seed: SeedFunction;     // The seed function
}

// Seed function signature
type SeedFunction = (connection: any) => Promise<void>;

// History record (stored in DB)
interface SeedRecord {
  id: number;
  name: string;
  batch: number;
  mode: string;
  environment: string;
  checksum: string;
  executed_at: Date;
  duration_ms: number;
  status: 'success' | 'failed' | 'skipped';
}

// Individual seed result
interface SeedResult {
  name: string;
  status: 'success' | 'failed' | 'skipped';
  duration?: number;
  error?: Error;
  reason?: string;  // Skip reason
}
```

### Adapter Interface

```typescript
interface SeedAdapter {
  ensureHistoryTable(): Promise<void>;
  getHistory(): Promise<SeedRecord[]>;
  hasRun(seedName: string): Promise<boolean>;
  getLastChecksum(seedName: string): Promise<string | null>;
  recordRun(record: Omit<SeedRecord, 'id' | 'executed_at'>): Promise<void>;
  deleteHistory(seedName: string): Promise<void>;
  clearHistory(): Promise<void>;
  acquireLock(): Promise<void>;
  releaseLock(): Promise<void>;
  forceReleaseLock(): Promise<void>;
  isLocked(): Promise<boolean>;
  withTransaction<T>(callback: (trx: any) => Promise<T>): Promise<T>;
  readonly connection: any;
  destroy(): Promise<void>;
}
```

---

## Error Codes

| Code | Description |
|------|-------------|
| `CONFIG_NOT_FOUND` | No seedwise.config.js found |
| `INVALID_CONFIG` | Config validation failed |
| `ADAPTER_NOT_FOUND` | Specified adapter package not installed |
| `LOCK_TIMEOUT` | Failed to acquire lock |
| `CIRCULAR_DEPENDENCY` | Seed dependency cycle detected |
| `SEED_NOT_FOUND` | Specified seed name doesn't exist |
| `SEED_EXECUTION_FAILED` | Seed threw an error |
| `SEED_TIMEOUT` | Seed exceeded timeout |
