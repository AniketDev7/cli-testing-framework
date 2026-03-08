import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { runGit } from '../cli-runner';
import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git error handling & edge cases', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  it('status in a non-repo directory fails', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'git-e2e-norepo-'));
    const result = await runGit(['status'], { cwd: dir });

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/not a git repository/i);

    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('invalid subcommand returns an error', async () => {
    repo = await createTestRepo();
    const result = await repo.git('foobar');

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/is not a git command/i);
  });

  it('commit with nothing staged and no --allow-empty fails', async () => {
    repo = await createTestRepo();
    await repo.commitFile('seed.txt', 'seed');
    const result = await repo.git('commit', '-m', 'should fail');

    expect(result.exitCode).not.toBe(0);
  });

  it('log on a repo with zero commits fails', async () => {
    repo = await createTestRepo();
    const result = await repo.git('log');

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/does not have any commits yet|bad default revision/i);
  });

  it('checkout a non-existent file path fails', async () => {
    repo = await createTestRepo();
    await repo.commitFile('real.txt', 'seed');
    const result = await repo.git('checkout', '--', 'ghost.txt');

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/did not match|pathspec/i);
  });

  it('branch delete on unmerged branch requires -D', async () => {
    repo = await createTestRepo();
    await repo.commitFile('seed.txt', 'seed');

    await repo.git('checkout', '-b', 'unmerged');
    await repo.commitFile('unmerged.txt', 'unmerged work');

    await repo.git('checkout', 'main');

    const softDelete = await repo.git('branch', '-d', 'unmerged');
    expect(softDelete.exitCode).not.toBe(0);
    expect(softDelete.stderr).toMatch(/not fully merged/i);

    const forceDelete = await repo.git('branch', '-D', 'unmerged');
    expect(forceDelete.exitCode).toBe(0);
  });

  it('adding a path outside the repo fails', async () => {
    repo = await createTestRepo();
    const outsideFile = path.join(os.tmpdir(), 'outside-' + Date.now() + '.txt');
    fs.writeFileSync(outsideFile, 'outside');

    const result = await repo.git('add', outsideFile);
    expect(result.exitCode).not.toBe(0);

    fs.unlinkSync(outsideFile);
  });
});
