/**
 * Seedwise Types
 * Core type definitions for the seedwise package
 */

// ============================================================================
// Run Modes
// ============================================================================

/**
 * Seed execution modes
 * - once: Run one time ever (default)
 * - always: Run on every `seedwise run`
 * - changed: Re-run if file checksum differs
 * - manual: Only run with --force or --name flag
 */
export type SeedMode = 'once' | 'always' | 'changed' | 'manual';

/**
 * Seed execution status
 */
export type SeedStatus = 'success' | 'failed' | 'skipped';

// ============================================================================
// Seed Configuration
// ============================================================================

/**
 * Configuration options for individual seed files
 */
export interface SeedConfig {
  /**
   * Run mode for this seed
   * @default 'once'
   */
  mode?: SeedMode;

  /**
   * Environments where this seed should run
   * If specified, seed only runs when NODE_ENV matches one of these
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
   * @default 30000
   */
  timeout?: number;

  /**
   * Marks seed as idempotent (informational)
   * Indicates the seed uses upserts and is safe to re-run
   * @default false
   */
  idempotent?: boolean;

  /**
   * Human-readable description
   */
  description?: string;
}

// ============================================================================
// Seed File
// ============================================================================

/**
 * Function signature for seed execution
 */
export type SeedFunction = (connection: unknown) => Promise<void>;

/**
 * Parsed seed file
 */
export interface SeedFile {
  /** Filename without extension */
  name: string;

  /** Full file path */
  path: string;

  /** Parsed configuration */
  config: SeedConfig;

  /** The seed function */
  seed: SeedFunction;
}

// ============================================================================
// History Record
// ============================================================================

/**
 * Record stored in _seedwise_history table
 */
export interface SeedRecord {
  id: number;
  name: string;
  batch: number;
  mode: string;
  environment: string | null;
  checksum: string | null;
  executed_at: Date;
  duration_ms: number | null;
  status: SeedStatus;
}

/**
 * Data for creating a new history record
 */
export type SeedRecordInput = Omit<SeedRecord, 'id' | 'executed_at'>;

// ============================================================================
// Global Configuration
// ============================================================================

/**
 * Seedwise configuration file schema
 * All fields are optional - defaults are applied automatically
 */
export interface SeedwiseConfig {
  /**
   * ORM adapter to use
   * @default 'knex'
   */
  adapter?: string;

  /**
   * Path to ORM config file
   * @default './knexfile.js'
   */
  connection?: string;

  /**
   * Directory containing seed files
   * @default './seeds'
   */
  seedsDir?: string;

  /**
   * Name of the history tracking table
   * @default '_seedwise_history'
   */
  historyTable?: string;

  /**
   * Name of the lock table
   * @default '_seedwise_lock'
   */
  lockTable?: string;

  /**
   * Default timeout for seed execution (ms)
   * @default 30000
   */
  timeout?: number;

  /**
   * Lock timeout - force release if held longer (ms)
   * @default 60000
   */
  lockTimeout?: number;

  /**
   * File extensions to scan
   * @default ['.js', '.ts']
   */
  extensions?: string[];

  /**
   * How to sort seeds
   * @default 'filename'
   */
  sortBy?: 'filename' | 'dependency';

  /**
   * Environments where seeding is allowed (empty = all)
   * @default []
   */
  allowedEnvironments?: string[];

  /**
   * Enable verbose logging
   * @default false
   */
  verbose?: boolean;
}

/**
 * Resolved configuration with all defaults applied
 * Used internally after merging user config with defaults
 */
export interface ResolvedSeedwiseConfig {
  adapter: string;
  connection: string;
  seedsDir: string;
  historyTable: string;
  lockTable: string;
  timeout: number;
  lockTimeout: number;
  extensions: string[];
  sortBy: 'filename' | 'dependency';
  allowedEnvironments: string[];
  verbose: boolean;
}

// ============================================================================
// Run Options & Results
// ============================================================================

/**
 * Options for seedwise.run()
 */
export interface RunOptions {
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

  /** Verbose output */
  verbose?: boolean;
}

/**
 * Result of a single seed execution
 */
export interface SeedResult {
  name: string;
  status: SeedStatus;
  duration?: number;
  error?: Error;
  reason?: string;
}

/**
 * Result of seedwise.run()
 */
export interface RunResult {
  /** Number of seeds executed */
  executed: number;

  /** Number of seeds skipped */
  skipped: number;

  /** Number of seeds failed */
  failed: number;

  /** Batch number for this run */
  batch: number;

  /** Individual seed results */
  results: SeedResult[];
}

// ============================================================================
// Status
// ============================================================================

/**
 * Result of seedwise.status()
 */
export interface StatusResult {
  /** Seeds that have been executed */
  history: SeedRecord[];

  /** Seeds that haven't run yet */
  pending: SeedFile[];

  /** Whether lock is currently held */
  isLocked: boolean;

  /** Current environment */
  environment: string;
}
