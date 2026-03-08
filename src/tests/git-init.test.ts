import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { runGit } from '../cli-runner';
import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git init', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  it('initializes a new repository', async () => {
    repo = await createTestRepo({ init: false });
    const result = await repo.git('init', '-b', 'main');

    expect(result.exitCode).toBe(0);
    expect(result.stdout + result.stderr).toMatch(/initialized/i);
  });

  it('creates a .git directory', async () => {
    repo = await createTestRepo();

    expect(fs.existsSync(path.join(repo.dir, '.git'))).toBe(true);
    expect(fs.statSync(path.join(repo.dir, '.git')).isDirectory()).toBe(true);
  });

  it('fresh repo status reports no commits yet', async () => {
    repo = await createTestRepo();
    const result = await repo.git('status');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toMatch(/nothing to commit|no commits yet/i);
  });

  it('re-initializing an existing repo is safe', async () => {
    repo = await createTestRepo();
    const result = await repo.git('init');

    expect(result.exitCode).toBe(0);
    expect(result.stdout + result.stderr).toMatch(/reinitialized/i);
  });

  it('init with --bare creates a bare repository', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-e2e-bare-'));
    const result = await runGit(['init', '--bare', dir]);

    expect(result.exitCode).toBe(0);
    // bare repos store HEAD directly in root, not inside .git/
    expect(fs.existsSync(path.join(dir, 'HEAD'))).toBe(true);
    expect(fs.existsSync(path.join(dir, 'refs'))).toBe(true);

    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('creates the correct default branch', async () => {
    repo = await createTestRepo();
    repo.createFile('init.txt');
    await repo.git('add', '.');
    await repo.git('commit', '-m', 'first');

    const result = await repo.git('branch', '--show-current');

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('main');
  });
});
