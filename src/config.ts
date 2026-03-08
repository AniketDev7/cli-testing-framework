import * as path from 'path';
import * as os from 'os';

/**
 * Centralised configuration for the CLI E2E framework.
 * Every value can be overridden via environment variables.
 */
export const config = {
  /** Path to the git binary (default: "git" from PATH) */
  gitBin: process.env.GIT_BIN || 'git',

  /** Default branch name used when initialising test repos */
  defaultBranch: process.env.GIT_DEFAULT_BRANCH || 'main',

  /** Test author identity */
  authorName: process.env.GIT_TEST_AUTHOR_NAME || 'Test User',
  authorEmail: process.env.GIT_TEST_AUTHOR_EMAIL || 'test@example.com',

  /** Root directory for temp repos (default: OS temp dir) */
  tmpRoot: process.env.GIT_TEST_TMP_ROOT || os.tmpdir(),

  /** Prefix for temp repo directories */
  tmpPrefix: 'git-e2e-',

  /** Keep temp directories after tests for debugging (set to "true" to enable) */
  keepTmpDirs: process.env.GIT_TEST_KEEP_TMP === 'true',

  /** Timeout in ms for individual CLI commands */
  commandTimeout: parseInt(process.env.GIT_TEST_CMD_TIMEOUT || '10000', 10),
};
