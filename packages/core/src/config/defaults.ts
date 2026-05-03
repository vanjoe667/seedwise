/**
 * Configuration Defaults
 */

import type { SeedwiseConfig } from '../types/index.js';

export const DEFAULT_CONFIG: SeedwiseConfig = {
  adapter: 'knex',
  connection: './knexfile.js',
  seedsDir: './seeds',
  historyTable: '_seedwise_history',
  lockTable: '_seedwise_lock',
  timeout: 30000,
  lockTimeout: 60000,
  extensions: ['.js', '.ts'],
  sortBy: 'filename',
  allowedEnvironments: [],
  verbose: false,
};

export const DEFAULT_SEED_CONFIG = {
  mode: 'once' as const,
  transaction: true,
  timeout: 30000,
  idempotent: false,
};
