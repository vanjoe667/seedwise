/**
 * Seedwise Main Class
 * Primary API for programmatic usage
 */

import type { SeedAdapter } from './adapter/interface.js';
import type {
  SeedwiseConfig,
  ResolvedSeedwiseConfig,
  RunOptions,
  RunResult,
  StatusResult,
} from './types/index.js';
import { SeedRunner } from './engine/runner.js';
import { discoverSeeds, filterByEnvironment } from './discovery/finder.js';
import { DEFAULT_CONFIG } from './config/defaults.js';

export interface SeedwiseOptions {
  adapter: SeedAdapter;
  seedsDir?: string;
  config?: Partial<SeedwiseConfig>;
}

export class Seedwise {
  private adapter: SeedAdapter;
  private config: ResolvedSeedwiseConfig;
  private runner: SeedRunner;

  constructor(options: SeedwiseOptions) {
    this.adapter = options.adapter;
    this.config = {
      ...DEFAULT_CONFIG,
      ...options.config,
      seedsDir: options.seedsDir || options.config?.seedsDir || DEFAULT_CONFIG.seedsDir,
    } as ResolvedSeedwiseConfig;
    this.runner = new SeedRunner(this.adapter, this.config);
  }

  /**
   * Run seeds
   */
  async run(options?: RunOptions): Promise<RunResult> {
    return this.runner.run(options);
  }

  /**
   * Get status
   */
  async status(): Promise<StatusResult> {
    await this.adapter.ensureHistoryTable();

    const environment = process.env.NODE_ENV || 'development';
    const history = await this.adapter.getHistory();
    const isLocked = await this.adapter.isLocked();

    // Get all seeds
    let seeds = await discoverSeeds(this.config.seedsDir, this.config.extensions);
    seeds = filterByEnvironment(seeds, environment);

    // Find pending
    const executedNames = new Set(
      history.filter((h) => h.status === 'success').map((h) => h.name)
    );
    const pending = seeds.filter((s) => {
      const mode = s.config.mode || 'once';
      if (mode === 'always') return true;
      if (mode === 'manual') return false;
      return !executedNames.has(s.name);
    });

    return {
      history,
      pending,
      isLocked,
      environment,
    };
  }

  /**
   * Reset seed history
   */
  async reset(seedName?: string): Promise<string[]> {
    await this.adapter.ensureHistoryTable();

    if (seedName) {
      await this.adapter.deleteHistory(seedName);
      return [seedName];
    }

    const history = await this.adapter.getHistory();
    const names = [...new Set(history.map((h) => h.name))];
    await this.adapter.clearHistory();
    return names;
  }

  /**
   * Force unlock
   */
  async unlock(): Promise<void> {
    await this.adapter.ensureHistoryTable();
    await this.adapter.forceReleaseLock();
  }

  /**
   * Cleanup
   */
  async destroy(): Promise<void> {
    await this.adapter.destroy();
  }
}
