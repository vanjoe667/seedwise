/**
 * Dependency Sorter
 * Topological sort of seeds based on dependsOn
 */

import type { SeedFile } from '../types/index.js';
import { CircularDependencyError, DependencyNotFoundError } from '../utils/errors.js';

/**
 * Sort seeds by dependencies using topological sort (Kahn's algorithm)
 */
export function sortByDependencies(seeds: SeedFile[]): SeedFile[] {
  const seedMap = new Map<string, SeedFile>();
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  // Initialize
  for (const seed of seeds) {
    seedMap.set(seed.name, seed);
    inDegree.set(seed.name, 0);
    adjacency.set(seed.name, []);
  }

  // Build graph
  for (const seed of seeds) {
    const deps = seed.config.dependsOn || [];

    for (const dep of deps) {
      if (!seedMap.has(dep)) {
        throw new DependencyNotFoundError(seed.name, dep);
      }

      // dep -> seed (dep must come before seed)
      adjacency.get(dep)!.push(seed.name);
      inDegree.set(seed.name, inDegree.get(seed.name)! + 1);
    }
  }

  // Find all nodes with no incoming edges
  const queue: string[] = [];
  for (const [name, degree] of inDegree) {
    if (degree === 0) {
      queue.push(name);
    }
  }

  // Process queue
  const sorted: SeedFile[] = [];

  while (queue.length > 0) {
    // Sort queue to maintain filename order for seeds at same level
    queue.sort();
    const name = queue.shift()!;
    sorted.push(seedMap.get(name)!);

    for (const neighbor of adjacency.get(name)!) {
      inDegree.set(neighbor, inDegree.get(neighbor)! - 1);
      if (inDegree.get(neighbor) === 0) {
        queue.push(neighbor);
      }
    }
  }

  // Check for cycles
  if (sorted.length !== seeds.length) {
    const remaining = seeds
      .filter((s) => !sorted.includes(s))
      .map((s) => s.name);
    throw new CircularDependencyError(remaining);
  }

  return sorted;
}

/**
 * Validate dependencies exist
 */
export function validateDependencies(seeds: SeedFile[]): void {
  const seedNames = new Set(seeds.map((s) => s.name));

  for (const seed of seeds) {
    const deps = seed.config.dependsOn || [];
    for (const dep of deps) {
      if (!seedNames.has(dep)) {
        throw new DependencyNotFoundError(seed.name, dep);
      }
    }
  }
}
