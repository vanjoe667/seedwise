/**
 * Adapter Loader
 * Dynamically loads the configured ORM adapter
 */

import { resolve } from 'path';
import { pathToFileURL } from 'url';
import { createRequire } from 'module';
import type { ResolvedSeedwiseConfig } from '../types/index.js';
import type { SeedAdapter } from '../adapter/interface.js';
import { AdapterNotFoundError, InvalidConfigError } from '../utils/errors.js';

/**
 * Load the configured adapter
 */
export async function loadAdapter(
  config: ResolvedSeedwiseConfig,
  cwd: string
): Promise<SeedAdapter> {
  const adapterName = config.adapter;

  // Try to load adapter package
  let AdapterClass: new (connection: unknown, options?: Record<string, unknown>) => SeedAdapter;

  try {
    // Create a require function that resolves from the user's project directory
    const require = createRequire(resolve(cwd, 'package.json'));
    const adapterPath = require.resolve(`@seedwise/${adapterName}`);
    const adapterModule = await import(pathToFileURL(adapterPath).href);
    AdapterClass = adapterModule.KnexAdapter || adapterModule[`${capitalize(adapterName)}Adapter`] || adapterModule.default;
  } catch (err) {
    throw new AdapterNotFoundError(adapterName);
  }

  if (!AdapterClass) {
    throw new AdapterNotFoundError(adapterName);
  }

  // Load ORM connection
  const connection = await loadConnection(config.connection, cwd, adapterName);

  // Create adapter instance
  return new AdapterClass(connection, {
    historyTable: config.historyTable,
    lockTable: config.lockTable,
    lockTimeout: config.lockTimeout,
  });
}

/**
 * Load ORM connection/client
 */
async function loadConnection(
  connectionPath: string,
  cwd: string,
  adapter: string
): Promise<unknown> {
  const fullPath = resolve(cwd, connectionPath);

  try {
    const fileUrl = pathToFileURL(fullPath).href;
    const module = await import(fileUrl);
    
    // Handle ESM/CJS interop - tsx and other loaders may double-wrap default exports
    let rawConfig = module.default || module;
    if (rawConfig && typeof rawConfig === 'object' && 'default' in rawConfig) {
      rawConfig = rawConfig.default;
    }

    // Handle different ORM configurations
    switch (adapter) {
      case 'knex': {
        // Dynamically import knex from user's project
        try {
          const require = createRequire(resolve(cwd, 'package.json'));
          const knexPath = require.resolve('knex');
          const knex = (await import(pathToFileURL(knexPath).href)).default;
          const knexConfig = rawConfig[process.env.NODE_ENV || 'development'] || rawConfig;
          return knex(knexConfig);
        } catch (err) {
          throw new Error(`knex package not found. Install it with: npm install knex (${(err as Error).message})`);
        }
      }

      case 'prisma':
      case 'sequelize':
      case 'drizzle':
      default:
        // These ORMs export their client directly
        return rawConfig;
    }
  } catch (error) {
    throw new InvalidConfigError(
      `Failed to load connection from ${connectionPath}: ${(error as Error).message}`
    );
  }
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
