# Seedwise Architecture

## Overview

Seedwise follows a **core + adapters** architecture, enabling support for multiple ORMs while maintaining a single, consistent API.

```
┌─────────────────────────────────────────────────────────────┐
│                         CLI                                  │
│                    (seedwise run)                            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    @seedwise/core                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Config    │  │  Discovery  │  │   Run Engine        │  │
│  │   Loader    │  │  (find      │  │   (orchestration,   │  │
│  │             │  │   seeds)    │  │    execution)       │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Logger    │  │  Checksum   │  │   Adapter Interface │  │
│  │             │  │  Calculator │  │   (contract)        │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│ @seedwise/knex  │ │@seedwise/prisma │ │@seedwise/sequel │
│                 │ │                 │ │     elize       │
│  KnexAdapter    │ │  PrismaAdapter  │ │ SequelizeAdapter│
│  implements     │ │  implements     │ │  implements     │
│  SeedAdapter    │ │  SeedAdapter    │ │  SeedAdapter    │
└─────────────────┘ └─────────────────┘ └─────────────────┘
        │                   │                   │
        ▼                   ▼                   ▼
   ┌─────────┐        ┌─────────┐        ┌─────────┐
   │  Knex   │        │ Prisma  │        │Sequelize│
   │   DB    │        │   DB    │        │   DB    │
   └─────────┘        └─────────┘        └─────────┘
```

---

## Package Structure

```
seedwise/
├── packages/
│   ├── core/                    # @seedwise/core
│   │   ├── src/
│   │   │   ├── index.ts         # Public exports
│   │   │   ├── seedwise.ts      # Main Seedwise class
│   │   │   ├── config/
│   │   │   │   ├── loader.ts    # Config file loading
│   │   │   │   ├── schema.ts    # Config validation (Zod)
│   │   │   │   └── defaults.ts  # Default values
│   │   │   ├── discovery/
│   │   │   │   ├── finder.ts    # Find seed files
│   │   │   │   ├── parser.ts    # Parse seed config
│   │   │   │   └── sorter.ts    # Dependency sorting
│   │   │   ├── engine/
│   │   │   │   ├── runner.ts    # Execution orchestration
│   │   │   │   ├── executor.ts  # Single seed execution
│   │   │   │   └── lock.ts      # Lock management
│   │   │   ├── adapter/
│   │   │   │   └── interface.ts # SeedAdapter interface
│   │   │   ├── cli/
│   │   │   │   ├── index.ts     # CLI entry point
│   │   │   │   ├── commands/
│   │   │   │   │   ├── init.ts
│   │   │   │   │   ├── create.ts
│   │   │   │   │   ├── run.ts
│   │   │   │   │   ├── status.ts
│   │   │   │   │   ├── reset.ts
│   │   │   │   │   └── unlock.ts
│   │   │   │   └── output.ts    # Pretty printing
│   │   │   ├── utils/
│   │   │   │   ├── checksum.ts  # File hashing
│   │   │   │   ├── logger.ts    # Logging
│   │   │   │   └── errors.ts    # Custom errors
│   │   │   └── types/
│   │   │       ├── config.ts    # Type definitions
│   │   │       ├── seed.ts
│   │   │       └── history.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── knex/                    # @seedwise/knex
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── adapter.ts       # KnexAdapter implementation
│   │   │   ├── tables.ts        # Table creation SQL
│   │   │   └── queries.ts       # Query helpers
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── prisma/                  # @seedwise/prisma (future)
│   ├── sequelize/               # @seedwise/sequelize (future)
│   └── drizzle/                 # @seedwise/drizzle (future)
│
├── docs/
├── examples/
├── package.json                 # Workspace root
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── README.md
```

---

## Core Components

### 1. Config Loader

Loads and validates `seedwise.config.js`:

```typescript
// config/loader.ts
export async function loadConfig(cwd: string): Promise<SeedwiseConfig> {
  const configPath = findConfigFile(cwd);
  const rawConfig = await import(configPath);
  return validateConfig(rawConfig.default || rawConfig);
}
```

### 2. Seed Discovery

Finds and parses seed files:

```typescript
// discovery/finder.ts
export async function discoverSeeds(
  seedsDir: string,
  extensions: string[]
): Promise<SeedFile[]> {
  const files = await glob(`${seedsDir}/**/*{${extensions.join(',')}}`);
  return Promise.all(files.map(parseSeedFile));
}

// discovery/parser.ts
export async function parseSeedFile(filePath: string): Promise<SeedFile> {
  const module = await import(filePath);
  return {
    name: path.basename(filePath, path.extname(filePath)),
    path: filePath,
    config: module.config || {},
    seed: module.seed || module.default,
  };
}
```

### 3. Dependency Sorter

Topological sort based on `dependsOn`:

```typescript
// discovery/sorter.ts
export function sortByDependencies(seeds: SeedFile[]): SeedFile[] {
  // Kahn's algorithm for topological sort
  // Throws on circular dependencies
}
```

### 4. Run Engine

Orchestrates seed execution:

```typescript
// engine/runner.ts
export class SeedRunner {
  async run(options: RunOptions): Promise<RunResult> {
    // 1. Acquire lock
    await this.adapter.acquireLock();
    
    try {
      // 2. Discover seeds
      const seeds = await discoverSeeds(this.config.seedsDir);
      
      // 3. Filter by options (tags, env, etc.)
      const filtered = this.filterSeeds(seeds, options);
      
      // 4. Sort by dependencies
      const sorted = sortByDependencies(filtered);
      
      // 5. Get history
      const history = await this.adapter.getHistory();
      
      // 6. Determine what needs to run
      const pending = this.getPendingSeeds(sorted, history, options);
      
      // 7. Execute each seed
      const results = [];
      for (const seed of pending) {
        const result = await this.executeSeed(seed, options);
        results.push(result);
      }
      
      return { results, batch: this.currentBatch };
    } finally {
      // 8. Release lock
      await this.adapter.releaseLock();
    }
  }
}
```

### 5. Seed Executor

Runs a single seed with proper handling:

```typescript
// engine/executor.ts
export async function executeSeed(
  seed: SeedFile,
  adapter: SeedAdapter,
  options: ExecuteOptions
): Promise<ExecuteResult> {
  const startTime = Date.now();
  const checksum = await calculateChecksum(seed.path);
  
  try {
    if (seed.config.transaction !== false) {
      await adapter.withTransaction(async (trx) => {
        await seed.seed(trx);
      });
    } else {
      await seed.seed(adapter.connection);
    }
    
    const duration = Date.now() - startTime;
    
    await adapter.recordRun({
      name: seed.name,
      batch: options.batch,
      mode: seed.config.mode || 'once',
      environment: process.env.NODE_ENV,
      checksum,
      duration_ms: duration,
      status: 'success',
    });
    
    return { success: true, duration };
  } catch (error) {
    await adapter.recordRun({
      name: seed.name,
      status: 'failed',
      // ...
    });
    throw error;
  }
}
```

---

## Adapter Interface

The contract between core and ORM-specific adapters:

```typescript
// adapter/interface.ts

export interface SeedRecord {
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

export interface SeedAdapter {
  /**
   * Create tracking tables if they don't exist
   */
  ensureHistoryTable(): Promise<void>;
  
  /**
   * Get all seed history records
   */
  getHistory(): Promise<SeedRecord[]>;
  
  /**
   * Check if a specific seed has run
   */
  hasRun(seedName: string): Promise<boolean>;
  
  /**
   * Get the checksum of the last run for a seed
   */
  getLastChecksum(seedName: string): Promise<string | null>;
  
  /**
   * Record a seed execution
   */
  recordRun(record: Omit<SeedRecord, 'id' | 'executed_at'>): Promise<void>;
  
  /**
   * Delete history for a specific seed
   */
  deleteHistory(seedName: string): Promise<void>;
  
  /**
   * Delete all history
   */
  clearHistory(): Promise<void>;
  
  /**
   * Acquire execution lock
   */
  acquireLock(): Promise<void>;
  
  /**
   * Release execution lock
   */
  releaseLock(): Promise<void>;
  
  /**
   * Force release a stale lock
   */
  forceReleaseLock(): Promise<void>;
  
  /**
   * Check if lock is held
   */
  isLocked(): Promise<boolean>;
  
  /**
   * Execute callback within a transaction
   */
  withTransaction<T>(callback: (trx: any) => Promise<T>): Promise<T>;
  
  /**
   * Get the underlying connection (for seed functions)
   */
  readonly connection: any;
  
  /**
   * Close connection (cleanup)
   */
  destroy(): Promise<void>;
}
```

---

## Knex Adapter Implementation

```typescript
// @seedwise/knex/src/adapter.ts

import { Knex } from 'knex';
import { SeedAdapter, SeedRecord } from '@seedwise/core';

export class KnexAdapter implements SeedAdapter {
  private knex: Knex;
  private historyTable: string;
  private lockTable: string;
  
  constructor(knex: Knex, options?: { historyTable?: string; lockTable?: string }) {
    this.knex = knex;
    this.historyTable = options?.historyTable || '_seedwise_history';
    this.lockTable = options?.lockTable || '_seedwise_lock';
  }
  
  get connection() {
    return this.knex;
  }
  
  async ensureHistoryTable(): Promise<void> {
    // History table
    if (!(await this.knex.schema.hasTable(this.historyTable))) {
      await this.knex.schema.createTable(this.historyTable, (table) => {
        table.increments('id').primary();
        table.string('name', 255).notNullable();
        table.integer('batch').notNullable();
        table.string('mode', 50).notNullable();
        table.string('environment', 50);
        table.string('checksum', 64);
        table.timestamp('executed_at').defaultTo(this.knex.fn.now());
        table.integer('duration_ms');
        table.string('status', 20).notNullable();
        
        table.index('name');
        table.index('batch');
      });
    }
    
    // Lock table
    if (!(await this.knex.schema.hasTable(this.lockTable))) {
      await this.knex.schema.createTable(this.lockTable, (table) => {
        table.integer('index').primary();
        table.integer('is_locked').notNullable().defaultTo(0);
        table.timestamp('locked_at');
        table.string('locked_by', 255);
      });
      
      // Insert the single lock row
      await this.knex(this.lockTable).insert({ index: 1, is_locked: 0 });
    }
  }
  
  async getHistory(): Promise<SeedRecord[]> {
    return this.knex(this.historyTable)
      .select('*')
      .orderBy('executed_at', 'asc');
  }
  
  async hasRun(seedName: string): Promise<boolean> {
    const record = await this.knex(this.historyTable)
      .where('name', seedName)
      .where('status', 'success')
      .first();
    return !!record;
  }
  
  async getLastChecksum(seedName: string): Promise<string | null> {
    const record = await this.knex(this.historyTable)
      .where('name', seedName)
      .where('status', 'success')
      .orderBy('executed_at', 'desc')
      .first();
    return record?.checksum || null;
  }
  
  async recordRun(record: Omit<SeedRecord, 'id' | 'executed_at'>): Promise<void> {
    await this.knex(this.historyTable).insert(record);
  }
  
  async deleteHistory(seedName: string): Promise<void> {
    await this.knex(this.historyTable).where('name', seedName).delete();
  }
  
  async clearHistory(): Promise<void> {
    await this.knex(this.historyTable).truncate();
  }
  
  async acquireLock(): Promise<void> {
    const timeout = 60000; // 60 seconds
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const result = await this.knex(this.lockTable)
        .where('index', 1)
        .where('is_locked', 0)
        .update({
          is_locked: 1,
          locked_at: this.knex.fn.now(),
          locked_by: `${os.hostname()}-${process.pid}`,
        });
      
      if (result > 0) {
        return; // Lock acquired
      }
      
      // Check for stale lock
      const lock = await this.knex(this.lockTable).where('index', 1).first();
      if (lock && lock.locked_at) {
        const lockAge = Date.now() - new Date(lock.locked_at).getTime();
        if (lockAge > timeout) {
          await this.forceReleaseLock();
          continue;
        }
      }
      
      // Wait and retry
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    throw new Error('Failed to acquire lock: timeout exceeded');
  }
  
  async releaseLock(): Promise<void> {
    await this.knex(this.lockTable)
      .where('index', 1)
      .update({ is_locked: 0, locked_at: null, locked_by: null });
  }
  
  async forceReleaseLock(): Promise<void> {
    await this.releaseLock();
  }
  
  async isLocked(): Promise<boolean> {
    const lock = await this.knex(this.lockTable).where('index', 1).first();
    return lock?.is_locked === 1;
  }
  
  async withTransaction<T>(callback: (trx: Knex.Transaction) => Promise<T>): Promise<T> {
    return this.knex.transaction(callback);
  }
  
  async destroy(): Promise<void> {
    await this.knex.destroy();
  }
}
```

---

## Execution Flow

### `seedwise run` Flow

```
┌──────────────────────────────────────────────────────────────────┐
│ 1. Load Config                                                   │
│    - Find seedwise.config.js                                     │
│    - Validate with Zod                                           │
│    - Merge with defaults                                         │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 2. Initialize Adapter                                            │
│    - Create KnexAdapter (or other)                               │
│    - Ensure history/lock tables exist                            │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 3. Acquire Lock                                                  │
│    - Try to set is_locked = 1                                    │
│    - Retry with backoff                                          │
│    - Check for stale locks                                       │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 4. Discover Seeds                                                │
│    - Glob seeds directory                                        │
│    - Import each file                                            │
│    - Parse config exports                                        │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 5. Filter Seeds                                                  │
│    - By environment (NODE_ENV)                                   │
│    - By tags (--tag flag)                                        │
│    - By name (--name flag)                                       │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 6. Sort Seeds                                                    │
│    - Topological sort by dependsOn                               │
│    - Fallback to filename order                                  │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 7. Determine Pending                                             │
│    For each seed:                                                │
│    - mode: 'once' → skip if hasRun()                             │
│    - mode: 'always' → always run                                 │
│    - mode: 'changed' → run if checksum differs                   │
│    - mode: 'manual' → skip unless --force or --name              │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 8. Execute Seeds                                                 │
│    For each pending seed:                                        │
│    - Start timer                                                 │
│    - Begin transaction (if enabled)                              │
│    - Call seed() function                                        │
│    - Commit or rollback                                          │
│    - Record to history table                                     │
│    - Log result                                                  │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 9. Release Lock                                                  │
│    - Set is_locked = 0                                           │
│    - Clear locked_at, locked_by                                  │
└──────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌──────────────────────────────────────────────────────────────────┐
│ 10. Output Results                                               │
│    - Print summary                                               │
│    - Exit 0 (success) or 1 (failure)                             │
└──────────────────────────────────────────────────────────────────┘
```

---

## Error Handling

### Custom Errors

```typescript
// utils/errors.ts

export class SeedwiseError extends Error {
  constructor(message: string, public code: string) {
    super(message);
    this.name = 'SeedwiseError';
  }
}

export class ConfigNotFoundError extends SeedwiseError {
  constructor(cwd: string) {
    super(`Config file not found in ${cwd}`, 'CONFIG_NOT_FOUND');
  }
}

export class LockTimeoutError extends SeedwiseError {
  constructor() {
    super('Failed to acquire lock: another process is seeding', 'LOCK_TIMEOUT');
  }
}

export class CircularDependencyError extends SeedwiseError {
  constructor(seeds: string[]) {
    super(`Circular dependency detected: ${seeds.join(' → ')}`, 'CIRCULAR_DEPENDENCY');
  }
}

export class SeedExecutionError extends SeedwiseError {
  constructor(seedName: string, cause: Error) {
    super(`Seed '${seedName}' failed: ${cause.message}`, 'SEED_EXECUTION_FAILED');
    this.cause = cause;
  }
}
```

---

## Testing Strategy

```
tests/
├── unit/
│   ├── config/
│   │   └── loader.test.ts
│   ├── discovery/
│   │   ├── finder.test.ts
│   │   └── sorter.test.ts
│   ├── engine/
│   │   ├── runner.test.ts
│   │   └── executor.test.ts
│   └── utils/
│       └── checksum.test.ts
├── integration/
│   ├── knex/
│   │   ├── adapter.test.ts
│   │   └── e2e.test.ts
│   └── cli/
│       ├── run.test.ts
│       └── status.test.ts
└── fixtures/
    └── seeds/
        ├── 001_basic.ts
        ├── 002_with_deps.ts
        └── 003_always.ts
```

---

## Future Adapter: Prisma

```typescript
// @seedwise/prisma/src/adapter.ts

import { PrismaClient } from '@prisma/client';
import { SeedAdapter } from '@seedwise/core';

export class PrismaAdapter implements SeedAdapter {
  private prisma: PrismaClient;
  
  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
  
  get connection() {
    return this.prisma;
  }
  
  async ensureHistoryTable(): Promise<void> {
    // Use Prisma's $executeRaw for table creation
    await this.prisma.$executeRaw`
      CREATE TABLE IF NOT EXISTS _seedwise_history (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        -- ...
      )
    `;
  }
  
  async hasRun(seedName: string): Promise<boolean> {
    const count = await this.prisma.$queryRaw`
      SELECT COUNT(*) FROM _seedwise_history 
      WHERE name = ${seedName} AND status = 'success'
    `;
    return count[0].count > 0;
  }
  
  async withTransaction<T>(callback: (tx: any) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(callback);
  }
  
  // ... implement rest of interface
}
```

---

## Summary

| Component | Responsibility |
|-----------|----------------|
| **CLI** | User interface, argument parsing |
| **Config** | Load and validate configuration |
| **Discovery** | Find, parse, sort seed files |
| **Engine** | Orchestration, execution, locking |
| **Adapter** | ORM-specific DB operations |
| **Utils** | Checksum, logging, errors |

This architecture ensures:
- **Separation of concerns** — Core logic vs DB operations
- **Extensibility** — Add new ORMs without changing core
- **Testability** — Mock adapters for unit tests
- **Consistency** — Same behavior across all ORMs
