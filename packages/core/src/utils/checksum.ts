/**
 * Checksum Calculator
 * Used for 'changed' mode to detect file modifications
 */

import { createHash } from 'crypto';
import { readFile } from 'fs/promises';

/**
 * Calculate SHA-256 checksum of a file
 */
export async function calculateChecksum(filePath: string): Promise<string> {
  const content = await readFile(filePath, 'utf-8');
  return createHash('sha256').update(content).digest('hex');
}

/**
 * Calculate checksum from string content
 */
export function checksumFromContent(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}
