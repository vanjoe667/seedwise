/**
 * Seed Runner
 * Orchestrates seed execution
 */

import type { SeedAdapter } from '../adapter/interface.js';
import type {
  ResolvedSeedwiseConfig,
  SeedFile,
  SeedRecord,
  RunOptions,
  RunResult,
  SeedResult,
} from '../types/index.js';
import {
  discoverSeeds,
  filterByEnvironment,
  filterByTags,
  filterByName,
} from '../discovery/finder.js';
import { sortByDependencies, validateDependencies } from '../discovery/sorter.js';
import { executeSeed } from './executor.js';
import { calculateChecksum } from '../utils/checksum.js';
import { createLogger, Logger } from '../utils/logger.js';
import { SeedNotFoundError } from '../utils/errors.js';

export class SeedRunner {
  private adapter: SeedAdapter;
  private config: ResolvedSeedwiseConfig;
  private logger: Logger;

  constructor(adapter: SeedAdapter, config: ResolvedSeedwiseConfig) {
    this.adapter = adapter;
    this.config = config;
    this.logger = createLogger(config.verbose);
  }

  /**
   * Run seeds
   */
  async run(options: RunOptions = {}): Promise<RunResult> {
    const environment = options.environment || process.env.NODE_ENV || 'development';
    const verbose = options.verbose ?? this.config.verbose;

    // Update logger
    this.logger = createLogger(verbose);

    // Ensure tables exist
    await this.adapter.ensureHistoryTable();

    // Acquire lock
    this.logger.debug('Acquiring lock...');
    await this.adapter.acquireLock();

    try {
      // Discover seeds
      this.logger.debug(`Discovering seeds in ${this.config.seedsDir}...`);
      let seeds = await discoverSeeds(this.config.seedsDir, this.config.extensions);
      this.logger.debug(`Found ${seeds.length} seed files`);

      // Validate dependencies
      validateDependencies(seeds);

      // Filter by name if specified
      if (options.name) {
        seeds = filterByName(seeds, options.name);
        if (seeds.length === 0) {
          throw new SeedNotFoundError(options.name);
        }
      }

      // Filter by environment
      seeds = filterByEnvironment(seeds, environment);

      // Filter by tags
      if (options.tags && options.tags.length > 0) {
        seeds = filterByTags(seeds, options.tags);
      }

      // Sort by dependencies
      if (this.config.sortBy === 'dependency') {
        seeds = sortByDependencies(seeds);
      }

      // Get history
      const history = await this.adapter.getHistory();

      // Determine what needs to run
      const pending = await this.getPendingSeeds(seeds, history, options);

      // Get next batch number
      const batch = await this.adapter.getNextBatch();

      // Execute seeds
      const results: SeedResult[] = [];
      let executed = 0;
      let skipped = 0;
      let failed = 0;

      for (const seed of seeds) {
        const shouldRun = pending.some((p) => p.name === seed.name);

        if (!shouldRun) {
          results.push({
            name: seed.name,
            status: 'skipped',
            reason: this.getSkipReason(seed, history, environment),
          });
          skipped++;
          continue;
        }

        try {
          const result = await executeSeed(seed, this.adapter, {
            batch,
            environment,
            dryRun: options.dryRun,
            verbose,
          });
          results.push(result);
          executed++;
        } catch (error) {
          results.push({
            name: seed.name,
            status: 'failed',
            error: error as Error,
          });
          failed++;

          // Stop on first failure (can be made configurable)
          break;
        }
      }

      return {
        executed,
        skipped,
        failed,
        batch,
        results,
      };
    } finally {
      // Always release lock
      this.logger.debug('Releasing lock...');
      await this.adapter.releaseLock();
    }
  }

  /**
   * Determine which seeds need to run
   */
  private async getPendingSeeds(
    seeds: SeedFile[],
    history: SeedRecord[],
    options: RunOptions
  ): Promise<SeedFile[]> {
    const pending: SeedFile[] = [];

    for (const seed of seeds) {
      const shouldRun = await this.shouldRunSeed(seed, history, options);
      if (shouldRun) {
        pending.push(seed);
      }
    }

    return pending;
  }

  /**
   * Check if a seed should run
   */
  private async shouldRunSeed(
    seed: SeedFile,
    history: SeedRecord[],
    options: RunOptions
  ): Promise<boolean> {
    const mode = seed.config.mode || 'once';

    // Force flag overrides everything
    if (options.force) {
      return true;
    }

    // Find successful runs
    const successfulRuns = history.filter(
      (h) => h.name === seed.name && h.status === 'success'
    );

    switch (mode) {
      case 'once':
        // Run if never run before
        return successfulRuns.length === 0;

      case 'always':
        // Always run
        return true;

      case 'changed': {
        // Run if never run or checksum changed
        if (successfulRuns.length === 0) return true;

        const lastChecksum = await this.adapter.getLastChecksum(seed.name);
        const currentChecksum = await calculateChecksum(seed.path);
        return lastChecksum !== currentChecksum;
      }

      case 'manual':
        // Only run with --force or --name
        return !!options.name;

      default:
        return false;
    }
  }

  /**
   * Get reason why seed was skipped
   */
  private getSkipReason(
    seed: SeedFile,
    history: SeedRecord[],
    environment: string
  ): string {
    const mode = seed.config.mode || 'once';
    const hasRun = history.some((h) => h.name === seed.name && h.status === 'success');

    // Check environment
    if (seed.config.environments && !seed.config.environments.includes(environment)) {
      return `env: requires ${seed.config.environments.join('|')}, got ${environment}`;
    }
    if (seed.config.excludeEnvironments?.includes(environment)) {
      return `env: excluded in ${environment}`;
    }

    // Check mode
    switch (mode) {
      case 'once':
        return hasRun ? 'already executed' : 'unknown';
      case 'manual':
        return 'manual mode (use --force or --name)';
      case 'changed':
        return 'checksum unchanged';
      default:
        return 'unknown';
    }
  }
}
