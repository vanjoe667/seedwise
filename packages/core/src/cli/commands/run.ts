/**
 * Run Command
 * Execute pending seeds
 */

import chalk from 'chalk';
import ora from 'ora';
import { loadConfig } from '../../config/loader.js';
import { loadAdapter } from '../adapter-loader.js';
import { Seedwise } from '../../seedwise.js';
import type { SeedResult } from '../../types/index.js';

interface RunOptions {
  force?: boolean;
  tag?: string[];
  name?: string;
  env?: string;
  dryRun?: boolean;
  verbose?: boolean;
}

export async function runCommand(options: RunOptions): Promise<void> {
  const cwd = process.cwd();
  const config = await loadConfig(cwd);
  const environment = options.env || process.env.NODE_ENV || 'development';

  console.log(chalk.cyan(`\n🌱 Seedwise v1.0.0`));
  console.log(chalk.gray(`Environment: ${environment}`));
  if (options.dryRun) {
    console.log(chalk.yellow('Mode: DRY RUN'));
  }
  console.log();

  // Load adapter
  const adapter = await loadAdapter(config, cwd);

  try {
    const seedwise = new Seedwise({ adapter, config });

    const spinner = ora('Running seeds...').start();

    const result = await seedwise.run({
      force: options.force,
      tags: options.tag,
      name: options.name,
      environment,
      dryRun: options.dryRun,
      verbose: options.verbose,
    });

    spinner.stop();

    // Print results
    console.log(chalk.cyan('Results:\n'));

    for (const seed of result.results) {
      printSeedResult(seed, options.verbose);
    }

    // Summary
    console.log();
    if (result.failed > 0) {
      console.log(
        chalk.red(
          `Done! ${result.executed} executed, ${result.skipped} skipped, ${result.failed} failed.`
        )
      );
      process.exit(1);
    } else {
      console.log(
        chalk.green(`Done! ${result.executed} executed, ${result.skipped} skipped.`)
      );
    }
    console.log();

    await seedwise.destroy();
  } catch (error) {
    console.error(chalk.red(`\n✖ ${(error as Error).message}\n`));
    process.exit(1);
  }
}

function printSeedResult(result: SeedResult, verbose?: boolean): void {
  const { name, status, duration, reason, error } = result;

  switch (status) {
    case 'success':
      console.log(
        chalk.green(`  ✓ ${name}`) +
          chalk.gray(duration ? ` (${duration}ms)` : '')
      );
      break;

    case 'skipped':
      console.log(
        chalk.gray(`  ⊘ ${name}`) +
          chalk.gray(reason ? ` — ${reason}` : ' — skipped')
      );
      break;

    case 'failed':
      console.log(chalk.red(`  ✖ ${name}`));
      if (verbose && error) {
        console.log(chalk.red(`    ${error.message}`));
      }
      break;
  }
}
