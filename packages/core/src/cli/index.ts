#!/usr/bin/env node

/**
 * Seedwise CLI
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { runCommand } from './commands/run.js';
import { statusCommand } from './commands/status.js';
import { resetCommand } from './commands/reset.js';
import { initCommand } from './commands/init.js';
import { createCommand } from './commands/create.js';
import { unlockCommand } from './commands/unlock.js';

const VERSION = '1.0.0';

const program = new Command();

program
  .name('seedwise')
  .description('🌱 Smart database seeding with run-once tracking')
  .version(VERSION);

// init command
program
  .command('init')
  .description('Initialize Seedwise in your project')
  .option('-a, --adapter <adapter>', 'ORM adapter (knex|prisma|sequelize|drizzle)', 'knex')
  .option('-d, --seeds-dir <path>', 'Seeds directory', './seeds')
  .option('-f, --force', 'Overwrite existing config')
  .action(initCommand);

// create command
program
  .command('create <name>')
  .description('Create a new seed file')
  .option('-m, --mode <mode>', 'Run mode (once|always|changed|manual)', 'once')
  .option('-t, --tags <tags>', 'Comma-separated tags')
  .option('--deps <deps>', 'Comma-separated dependencies')
  .option('--no-transaction', 'Disable transaction wrapping')
  .action(createCommand);

// run command
program
  .command('run')
  .description('Execute pending seeds')
  .option('-f, --force', 'Re-run all seeds (ignore history)')
  .option('-t, --tag <tag>', 'Only run seeds with this tag', collect, [])
  .option('-n, --name <name>', 'Run specific seed by name')
  .option('-e, --env <env>', 'Override NODE_ENV')
  .option('--dry-run', 'Show what would run without executing')
  .option('-v, --verbose', 'Detailed output')
  .action(runCommand);

// status command
program
  .command('status')
  .description('Show seed status')
  .option('-p, --pending', 'Only show pending seeds')
  .option('-h, --history', 'Only show history')
  .option('--json', 'Output as JSON')
  .option('-v, --verbose', 'Show detailed info')
  .action(statusCommand);

// reset command
program
  .command('reset')
  .description('Clear seed history')
  .option('-n, --name <name>', 'Reset specific seed only')
  .option('-f, --force', 'Skip confirmation prompt')
  .action(resetCommand);

// unlock command
program
  .command('unlock')
  .description('Force-release a stale lock')
  .action(unlockCommand);

// Helper to collect multiple values
function collect(value: string, previous: string[]) {
  return previous.concat([value]);
}

// Error handling
program.exitOverride();

async function main() {
  try {
    await program.parseAsync(process.argv);
  } catch (error) {
    if ((error as { code?: string }).code === 'commander.help') {
      process.exit(0);
    }
    console.error(chalk.red(`\n✖ ${(error as Error).message}\n`));
    process.exit(1);
  }
}

main();
