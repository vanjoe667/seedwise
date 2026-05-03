/**
 * Seed Executor
 * Executes a single seed with proper handling
 */

import type { SeedAdapter } from '../adapter/interface.js';
import type { SeedFile, SeedResult, SeedRecordInput } from '../types/index.js';
import { calculateChecksum } from '../utils/checksum.js';
import { SeedExecutionError, SeedTimeoutError } from '../utils/errors.js';

export interface ExecuteOptions {
  batch: number;
  environment: string;
  dryRun?: boolean;
  verbose?: boolean;
}

/**
 * Execute a single seed
 */
export async function executeSeed(
  seed: SeedFile,
  adapter: SeedAdapter,
  options: ExecuteOptions
): Promise<SeedResult> {
  const startTime = Date.now();
  const timeout = seed.config.timeout || 30000;

  // Dry run - don't actually execute
  if (options.dryRun) {
    return {
      name: seed.name,
      status: 'success',
      reason: 'dry-run',
    };
  }

  try {
    const checksum = await calculateChecksum(seed.path);

    // Create timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new SeedTimeoutError(seed.name, timeout));
      }, timeout);
    });

    // Execute seed (with or without transaction)
    const executePromise = seed.config.transaction !== false
      ? adapter.withTransaction(async (trx) => {
          await seed.seed(trx);
        })
      : seed.seed(adapter.connection);

    // Race between execution and timeout
    await Promise.race([executePromise, timeoutPromise]);

    const duration = Date.now() - startTime;

    // Record successful run
    const record: SeedRecordInput = {
      name: seed.name,
      batch: options.batch,
      mode: seed.config.mode || 'once',
      environment: options.environment,
      checksum,
      duration_ms: duration,
      status: 'success',
    };

    await adapter.recordRun(record);

    return {
      name: seed.name,
      status: 'success',
      duration,
    };
  } catch (error) {
    const duration = Date.now() - startTime;

    // Record failed run
    const record: SeedRecordInput = {
      name: seed.name,
      batch: options.batch,
      mode: seed.config.mode || 'once',
      environment: options.environment,
      checksum: null,
      duration_ms: duration,
      status: 'failed',
    };

    try {
      await adapter.recordRun(record);
    } catch {
      // Ignore recording errors
    }

    if (error instanceof SeedTimeoutError) {
      throw error;
    }

    throw new SeedExecutionError(seed.name, error as Error);
  }
}
