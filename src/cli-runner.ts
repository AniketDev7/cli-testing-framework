import { spawn, SpawnOptions } from 'child_process';
import { config } from './config';

export interface CliResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/**
 * Run any CLI command and capture exit code, stdout, stderr.
 * Uses Node's built-in child_process.spawn for reliable exit-code handling.
 */
export function runCli(
  command: string,
  args: string[],
  options?: { cwd?: string; env?: Record<string, string>; timeout?: number }
): Promise<CliResult> {
  return new Promise((resolve) => {
    const spawnOpts: SpawnOptions = {
      cwd: options?.cwd,
      env: { ...process.env, ...options?.env },
    };

    const proc = spawn(command, args, spawnOpts);

    let stdout = '';
    let stderr = '';

    proc.stdout?.on('data', (data) => { stdout += data.toString(); });
    proc.stderr?.on('data', (data) => { stderr += data.toString(); });

    const timeout = options?.timeout ?? config.commandTimeout;
    const timer = timeout
      ? setTimeout(() => {
          proc.kill('SIGTERM');
          resolve({ exitCode: 124, stdout, stderr: stderr + '\n[TIMEOUT]' });
        }, timeout)
      : null;

    proc.on('close', (code) => {
      if (timer) clearTimeout(timer);
      resolve({
        exitCode: code ?? 0,
        stdout: stdout.trimEnd(),
        stderr: stderr.trimEnd(),
      });
    });

    proc.on('error', (err) => {
      if (timer) clearTimeout(timer);
      resolve({ exitCode: 127, stdout: '', stderr: err.message });
    });
  });
}

/**
 * Convenience wrapper that runs `git <args>` in a given working directory.
 * Uses the git binary from config and injects env flags to isolate tests
 * from the user's global git config.
 */
export function runGit(
  args: string[],
  options?: { cwd?: string; env?: Record<string, string> }
): Promise<CliResult> {
  return runCli(config.gitBin, args, {
    ...options,
    env: {
      GIT_CONFIG_NOSYSTEM: '1',
      GIT_TERMINAL_PROMPT: '0',
      ...options?.env,
    },
  });
}
