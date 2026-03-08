import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git merge', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  it('fast-forward merge when main has no new commits', async () => {
    repo = await createTestRepo();
    await repo.commitFile('base.txt', 'base');

    await repo.git('checkout', '-b', 'feature');
    await repo.commitFile('feature.txt', 'feature work');

    await repo.git('checkout', 'main');
    const merge = await repo.git('merge', 'feature');

    expect(merge.exitCode).toBe(0);
    expect(merge.stdout + merge.stderr).toMatch(/fast-forward/i);
    expect(repo.fileExists('feature.txt')).toBe(true);
  });

  it('three-way merge creates a merge commit', async () => {
    repo = await createTestRepo();
    await repo.commitFile('base.txt', 'base');

    await repo.git('checkout', '-b', 'feature');
    await repo.commitFile('feature.txt', 'feature side');

    await repo.git('checkout', 'main');
    await repo.commitFile('main-only.txt', 'main side');

    const merge = await repo.git('merge', 'feature', '--no-edit');

    expect(merge.exitCode).toBe(0);
    expect(repo.fileExists('feature.txt')).toBe(true);
    expect(repo.fileExists('main-only.txt')).toBe(true);

    const log = await repo.git('log', '-1', '--format=%s');
    expect(log.stdout).toMatch(/merge/i);
  });

  it('detects a merge conflict', async () => {
    repo = await createTestRepo();
    await repo.commitFile('conflict.txt', 'base', 'base content\n');

    await repo.git('checkout', '-b', 'branch-a');
    repo.createFile('conflict.txt', 'branch-a version\n');
    await repo.git('add', 'conflict.txt');
    await repo.git('commit', '-m', 'branch-a edit');

    await repo.git('checkout', 'main');
    repo.createFile('conflict.txt', 'main version\n');
    await repo.git('add', 'conflict.txt');
    await repo.git('commit', '-m', 'main edit');

    const merge = await repo.git('merge', 'branch-a');

    expect(merge.exitCode).not.toBe(0);
    expect(merge.stdout + merge.stderr).toMatch(/conflict|merge conflict/i);
  });

  it('merge --abort cancels a conflicted merge', async () => {
    repo = await createTestRepo();
    await repo.commitFile('conflict.txt', 'base', 'original\n');

    await repo.git('checkout', '-b', 'other');
    repo.createFile('conflict.txt', 'other side\n');
    await repo.git('add', 'conflict.txt');
    await repo.git('commit', '-m', 'other change');

    await repo.git('checkout', 'main');
    repo.createFile('conflict.txt', 'main side\n');
    await repo.git('add', 'conflict.txt');
    await repo.git('commit', '-m', 'main change');

    await repo.git('merge', 'other');
    const abort = await repo.git('merge', '--abort');

    expect(abort.exitCode).toBe(0);

    const content = repo.readFile('conflict.txt');
    expect(content).toBe('main side\n');
  });
});
