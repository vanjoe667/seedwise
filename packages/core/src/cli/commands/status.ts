/**
 * Status Command
 * Show seed history and pending
 */

import chalk from 'chalk';
import { loadConfig } from '../../config/loader.js';
import { loadAdapter } from '../adapter-loader.js';
import { Seedwise } from '../../seedwise.js';

interface StatusOptions {
  pending?: boolean;
  history?: boolean;
  json?: boolean;
  verbose?: boolean;
}

export async function statusCommand(options: StatusOptions): Promise<void> {
  const cwd = process.cwd();
  const config = await loadConfig(cwd);

  const adapter = await loadAdapter(config, cwd);

  try {
    const seedwise = new Seedwise({ adapter, config });
    const status = await seedwise.status();

    // JSON output
    if (options.json) {
      console.log(
        JSON.stringify(
          {
            environment: status.environment,
            isLocked: status.isLocked,
            history: status.history,
            pending: status.pending.map((s) => ({
              name: s.name,
              mode: s.config.mode,
              tags: s.config.tags,
            })),
          },
          null,
          2
        )
      );
      await seedwise.destroy();
      return;
    }

    // Pretty output
    console.log(chalk.cyan(`\n🌱 Seedwise Status\n`));
    console.log(chalk.gray(`Environment: ${status.environment}`));
    console.log(chalk.gray(`Lock: ${status.isLocked ? chalk.yellow('held') : chalk.green('free')}`));
    console.log();

    // History
    if (!options.pending) {
      console.log(chalk.cyan('History:'));
      if (status.history.length === 0) {
        console.log(chalk.gray('  No seeds have been executed yet.\n'));
      } else {
        for (const record of status.history) {
          const statusIcon =
            record.status === 'success'
              ? chalk.green('✓')
              : record.status === 'failed'
              ? chalk.red('✖')
              : chalk.gray('⊘');

          const date = new Date(record.executed_at).toLocaleString();
          const duration = record.duration_ms ? `${record.duration_ms}ms` : '-';

          console.log(
            `  ${statusIcon} ${chalk.white(record.name.padEnd(30))} ` +
              chalk.gray(`${record.mode.padEnd(10)} ${duration.padStart(8)}  ${date}`)
          );
        }
        console.log();
      }
    }

    // Pending
    if (!options.history) {
      console.log(chalk.cyan('Pending:'));
      if (status.pending.length === 0) {
        console.log(chalk.gray('  All seeds have been executed.\n'));
      } else {
        for (const seed of status.pending) {
          const mode = seed.config.mode || 'once';
          const tags = seed.config.tags?.join(', ') || '-';

          console.log(
            `  ${chalk.yellow('◯')} ${chalk.white(seed.name.padEnd(30))} ` +
              chalk.gray(`${mode.padEnd(10)} tags: ${tags}`)
          );
        }
        console.log();
      }
    }

    // Summary
    const executedCount = status.history.filter((h) => h.status === 'success').length;
    console.log(
      chalk.gray(`Summary: ${executedCount} executed, ${status.pending.length} pending\n`)
    );

    await seedwise.destroy();
  } catch (error) {
    console.error(chalk.red(`\n✖ ${(error as Error).message}\n`));
    process.exit(1);
  }
}
