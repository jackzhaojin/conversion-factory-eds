import { config as loadDotenv } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** agent-runtime/ — holds the single shared, gitignored `.env`. */
export const RUNTIME_DIR = resolve(__dirname, '..');
/** Repo root — the cwd the SDK needs so it discovers `.claude/agents/`. */
export const REPO_ROOT = resolve(__dirname, '..', '..');

// Load the single shared credential file regardless of where node was launched.
loadDotenv({ path: resolve(RUNTIME_DIR, '.env') });

export interface RuntimeConfig {
  oauthToken?: string;
  apiKey?: string;
  model: string;
  repoRoot: string;
  branch: string;
}

/**
 * Resolve auth + model from the shared env. Exits with a helpful message if no
 * credential is present — this runtime authenticates the Agent SDK via the
 * Claude Pro/Max OAuth token (the way Jack runs the SDK), API key as fallback.
 */
export function loadConfig(modelOverride?: string): RuntimeConfig {
  const oauthToken = process.env.CLAUDE_CODE_OAUTH_TOKEN;
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!oauthToken && !apiKey) {
    process.stderr.write(
      '\n❌ No authentication credentials found.\n'
      + `Expected CLAUDE_CODE_OAUTH_TOKEN (or ANTHROPIC_API_KEY) in ${resolve(RUNTIME_DIR, '.env')}.\n`
      + 'Run `claude setup-token` to mint an OAuth token (Claude Pro/Max).\n\n',
    );
    process.exit(1);
  }

  // Default to the alias 'sonnet' (resolves under OAuth); override to 'opus' for the
  // heaviest Analyst-driven cycles, or 'haiku' for cheap smoke runs.
  const model = modelOverride || process.env.MODEL || 'sonnet';

  let branch = 'HEAD';
  try {
    branch = execSync('git rev-parse --abbrev-ref HEAD', { cwd: REPO_ROOT })
      .toString().trim() || 'HEAD';
  } catch {
    /* not a git checkout / git unavailable — leave as HEAD */
  }

  return {
    oauthToken, apiKey, model, repoRoot: REPO_ROOT, branch,
  };
}
