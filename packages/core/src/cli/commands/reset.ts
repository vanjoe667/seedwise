/**
 * Reset Command
 * Clear seed history
 */

import chalk from 'chalk';
import { createInterface } from 'readline';
import { loadConfig } from '../../config/loader.js';
import { loadAdapter } from '../adapter-loader.js';
import { Seedwise } from '../../seedwise.js';

interface ResetOptions {
  name?: string;
  force?: boolean;
}

export async function resetCommand(options: ResetOptions): Promise<void> {
  const cwd = process.cwd();
  const config = await loadConfig(cwd);

  // Confirmation
  if (!options.force && !options.name) {
    const confirmed = await confirm(
      chalk.yellow('⚠ This will clear ALL seed history. Continue?')
    );
    if (!confirmed) {
      console.log(chalk.gray('\nAborted.\n'));
      return;
    }
  }

  const adapter = await loadAdapter(config, cwd);

  try {
    const seedwise = new Seedwise({ adapter, config });

    if (options.name) {
      await seedwise.reset(options.name);
      console.log(chalk.green(`\n✓ Reset history for: ${options.name}\n`));
    } else {
      const reset = await seedwise.reset();
      console.log(chalk.green(`\n✓ Reset ${reset.length} seed(s)\n`));
    }

    await seedwise.destroy();
  } catch (error) {
    console.error(chalk.red(`\n✖ ${(error as Error).message}\n`));
    process.exit(1);
  }
}

async function confirm(message: string): Promise<boolean> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${message} [y/N] `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}
