import { query, type SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { loadConfig, RUNTIME_DIR } from './config.js';
import { createCycle } from './cycle.js';
import { CycleTracer } from './tracer.js';

/**
 * Conversion Factory — Phase 1 entry point.
 *
 * The COORDINATOR is the main agent (this `query()` call). It owns control flow and
 * spawns the four spoke subagents (analyst → architect-theorist → builder → validator)
 * plus pr-author via the Task tool. Subagents live as filesystem agents in
 * `.claude/agents/` and are discovered because `settingSources` includes 'project'
 * and `cwd` is the repo root (the learnings from agent-sdk-subagents-poc).
 *
 * Usage:
 *   npm run cycle -- [block]            # full Phase 1 cycle (default block: hero)
 *   npm run smoke                       # auth + subagent-discovery check (cheap)
 *   npm run cycle -- hero --open-pr     # also let pr-author open the PR via gh
 *   npm run cycle -- hero --model opus  # heavier model for the cycle
 */

interface Cli {
  target: string;
  smoke: boolean;
  openPr: boolean;
  worktree: boolean;
  model?: string;
  maxTurns: number;
}

function parseArgs(argv: string[]): Cli {
  const cli: Cli = {
    target: 'hero', smoke: false, openPr: false, worktree: true, maxTurns: 80,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--smoke') cli.smoke = true;
    else if (a === '--open-pr') cli.openPr = true;
    else if (a === '--no-worktree') cli.worktree = false;
    else if (a === '--model') { cli.model = argv[i + 1]; i += 1; } else if (a.startsWith('--model=')) cli.model = a.slice('--model='.length);
    else if (a === '--max-turns') { cli.maxTurns = Number(argv[i + 1]); i += 1; } else if (a.startsWith('--max-turns=')) cli.maxTurns = Number(a.slice('--max-turns='.length));
    else if (a === '--target') { cli.target = argv[i + 1]; i += 1; } else if (a.startsWith('--target=')) cli.target = a.slice('--target='.length);
    else if (!a.startsWith('-')) cli.target = a;
  }
  return cli;
}

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;

/** Print one streamed SDK message: assistant text, tool calls (esp. Task), results. */
function printMessage(message: SDKMessage): void {
  if (message.type === 'assistant') {
    const fromSub = message.parent_tool_use_id ? '   ↳ ' : '';
    const content = (message.message as { content?: unknown }).content;
    if (!Array.isArray(content)) return;
    for (const raw of content) {
      const block = raw as { type: string; text?: string; name?: string; input?: Record<string, unknown> };
      if (block.type === 'text' && block.text && block.text.trim()) {
        process.stdout.write(`${fromSub}${block.text.trim()}\n`);
      } else if (block.type === 'tool_use') {
        let label = block.name ?? 'tool';
        if (block.name === 'Task' && block.input) {
          const sub = (block.input.subagent_type as string) ?? (block.input.description as string) ?? '?';
          label = `Task → ${bold(String(sub))}`;
        }
        process.stdout.write(`${fromSub}${dim(`· ${label}`)}\n`);
      }
    }
  } else if (message.type === 'result') {
    if (message.subtype === 'success') {
      process.stdout.write(`\n${'═'.repeat(64)}\n${message.result}\n`);
    } else {
      process.stderr.write(`\n❌ result: ${message.subtype}\n`);
    }
  }
}

async function runSmoke(model: string, repoRoot: string): Promise<void> {
  process.stdout.write(`${bold('Conversion Factory — smoke test')}\n`);
  process.stdout.write(`model: ${model} · cwd: ${repoRoot}\n${'─'.repeat(64)}\n`);
  const stream = query({
    prompt:
      'This is a wiring smoke test. List the custom subagents you can invoke via the '
      + 'Task tool (the ones defined in .claude/agents/), one name per line. Then stop. '
      + 'Do NOT invoke any of them and do NOT read other files.',
    options: {
      model,
      cwd: repoRoot,
      settingSources: ['project'],
      allowedTools: ['Task'],
      maxTurns: 2,
      permissionMode: 'bypassPermissions',
      allowDangerouslySkipPermissions: true,
    },
  });
  for await (const message of stream) printMessage(message);
}

async function runCycle(cli: Cli, model: string, repoRoot: string, branch: string): Promise<void> {
  const cycle = createCycle(repoRoot, cli.target, { worktree: cli.worktree, branch });
  const coordinatorPrompt = readFileSync(resolve(RUNTIME_DIR, 'prompts', 'coordinator.md'), 'utf8');

  process.stdout.write(`${bold('Conversion Factory — Phase 1 cycle')}\n`);
  process.stdout.write(
    `cycle: ${cycle.cycleId}\n`
    + `block: ${cycle.targetBlock} · branch: ${cycle.cycleBranch} · model: ${model}\n`
    + `cwd: ${cycle.workRoot}${cycle.worktreePath ? dim(' (isolated worktree)') : dim(' (in-place)')}\n`
    + `store: ${cycle.cycleDir}\n${'─'.repeat(64)}\n`,
  );

  const tracer = new CycleTracer(cycle.cycleDir, {
    cycleId: cycle.cycleId,
    block: cycle.targetBlock,
    branch: cycle.cycleBranch,
    model,
    cwd: cycle.workRoot,
  });

  const context = [
    'Begin the Phase 1 cycle now. Use these exact values:',
    '',
    `CYCLE_ID: ${cycle.cycleId}`,
    `CYCLE_DIR: ${cycle.cycleDir}`,
    `CYCLE_BRANCH: ${cycle.cycleBranch}`,
    `TARGET_BLOCK: ${cycle.targetBlock}`,
    `REPO_ROOT: ${cycle.workRoot}`,
    '',
    cli.openPr
      ? 'PR opening is ENABLED for this run: instruct pr-author to open the PR via gh if available.'
      : 'PR opening is DISABLED: pr-author writes pr-body.md and stops (Phase 1 default).',
  ].join('\n');

  const stream = query({
    prompt: context,
    options: {
      model,
      cwd: cycle.workRoot,
      settingSources: ['project'],
      systemPrompt: { type: 'preset', preset: 'claude_code', append: coordinatorPrompt },
      allowedTools: ['Task', 'Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep'],
      maxTurns: cli.maxTurns,
      permissionMode: 'bypassPermissions',
      allowDangerouslySkipPermissions: true,
    },
  });
  for await (const message of stream) tracer.record(message);

  process.stdout.write(`\n${dim(`artifacts + trace under ${cycle.cycleDir}`)}\n`);
  if (cycle.worktreePath) {
    process.stdout.write(
      `${dim(`worktree: ${cycle.worktreePath} (branch ${cycle.cycleBranch}) — `)}`
      + `${dim('inspect it, then: git worktree remove --force ')}${cycle.worktreePath}\n`,
    );
  }
}

async function main(): Promise<void> {
  const cli = parseArgs(process.argv.slice(2));
  const cfg = loadConfig(cli.model);
  process.stdout.write(`auth: ${cfg.oauthToken ? 'OAuth token' : 'API key'}\n`);

  if (cli.smoke) {
    await runSmoke(cfg.model, cfg.repoRoot);
  } else {
    await runCycle(cli, cfg.model, cfg.repoRoot, cfg.branch);
  }
}

main().catch((error) => {
  process.stderr.write(`\n❌ Fatal: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
