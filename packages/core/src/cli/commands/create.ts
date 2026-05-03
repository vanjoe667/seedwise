/**
 * Create Command
 * Create a new seed file
 */

import { existsSync, readdirSync, writeFileSync } from 'fs';
import { join, extname } from 'path';
import chalk from 'chalk';
import { loadConfig } from '../../config/loader.js';

interface CreateOptions {
  mode: string;
  tags?: string;
  deps?: string;
  transaction: boolean;
}

export async function createCommand(name: string, options: CreateOptions): Promise<void> {
  const cwd = process.cwd();

  // Load config
  const config = await loadConfig(cwd);
  const seedsDir = join(cwd, config.seedsDir);

  // Get next number
  const nextNumber = getNextSeedNumber(seedsDir);
  const paddedNumber = String(nextNumber).padStart(3, '0');

  // Clean name
  const cleanName = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const filename = `${paddedNumber}_${cleanName}.ts`;
  const filePath = join(seedsDir, filename);

  if (existsSync(filePath)) {
    console.log(chalk.red(`\n✖ Seed file already exists: ${filename}\n`));
    return;
  }

  // Build config object
  const seedConfig: Record<string, unknown> = {
    mode: options.mode,
  };

  if (options.tags) {
    seedConfig.tags = options.tags.split(',').map((t) => t.trim());
  }

  if (options.deps) {
    seedConfig.dependsOn = options.deps.split(',').map((d) => d.trim());
  }

  if (!options.transaction) {
    seedConfig.transaction = false;
  }

  // Generate file content
  const content = generateSeedTemplate(cleanName, seedConfig);
  writeFileSync(filePath, content);

  console.log(chalk.green(`\n✓ Created ${filename}\n`));
  console.log(chalk.gray(`  Path: ${filePath}`));
  console.log(chalk.gray(`  Mode: ${options.mode}`));
  if (options.tags) {
    console.log(chalk.gray(`  Tags: ${options.tags}`));
  }
  console.log();
}

function getNextSeedNumber(seedsDir: string): number {
  if (!existsSync(seedsDir)) {
    return 1;
  }

  const files = readdirSync(seedsDir);
  const numbers = files
    .map((f) => {
      const match = f.match(/^(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter((n) => n > 0);

  return numbers.length > 0 ? Math.max(...numbers) + 1 : 1;
}

function generateSeedTemplate(name: string, config: Record<string, unknown>): string {
  const configStr = JSON.stringify(config, null, 2)
    .replace(/"([^"]+)":/g, '$1:')
    .replace(/"/g, "'");

  const humanName = name
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return `/**
 * Seed: ${humanName}
 * Created: ${new Date().toISOString().split('T')[0]}
 */

import type { Knex } from 'knex';

export const config = ${configStr};

export async function seed(knex: Knex): Promise<void> {
  // TODO: Implement seed logic
  
  // Example: Insert data
  // await knex('table_name').insert([
  //   { column: 'value' },
  // ]);
  
  // Example: Upsert (idempotent)
  // await knex('table_name')
  //   .insert({ id: 1, column: 'value' })
  //   .onConflict('id')
  //   .merge();
}
`;
}
