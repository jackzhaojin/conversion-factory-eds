import { appendFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import type { SDKMessage } from '@anthropic-ai/claude-agent-sdk';

/**
 * Local observability for a cycle. The streamed SDK transcript is ephemeral; this
 * persists it so you can answer "which CRO lens did the Analyst actually load?" and
 * "did the Builder really open the page in a browser?" after the run.
 *
 * Two artifacts under CYCLE_DIR:
 *  - `trace.jsonl` — one structured line per event (machine-readable).
 *  - `trace.md`    — a human timeline (tool + skill calls, who called them, cost).
 *
 * Every event is tagged with a `kind` so skill loads and browser checks stand out:
 *   skill-load  — a CRO lens SKILL.md was Read (the Analyst's survey)
 *   skill       — the Skill tool was invoked (e.g. playwright-cli)
 *   browser     — a Playwright/preview tool was used (Builder/Validator "looked at it")
 *   subagent    — a spoke was dispatched via Task
 *   shell · read · write · search · other
 */

const dim = (s: string) => `\x1b[2m${s}\x1b[0m`;
const bold = (s: string) => `\x1b[1m${s}\x1b[0m`;

type ToolKind =
  | 'subagent' | 'skill-load' | 'skill' | 'browser'
  | 'read' | 'write' | 'search' | 'shell' | 'other';

function classifyTool(name: string, input: Record<string, unknown>): { kind: ToolKind; summary: string } {
  const s = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v));
  switch (name) {
    case 'Task': {
      const sub = s(input.subagent_type) || s(input.description) || '?';
      return { kind: 'subagent', summary: sub };
    }
    case 'Skill':
      return { kind: 'skill', summary: s(input.command) || s(input.skill) || '?' };
    case 'Read': {
      const f = s(input.file_path);
      if (/\.claude\/skills\/.+\/SKILL\.md$/.test(f)) {
        const lens = f.replace(/.*\.claude\/skills\//, '').replace(/\/SKILL\.md$/, '');
        return { kind: 'skill-load', summary: lens };
      }
      return { kind: 'read', summary: f };
    }
    case 'Write':
    case 'Edit':
    case 'MultiEdit':
      return { kind: 'write', summary: s(input.file_path) };
    case 'Bash': {
      const cmd = s(input.command);
      if (/playwright|aem(-cli)?\s+up|localhost:3000|screenshot/i.test(cmd)) {
        return { kind: 'browser', summary: cmd.slice(0, 120) };
      }
      return { kind: 'shell', summary: cmd.slice(0, 120) };
    }
    case 'Grep':
    case 'Glob':
      return { kind: 'search', summary: s(input.pattern) || s(input.query) };
    default:
      if (/^mcp__.*(browser|preview|playwright)/i.test(name)) {
        return { kind: 'browser', summary: name.replace(/^mcp__[^_]*__/, '') };
      }
      return { kind: 'other', summary: name };
  }
}

const KIND_ICON: Record<ToolKind, string> = {
  subagent: '⇢', 'skill-load': '📖', skill: '🛠', browser: '🌐',
  read: '·', write: '✎', search: '🔎', shell: '$', other: '·',
};

export class CycleTracer {
  private jsonl: string;

  private md: string;

  private started = Date.now();

  private counts: Record<string, number> = {};

  constructor(cycleDir: string, meta: Record<string, string>) {
    this.jsonl = resolve(cycleDir, 'trace.jsonl');
    this.md = resolve(cycleDir, 'trace.md');
    writeFileSync(this.jsonl, '');
    writeFileSync(
      this.md,
      `# Cycle trace — ${meta.cycleId ?? ''}\n\n`
      + Object.entries(meta).map(([k, v]) => `- **${k}:** ${v}`).join('\n')
      + '\n\n## Timeline\n\n',
    );
  }

  private write(event: Record<string, unknown>): void {
    appendFileSync(this.jsonl, `${JSON.stringify({ t: Date.now() - this.started, ...event })}\n`);
  }

  private line(text: string): void {
    appendFileSync(this.md, `${text}\n`);
  }

  /** Record + pretty-print one streamed SDK message. Returns nothing; side-effects only. */
  record(message: SDKMessage): void {
    if (message.type === 'assistant') {
      const fromSub = message.parent_tool_use_id ? '   ↳ ' : '';
      const actor = message.parent_tool_use_id ? 'subagent' : 'coordinator';
      const content = (message.message as { content?: unknown }).content;
      if (!Array.isArray(content)) return;
      for (const raw of content) {
        const block = raw as { type: string; text?: string; name?: string; input?: Record<string, unknown> };
        if (block.type === 'text' && block.text && block.text.trim()) {
          process.stdout.write(`${fromSub}${block.text.trim()}\n`);
        } else if (block.type === 'tool_use') {
          const { kind, summary } = classifyTool(block.name ?? 'tool', block.input ?? {});
          this.counts[kind] = (this.counts[kind] ?? 0) + 1;
          this.write({
            event: 'tool_use', actor, tool: block.name, kind, summary,
          });
          const label = kind === 'subagent'
            ? `Task → ${bold(summary)}`
            : `${KIND_ICON[kind]} ${block.name} ${dim(summary)}`;
          process.stdout.write(`${fromSub}${dim('· ')}${label}\n`);
          this.line(`- ${fromSub ? '  ' : ''}\`${kind}\` **${block.name}** — ${summary}`);
        }
      }
    } else if (message.type === 'result') {
      const r = message as unknown as {
        subtype: string; result?: string; total_cost_usd?: number;
        duration_ms?: number; num_turns?: number;
        usage?: { input_tokens?: number; output_tokens?: number };
      };
      this.write({
        event: 'result',
        subtype: r.subtype,
        cost_usd: r.total_cost_usd,
        duration_ms: r.duration_ms,
        num_turns: r.num_turns,
        tokens: r.usage,
        tool_counts: this.counts,
      });
      const summary = `cost $${(r.total_cost_usd ?? 0).toFixed(4)} · `
        + `${r.num_turns ?? '?'} turns · ${((r.duration_ms ?? 0) / 1000).toFixed(1)}s · `
        + `tools ${Object.entries(this.counts).map(([k, n]) => `${k}:${n}`).join(' ')}`;
      this.line(`\n## Result (${r.subtype})\n\n${summary}\n`);
      if (r.subtype === 'success') {
        process.stdout.write(`\n${'═'.repeat(64)}\n${r.result}\n`);
      } else {
        process.stderr.write(`\n❌ result: ${r.subtype}\n`);
      }
      process.stdout.write(`${dim(summary)}\n`);
    }
  }
}
