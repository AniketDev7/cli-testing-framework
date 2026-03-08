import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git branch & checkout', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  async function repoWithCommit(): Promise<TestRepo> {
    const r = await createTestRepo();
    await r.commitFile('seed.txt', 'initial commit');
    return r;
  }

  it('default branch is main after first commit', async () => {
    repo = await repoWithCommit();
    const result = await repo.git('branch', '--show-current');

    expect(result.stdout.trim()).toBe('main');
  });

  it('creates a new branch', async () => {
    repo = await repoWithCommit();
    const result = await repo.git('branch', 'feature-x');

    expect(result.exitCode).toBe(0);

    const list = await repo.git('branch');
    expect(list.stdout).toContain('feature-x');
  });

  it('lists all branches', async () => {
    repo = await repoWithCommit();
    await repo.git('branch', 'dev');
    await repo.git('branch', 'staging');
    const result = await repo.git('branch');

    expect(result.stdout).toContain('main');
    expect(result.stdout).toContain('dev');
    expect(result.stdout).toContain('staging');
  });

  it('checkout switches to another branch', async () => {
    repo = await repoWithCommit();
    await repo.git('branch', 'feature');
    const checkout = await repo.git('checkout', 'feature');

    expect(checkout.exitCode).toBe(0);

    const current = await repo.git('branch', '--show-current');
    expect(current.stdout.trim()).toBe('feature');
  });

  it('checkout -b creates and switches in one step', async () => {
    repo = await repoWithCommit();
    const result = await repo.git('checkout', '-b', 'hotfix');

    expect(result.exitCode).toBe(0);

    const current = await repo.git('branch', '--show-current');
    expect(current.stdout.trim()).toBe('hotfix');
  });

  it('deletes a merged branch', async () => {
    repo = await repoWithCommit();
    await repo.git('branch', 'temp');
    const del = await repo.git('branch', '-d', 'temp');

    expect(del.exitCode).toBe(0);

    const list = await repo.git('branch');
    expect(list.stdout).not.toContain('temp');
  });

  it('cannot delete the currently checked-out branch', async () => {
    repo = await repoWithCommit();
    const result = await repo.git('branch', '-d', 'main');

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/cannot delete.*checked out/i);
  });

  it('renames a branch with -m', async () => {
    repo = await repoWithCommit();
    await repo.git('branch', 'old-name');
    const rename = await repo.git('branch', '-m', 'old-name', 'new-name');

    expect(rename.exitCode).toBe(0);

    const list = await repo.git('branch');
    expect(list.stdout).toContain('new-name');
    expect(list.stdout).not.toContain('old-name');
  });

  it('checkout non-existent branch fails', async () => {
    repo = await repoWithCommit();
    const result = await repo.git('checkout', 'no-such-branch');

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/did not match|pathspec|not a commit/i);
  });

  it('branches diverge with independent commits', async () => {
    repo = await repoWithCommit();
    await repo.git('checkout', '-b', 'feature');
    await repo.commitFile('feature.txt', 'feature work');

    await repo.git('checkout', 'main');
    await repo.commitFile('main.txt', 'main work');

    const featureLog = await repo.git('log', '--oneline', 'feature');
    const mainLog = await repo.git('log', '--oneline', 'main');

    expect(featureLog.stdout).toContain('feature work');
    expect(featureLog.stdout).not.toContain('main work');
    expect(mainLog.stdout).toContain('main work');
    expect(mainLog.stdout).not.toContain('feature work');
  });
});
