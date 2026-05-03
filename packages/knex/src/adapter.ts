/**
 * Knex Adapter for Seedwise
 * Implements SeedAdapter interface for Knex/Objection.js
 */

import type { Knex } from 'knex';
import type { SeedAdapter, AdapterOptions, SeedRecord, SeedRecordInput } from '@seedwise/core';
import os from 'os';

export class KnexAdapter implements SeedAdapter {
  private knex: Knex;
  private historyTable: string;
  private lockTable: string;
  private lockTimeout: number;

  constructor(knex: Knex, options?: AdapterOptions) {
    this.knex = knex;
    this.historyTable = options?.historyTable || '_seedwise_history';
    this.lockTable = options?.lockTable || '_seedwise_lock';
    this.lockTimeout = options?.lockTimeout || 60000;
  }

  get connection(): Knex {
    return this.knex;
  }

  /**
   * Create tracking tables if they don't exist
   */
  async ensureHistoryTable(): Promise<void> {
    // History table
    if (!(await this.knex.schema.hasTable(this.historyTable))) {
      await this.knex.schema.createTable(this.historyTable, (table) => {
        table.increments('id').primary();
        table.string('name', 255).notNullable();
        table.integer('batch').notNullable();
        table.string('mode', 50).notNullable();
        table.string('environment', 50).nullable();
        table.string('checksum', 64).nullable();
        table.timestamp('executed_at').defaultTo(this.knex.fn.now());
        table.integer('duration_ms').nullable();
        table.string('status', 20).notNullable();

        table.index('name');
        table.index('batch');
        table.index('status');
      });
    }

    // Lock table
    if (!(await this.knex.schema.hasTable(this.lockTable))) {
      await this.knex.schema.createTable(this.lockTable, (table) => {
        table.integer('index').primary();
        table.integer('is_locked').notNullable().defaultTo(0);
        table.timestamp('locked_at').nullable();
        table.string('locked_by', 255).nullable();
      });

      // Insert the single lock row
      await this.knex(this.lockTable).insert({ index: 1, is_locked: 0 });
    }
  }

  /**
   * Get all seed history records
   */
  async getHistory(): Promise<SeedRecord[]> {
    const records = await this.knex(this.historyTable)
      .select('*')
      .orderBy('executed_at', 'asc');

    return records.map((r) => ({
      ...r,
      executed_at: new Date(r.executed_at),
    }));
  }

  /**
   * Check if a specific seed has run successfully
   */
  async hasRun(seedName: string): Promise<boolean> {
    const record = await this.knex(this.historyTable)
      .where('name', seedName)
      .where('status', 'success')
      .first();
    return !!record;
  }

  /**
   * Get the checksum of the last successful run
   */
  async getLastChecksum(seedName: string): Promise<string | null> {
    const record = await this.knex(this.historyTable)
      .where('name', seedName)
      .where('status', 'success')
      .orderBy('executed_at', 'desc')
      .first();
    return record?.checksum || null;
  }

  /**
   * Get the next batch number
   */
  async getNextBatch(): Promise<number> {
    const result = await this.knex(this.historyTable).max('batch as maxBatch').first();
    return (result?.maxBatch || 0) + 1;
  }

  /**
   * Record a seed execution
   */
  async recordRun(record: SeedRecordInput): Promise<void> {
    await this.knex(this.historyTable).insert({
      name: record.name,
      batch: record.batch,
      mode: record.mode,
      environment: record.environment,
      checksum: record.checksum,
      duration_ms: record.duration_ms,
      status: record.status,
    });
  }

  /**
   * Delete history for a specific seed
   */
  async deleteHistory(seedName: string): Promise<void> {
    await this.knex(this.historyTable).where('name', seedName).delete();
  }

  /**
   * Delete all history
   */
  async clearHistory(): Promise<void> {
    await this.knex(this.historyTable).truncate();
  }

  /**
   * Acquire execution lock
   */
  async acquireLock(): Promise<void> {
    const startTime = Date.now();

    while (Date.now() - startTime < this.lockTimeout) {
      // Try to acquire lock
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
        if (lockAge > this.lockTimeout) {
          // Force release stale lock and retry
          await this.forceReleaseLock();
          continue;
        }
      }

      // Wait and retry
      await this.sleep(1000);
    }

    throw new Error('Failed to acquire lock: timeout exceeded');
  }

  /**
   * Release execution lock
   */
  async releaseLock(): Promise<void> {
    await this.knex(this.lockTable)
      .where('index', 1)
      .update({
        is_locked: 0,
        locked_at: null,
        locked_by: null,
      });
  }

  /**
   * Force release a stale lock
   */
  async forceReleaseLock(): Promise<void> {
    await this.releaseLock();
  }

  /**
   * Check if lock is currently held
   */
  async isLocked(): Promise<boolean> {
    const lock = await this.knex(this.lockTable).where('index', 1).first();
    return lock?.is_locked === 1;
  }

  /**
   * Execute callback within a transaction
   */
  async withTransaction<T>(callback: (trx: Knex.Transaction) => Promise<T>): Promise<T> {
    return this.knex.transaction(callback);
  }

  /**
   * Close connection
   */
  async destroy(): Promise<void> {
    await this.knex.destroy();
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default KnexAdapter;
