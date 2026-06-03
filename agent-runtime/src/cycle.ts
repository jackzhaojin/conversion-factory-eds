import { mkdirSync } from 'fs';
import { resolve } from 'path';

export interface Cycle {
  cycleId: string;
  cycleDir: string;
  cycleBranch: string;
  targetBlock: string;
}

/** Compact local timestamp: YYYYMMDD-HHmmss. */
function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
    + `-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

/**
 * Create the shared markdown pool for one cycle. The branch/worktree IS the store
 * (PRD §2.2) — every spoke reads & writes files under `cycleDir`.
 */
export function createCycle(repoRoot: string, targetBlock: string, branch: string): Cycle {
  const cycleId = `${stamp(new Date())}-${targetBlock}`;
  const cycleDir = resolve(repoRoot, 'cycles', cycleId);
  mkdirSync(cycleDir, { recursive: true });
  return {
    cycleId, cycleDir, cycleBranch: branch, targetBlock,
  };
}
