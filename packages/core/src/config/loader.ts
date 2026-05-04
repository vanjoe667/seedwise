/**
 * Configuration Loader
 * Finds and loads seedwise.config.js
 */

import { existsSync } from 'fs';
import { resolve, join } from 'path';
import { pathToFileURL } from 'url';
import { seedwiseConfigSchema } from './schema.js';
import { DEFAULT_CONFIG } from './defaults.js';
import { ConfigNotFoundError, InvalidConfigError } from '../utils/errors.js';
import type { ResolvedSeedwiseConfig } from '../types/index.js';

const CONFIG_FILENAMES = [
  'seedwise.config.js',
  'seedwise.config.mjs',
  'seedwise.config.cjs',
  'seedwise.config.ts',
];

/**
 * Find config file in directory
 */
export function findConfigFile(cwd: string): string | null {
  for (const filename of CONFIG_FILENAMES) {
    const filePath = join(cwd, filename);
    if (existsSync(filePath)) {
      return filePath;
    }
  }
  return null;
}

/**
 * Load and validate configuration
 */
export async function loadConfig(cwd: string): Promise<ResolvedSeedwiseConfig> {
  const configPath = process.env.SEEDWISE_CONFIG
    ? resolve(cwd, process.env.SEEDWISE_CONFIG)
    : findConfigFile(cwd);

  if (!configPath) {
    throw new ConfigNotFoundError(cwd);
  }

  try {
    // Use file URL for ESM compatibility
    const fileUrl = pathToFileURL(configPath).href;
    const module = await import(fileUrl);
    
    // Handle ESM/CJS interop - tsx and other loaders may double-wrap default exports
    let rawConfig = module.default || module;
    if (rawConfig && typeof rawConfig === 'object' && 'default' in rawConfig) {
      rawConfig = rawConfig.default;
    }

    // Merge with defaults and validate
    const merged = { ...DEFAULT_CONFIG, ...rawConfig };
    const result = seedwiseConfigSchema.safeParse(merged);

    if (!result.success) {
      const errors = result.error.errors
        .map((e) => `${e.path.join('.')}: ${e.message}`)
        .join(', ');
      throw new InvalidConfigError(errors);
    }

    return result.data as ResolvedSeedwiseConfig;
  } catch (error) {
    if (error instanceof ConfigNotFoundError || error instanceof InvalidConfigError) {
      throw error;
    }
    throw new InvalidConfigError(`Failed to load config: ${(error as Error).message}`);
  }
}

/**
 * Generate default config file content
 */
export function generateConfigTemplate(adapter = 'knex'): string {
  return `// seedwise.config.js
module.exports = {
  // ORM adapter to use
  adapter: '${adapter}',

  // Path to your knexfile or ORM config
  connection: './knexfile.js',

  // Directory containing seed files
  seedsDir: './seeds',

  // Table names (customizable)
  historyTable: '_seedwise_history',
  lockTable: '_seedwise_lock',

  // Default timeout for seeds (ms)
  timeout: 30000,

  // Lock timeout - force release if held longer (ms)
  lockTimeout: 60000,

  // File extensions to look for
  extensions: ['.js', '.ts'],

  // Sort order: 'filename' or 'dependency'
  sortBy: 'filename',

  // Environments where seeding is allowed (empty = all)
  allowedEnvironments: [],

  // Enable verbose logging
  verbose: false,
};
`;
}
