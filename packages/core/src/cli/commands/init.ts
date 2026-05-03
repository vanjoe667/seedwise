/**
 * Init Command
 * Initialize Seedwise in a project
 */

import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import chalk from 'chalk';
import { findConfigFile, generateConfigTemplate } from '../../config/loader.js';

interface InitOptions {
  adapter: string;
  seedsDir: string;
  force?: boolean;
}

export async function initCommand(options: InitOptions): Promise<void> {
  const cwd = process.cwd();

  console.log(chalk.cyan('\n🌱 Initializing Seedwise...\n'));

  // Check for existing config
  const existingConfig = findConfigFile(cwd);
  if (existingConfig && !options.force) {
    console.log(chalk.yellow(`Config file already exists: ${existingConfig}`));
    console.log(chalk.gray('Use --force to overwrite\n'));
    return;
  }

  // Create config file
  const configPath = join(cwd, 'seedwise.config.js');
  const configContent = generateConfigTemplate(options.adapter);
  writeFileSync(configPath, configContent);
  console.log(chalk.green(`✓ Created ${configPath}`));

  // Create seeds directory
  const seedsDir = join(cwd, options.seedsDir);
  if (!existsSync(seedsDir)) {
    mkdirSync(seedsDir, { recursive: true });
    console.log(chalk.green(`✓ Created ${seedsDir}/`));

    // Create example seed
    const exampleSeed = `// Example seed file
// Run: npx seedwise run

export const config = {
  mode: 'once',
  description: 'Example seed',
};

export async function seed(db) {
  // Your seeding logic here
  // Example for Knex:
  // await db('users').insert({ name: 'Admin', email: 'admin@example.com' });
  
  console.log('Example seed executed!');
}
`;
    writeFileSync(join(seedsDir, '001_example.ts'), exampleSeed);
    console.log(chalk.green(`✓ Created example seed file`));
  } else {
    console.log(chalk.gray(`  Seeds directory already exists: ${seedsDir}/`));
  }

  console.log(chalk.cyan('\n✨ Seedwise initialized!\n'));
  console.log('Next steps:');
  console.log(chalk.gray(`  1. Install the adapter: npm install @seedwise/${options.adapter}`));
  console.log(chalk.gray('  2. Create seeds: npx seedwise create <name>'));
  console.log(chalk.gray('  3. Run seeds: npx seedwise run\n'));
}
