import { mkdirSync } from 'fs';
import { resolve } from 'path';
import { execSync } from 'child_process';

export interface Cycle {
  cycleId: string;
  /** Absolute path the SDK runs in (cwd). The worktree root when isolated, else repoRoot. */
  workRoot: string;
  /** Absolute path to the shared markdown pool for this cycle. */
  cycleDir: string;
  /**
   * Branch the spokes commit to. A fresh `cf-<id>` branch when worktree-isolated.
   * Hyphenated (never `cf/<id>`) so the branch is a valid aem.page subdomain label:
   * `https://<branch>--<repo>--<owner>.aem.page/` — a `/` would break the preview URL.
   */
  cycleBranch: string;
  targetBlock: string;
  /** Worktree path if one was created, else undefined (in-place run). */
  worktreePath?: string;
}

export interface CycleOptions {
  /** Create an isolated git worktree + branch for the cycle (default true). */
  worktree?: boolean;
  /** Fallback branch label when running in-place. */
  branch?: string;
}

/** Compact local timestamp: YYYYMMDD-HHmmss. */
function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
    + `-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  );
}

function git(repoRoot: string, args: string): string {
  return execSync(`git ${args}`, { cwd: repoRoot }).toString().trim();
}

/**
 * Create the shared markdown pool for one cycle. The branch/worktree IS the store
 * (PRD §2.2) — every spoke reads & writes files under `cycleDir`.
 *
 * When `worktree` is enabled (the default), the cycle runs on a fresh `cf-<id>`
 * branch inside an isolated git worktree under `.cf-worktrees/<id>`, so the Agent
 * SDK mutates a throwaway copy of the repo instead of the live checkout — the
 * Builder can edit, lint, and the operator can blow the whole thing away on failure
 * without touching the working tree. The worktree is cut from HEAD, so commit any
 * foundation/registry changes before a cycle (the cycle's own edits are committed
 * inside the worktree by the spokes / pr-author).
 */
export function createCycle(
  repoRoot: string,
  targetBlock: string,
  opts: CycleOptions = {},
): Cycle {
  const { worktree = true, branch = 'HEAD' } = opts;
  const cycleId = `${stamp(new Date())}-${targetBlock}`;

  if (worktree) {
    const worktreePath = resolve(repoRoot, '.cf-worktrees', cycleId);
    const cycleBranch = `cf-${cycleId}`;
    // Isolated checkout on a fresh branch cut from HEAD.
    git(repoRoot, `worktree add -b ${cycleBranch} "${worktreePath}" HEAD`);
    const cycleDir = resolve(worktreePath, 'cycles', cycleId);
    mkdirSync(cycleDir, { recursive: true });
    return {
      cycleId, workRoot: worktreePath, cycleDir, cycleBranch, targetBlock, worktreePath,
    };
  }

  // In-place: run on the current branch, pool under the live checkout.
  const cycleDir = resolve(repoRoot, 'cycles', cycleId);
  mkdirSync(cycleDir, { recursive: true });
  return {
    cycleId, workRoot: repoRoot, cycleDir, cycleBranch: branch, targetBlock,
  };
}

/**
 * Tear down a cycle's worktree (keeps the branch + commits). Call after a failed or
 * abandoned run to reclaim the disk; pass `force` to drop uncommitted edits too.
 */
export function removeWorktree(repoRoot: string, worktreePath: string, force = false): void {
  git(repoRoot, `worktree remove ${force ? '--force ' : ''}"${worktreePath}"`);
}
