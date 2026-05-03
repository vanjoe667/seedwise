/**
 * Unlock Command
 * Force-release a stale lock
 */

import chalk from 'chalk';
import { loadConfig } from '../../config/loader.js';
import { loadAdapter } from '../adapter-loader.js';
import { Seedwise } from '../../seedwise.js';

export async function unlockCommand(): Promise<void> {
  const cwd = process.cwd();
  const config = await loadConfig(cwd);

  const adapter = await loadAdapter(config, cwd);

  try {
    const seedwise = new Seedwise({ adapter, config });

    const isLocked = await adapter.isLocked();

    if (!isLocked) {
      console.log(chalk.gray('\n  No lock is currently held.\n'));
    } else {
      await seedwise.unlock();
      console.log(chalk.green('\n✓ Lock released successfully.\n'));
    }

    await seedwise.destroy();
  } catch (error) {
    console.error(chalk.red(`\n✖ ${(error as Error).message}\n`));
    process.exit(1);
  }
}
