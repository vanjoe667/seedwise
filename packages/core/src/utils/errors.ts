/**
 * Seedwise Custom Errors
 */

export class SeedwiseError extends Error {
  constructor(
    message: string,
    public code: string
  ) {
    super(message);
    this.name = 'SeedwiseError';
    Error.captureStackTrace?.(this, this.constructor);
  }
}

export class ConfigNotFoundError extends SeedwiseError {
  constructor(cwd: string) {
    super(`Config file not found in ${cwd}. Run 'seedwise init' first.`, 'CONFIG_NOT_FOUND');
  }
}

export class InvalidConfigError extends SeedwiseError {
  constructor(message: string) {
    super(`Invalid configuration: ${message}`, 'INVALID_CONFIG');
  }
}

export class AdapterNotFoundError extends SeedwiseError {
  constructor(adapter: string) {
    super(
      `Adapter '@seedwise/${adapter}' not found. Install it with: npm install @seedwise/${adapter}`,
      'ADAPTER_NOT_FOUND'
    );
  }
}

export class LockTimeoutError extends SeedwiseError {
  constructor() {
    super('Failed to acquire lock: another process is seeding. Use `seedwise unlock` to force release.', 'LOCK_TIMEOUT');
  }
}

export class CircularDependencyError extends SeedwiseError {
  constructor(seeds: string[]) {
    super(`Circular dependency detected: ${seeds.join(' → ')}`, 'CIRCULAR_DEPENDENCY');
  }
}

export class SeedNotFoundError extends SeedwiseError {
  constructor(seedName: string) {
    super(`Seed '${seedName}' not found`, 'SEED_NOT_FOUND');
  }
}

export class SeedExecutionError extends SeedwiseError {
  public cause: Error;

  constructor(seedName: string, cause: Error) {
    super(`Seed '${seedName}' failed: ${cause.message}`, 'SEED_EXECUTION_FAILED');
    this.cause = cause;
  }
}

export class SeedTimeoutError extends SeedwiseError {
  constructor(seedName: string, timeout: number) {
    super(`Seed '${seedName}' exceeded timeout of ${timeout}ms`, 'SEED_TIMEOUT');
  }
}

export class DependencyNotFoundError extends SeedwiseError {
  constructor(seedName: string, dependency: string) {
    super(`Seed '${seedName}' depends on '${dependency}' which does not exist`, 'DEPENDENCY_NOT_FOUND');
  }
}
