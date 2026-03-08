import * as fs from 'fs';
import * as path from 'path';
import { runGit, CliResult } from '../cli-runner';
import { config } from '../config';

export interface TestRepo {
  /** Absolute path to the temp repo root */
  dir: string;
  /** Create a file (with optional content) relative to repo root */
  createFile: (name: string, content?: string) => string;
  /** Read a file relative to repo root */
  readFile: (name: string) => string;
  /** Check if a file exists relative to repo root */
  fileExists: (name: string) => boolean;
  /** Run `git <args>` inside this repo */
  git: (...args: string[]) => Promise<CliResult>;
  /** Stage a file and commit with a message (convenience) */
  commitFile: (name: string, message: string, content?: string) => Promise<CliResult>;
  /** Remove the temp directory (skipped when GIT_TEST_KEEP_TMP=true) */
  cleanup: () => void;
}

/**
 * Creates an isolated temp directory with an optionally-initialized git repo.
 * Every test gets its own directory so tests never interfere with each other.
 *
 * Config values (branch name, author, tmp root, etc.) are read from
 * src/config.ts, which in turn reads from environment variables.
 */
export async function createTestRepo(
  options?: { init?: boolean }
): Promise<TestRepo> {
  const shouldInit = options?.init !== false;
  const dir = fs.mkdtempSync(path.join(config.tmpRoot, config.tmpPrefix));

  const repo: TestRepo = {
    dir,

    createFile(name: string, content?: string): string {
      const filePath = path.join(dir, name);
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, content ?? `content of ${name}\n`);
      return filePath;
    },

    readFile(name: string): string {
      return fs.readFileSync(path.join(dir, name), 'utf-8');
    },

    fileExists(name: string): boolean {
      return fs.existsSync(path.join(dir, name));
    },

    git(...args: string[]): Promise<CliResult> {
      return runGit(args, { cwd: dir });
    },

    async commitFile(name: string, message: string, content?: string): Promise<CliResult> {
      this.createFile(name, content);
      await runGit(['add', name], { cwd: dir });
      return runGit(['commit', '-m', message], { cwd: dir });
    },

    cleanup(): void {
      if (config.keepTmpDirs) {
        console.log(`[keepTmpDirs] preserved: ${dir}`);
        return;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };

  if (shouldInit) {
    await repo.git('init', '-b', config.defaultBranch);
    await repo.git('config', 'user.email', config.authorEmail);
    await repo.git('config', 'user.name', config.authorName);
  }

  return repo;
}
