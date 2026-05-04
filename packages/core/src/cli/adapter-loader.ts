/**
 * Adapter Loader
 * Dynamically loads the configured ORM adapter
 */

import { resolve } from 'path';
import { pathToFileURL } from 'url';
import type { SeedwiseConfig } from '../types/index.js';
import type { SeedAdapter } from '../adapter/interface.js';
import { AdapterNotFoundError, InvalidConfigError } from '../utils/errors.js';

/**
 * Load the configured adapter
 */
export async function loadAdapter(
  config: SeedwiseConfig,
  cwd: string
): Promise<SeedAdapter> {
  const adapterName = config.adapter;

  // Try to load adapter package
  let AdapterClass: new (connection: unknown, options?: Record<string, unknown>) => SeedAdapter;

  try {
    // Try scoped package first
    const adapterModule = await import(`@seedwise/${adapterName}`);
    AdapterClass = adapterModule.default || adapterModule[`${capitalize(adapterName)}Adapter`];
  } catch {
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
    const rawConfig = module.default || module;

    // Handle different ORM configurations
    switch (adapter) {
      case 'knex': {
        // Dynamically import knex and create instance
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const knex = (await import('knex' as any)).default;
        const knexConfig = rawConfig[process.env.NODE_ENV || 'development'] || rawConfig;
        return knex(knexConfig);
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
