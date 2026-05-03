/**
 * Logger Utility
 */

import chalk from 'chalk';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug: (message: string) => void;
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
  success: (message: string) => void;
}

export function createLogger(verbose = false): Logger {
  return {
    debug: (message: string) => {
      if (verbose) {
        console.log(chalk.gray(`[debug] ${message}`));
      }
    },
    info: (message: string) => {
      console.log(message);
    },
    warn: (message: string) => {
      console.log(chalk.yellow(`⚠ ${message}`));
    },
    error: (message: string) => {
      console.error(chalk.red(`✖ ${message}`));
    },
    success: (message: string) => {
      console.log(chalk.green(`✓ ${message}`));
    },
  };
}
