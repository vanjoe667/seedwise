/**
 * Configuration Schema
 * Validation using Zod
 */

import { z } from 'zod';

export const seedwiseConfigSchema = z.object({
  adapter: z.string().default('knex'),
  connection: z.string().default('./knexfile.js'),
  seedsDir: z.string().default('./seeds'),
  historyTable: z.string().default('_seedwise_history'),
  lockTable: z.string().default('_seedwise_lock'),
  timeout: z.number().positive().default(30000),
  lockTimeout: z.number().positive().default(60000),
  extensions: z.array(z.string()).default(['.js', '.ts']),
  sortBy: z.enum(['filename', 'dependency']).default('filename'),
  allowedEnvironments: z.array(z.string()).default([]),
  verbose: z.boolean().default(false),
});

export const seedConfigSchema = z.object({
  mode: z.enum(['once', 'always', 'changed', 'manual']).default('once'),
  environments: z.array(z.string()).optional(),
  excludeEnvironments: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  dependsOn: z.array(z.string()).optional(),
  transaction: z.boolean().default(true),
  timeout: z.number().positive().optional(),
  idempotent: z.boolean().default(false),
  description: z.string().optional(),
});

export type ValidatedSeedwiseConfig = z.infer<typeof seedwiseConfigSchema>;
export type ValidatedSeedConfig = z.infer<typeof seedConfigSchema>;
