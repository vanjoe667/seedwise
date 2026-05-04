/**
 * @seedwise/core
 * Smart database seeding with run-once tracking
 */

// Main class
export { Seedwise } from './seedwise.js';
export type { SeedwiseOptions } from './seedwise.js';

// Types
export type {
  SeedMode,
  SeedStatus,
  SeedConfig,
  SeedFunction,
  SeedFile,
  SeedRecord,
  SeedRecordInput,
  SeedwiseConfig,
  ResolvedSeedwiseConfig,
  RunOptions,
  RunResult,
  SeedResult,
  StatusResult,
} from './types/index.js';

// Adapter interface
export type { SeedAdapter, AdapterOptions } from './adapter/interface.js';

// Config
export {
  loadConfig,
  findConfigFile,
  generateConfigTemplate,
} from './config/loader.js';
export { DEFAULT_CONFIG, DEFAULT_SEED_CONFIG } from './config/defaults.js';
export { seedwiseConfigSchema, seedConfigSchema } from './config/schema.js';

// Discovery
export {
  discoverSeeds,
  parseSeedFile,
  filterByEnvironment,
  filterByTags,
  filterByName,
} from './discovery/finder.js';
export { sortByDependencies, validateDependencies } from './discovery/sorter.js';

// Engine
export { SeedRunner } from './engine/runner.js';
export { executeSeed } from './engine/executor.js';

// Utils
export { calculateChecksum, checksumFromContent } from './utils/checksum.js';
export { createLogger } from './utils/logger.js';
export type { Logger, LogLevel } from './utils/logger.js';

// Errors
export {
  SeedwiseError,
  ConfigNotFoundError,
  InvalidConfigError,
  AdapterNotFoundError,
  LockTimeoutError,
  CircularDependencyError,
  SeedNotFoundError,
  SeedExecutionError,
  SeedTimeoutError,
  DependencyNotFoundError,
} from './utils/errors.js';
