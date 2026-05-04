/**
 * Seed File Discovery
 * Finds and parses seed files in the seeds directory
 */

import { glob } from 'glob';
import { basename, extname, resolve } from 'path';
import { pathToFileURL } from 'url';
import { seedConfigSchema } from '../config/schema.js';
import { DEFAULT_SEED_CONFIG } from '../config/defaults.js';
import type { SeedFile, SeedConfig, SeedFunction } from '../types/index.js';

/**
 * Discover all seed files in directory
 */
export async function discoverSeeds(
  seedsDir: string,
  extensions: string[]
): Promise<SeedFile[]> {
  const extPattern = extensions.map((e) => e.replace('.', '')).join(',');
  const pattern = `**/*.{${extPattern}}`;

  const files = await glob(pattern, {
    cwd: seedsDir,
    absolute: true,
    nodir: true,
  });

  const seeds: SeedFile[] = [];

  for (const filePath of files) {
    try {
      const seed = await parseSeedFile(filePath);
      seeds.push(seed);
    } catch (error) {
      console.warn(`Warning: Could not parse seed file ${filePath}: ${(error as Error).message}`);
    }
  }

  // Sort by filename by default
  return seeds.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Parse a single seed file
 */
export async function parseSeedFile(filePath: string): Promise<SeedFile> {
  const fileUrl = pathToFileURL(filePath).href;
  const module = await import(fileUrl);

  // Handle ESM/CJS interop - tsx and other loaders may double-wrap exports
  let resolvedModule = module.default && typeof module.default === 'object' && 'seed' in module.default
    ? module.default
    : module;
  
  // Handle triple-wrap case
  if (resolvedModule.default && typeof resolvedModule.default === 'object' && 'seed' in resolvedModule.default) {
    resolvedModule = resolvedModule.default;
  }

  const name = basename(filePath, extname(filePath));
  const rawConfig: Partial<SeedConfig> = resolvedModule.config || {};
  const seedFn: SeedFunction = resolvedModule.seed || resolvedModule.default;

  if (typeof seedFn !== 'function') {
    throw new Error(`Seed file must export a 'seed' function or default export`);
  }

  // Validate and merge with defaults
  const result = seedConfigSchema.safeParse({ ...DEFAULT_SEED_CONFIG, ...rawConfig });
  const config: SeedConfig = result.success ? result.data : { ...DEFAULT_SEED_CONFIG, ...rawConfig };

  return {
    name,
    path: resolve(filePath),
    config,
    seed: seedFn,
  };
}

/**
 * Filter seeds by environment
 */
export function filterByEnvironment(seeds: SeedFile[], environment: string): SeedFile[] {
  return seeds.filter((seed) => {
    const { environments, excludeEnvironments } = seed.config;

    // If environments specified, must match
    if (environments && environments.length > 0) {
      return environments.includes(environment);
    }

    // If excludeEnvironments specified, must not match
    if (excludeEnvironments && excludeEnvironments.length > 0) {
      return !excludeEnvironments.includes(environment);
    }

    // No filtering, allow
    return true;
  });
}

/**
 * Filter seeds by tags
 */
export function filterByTags(seeds: SeedFile[], tags: string[]): SeedFile[] {
  if (tags.length === 0) return seeds;

  return seeds.filter((seed) => {
    const seedTags = seed.config.tags || [];
    return tags.some((tag) => seedTags.includes(tag));
  });
}

/**
 * Filter seeds by name
 */
export function filterByName(seeds: SeedFile[], name: string): SeedFile[] {
  return seeds.filter((seed) => seed.name === name || seed.name.includes(name));
}
