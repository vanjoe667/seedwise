/**
 * Seedwise Adapter Interface
 * Contract between core and ORM-specific adapters
 */

import type { SeedRecord, SeedRecordInput } from '../types/index.js';

/**
 * Interface that all ORM adapters must implement
 */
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
   * Check if a specific seed has run successfully
   */
  hasRun(seedName: string): Promise<boolean>;

  /**
   * Get the checksum of the last successful run for a seed
   */
  getLastChecksum(seedName: string): Promise<string | null>;

  /**
   * Get the next batch number
   */
  getNextBatch(): Promise<number>;

  /**
   * Record a seed execution
   */
  recordRun(record: SeedRecordInput): Promise<void>;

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
   * Should throw if lock cannot be acquired within timeout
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
   * Check if lock is currently held
   */
  isLocked(): Promise<boolean>;

  /**
   * Execute callback within a transaction
   */
  withTransaction<T>(callback: (trx: unknown) => Promise<T>): Promise<T>;

  /**
   * Get the underlying connection (for seed functions)
   */
  readonly connection: unknown;

  /**
   * Close connection (cleanup)
   */
  destroy(): Promise<void>;
}

/**
 * Options for creating an adapter
 */
export interface AdapterOptions {
  historyTable?: string;
  lockTable?: string;
  lockTimeout?: number;
}
