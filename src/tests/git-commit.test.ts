import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git commit', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  it('creates a commit with a message', async () => {
    repo = await createTestRepo();
    const result = await repo.commitFile('file.txt', 'initial commit');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('initial commit');
  });

  it('commit appears in the log', async () => {
    repo = await createTestRepo();
    await repo.commitFile('file.txt', 'first commit');
    const log = await repo.git('log', '--oneline');

    expect(log.exitCode).toBe(0);
    expect(log.stdout).toContain('first commit');
  });

  it('fails when nothing is staged', async () => {
    repo = await createTestRepo();
    await repo.commitFile('seed.txt', 'seed');
    const result = await repo.git('commit', '-m', 'empty');

    expect(result.exitCode).not.toBe(0);
    expect(result.stdout + result.stderr).toMatch(/nothing to commit|no changes/i);
  });

  it('--allow-empty creates a commit with no file changes', async () => {
    repo = await createTestRepo();
    await repo.commitFile('seed.txt', 'seed');
    const result = await repo.git('commit', '--allow-empty', '-m', 'empty commit');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('empty commit');
  });

  it('records the correct author', async () => {
    repo = await createTestRepo();
    await repo.commitFile('author.txt', 'check author');
    const log = await repo.git('log', '-1', '--format=%an <%ae>');

    expect(log.stdout.trim()).toBe('Test User <test@example.com>');
  });

  it('amend changes the last commit message', async () => {
    repo = await createTestRepo();
    await repo.commitFile('file.txt', 'original message');
    const amend = await repo.git('commit', '--amend', '-m', 'amended message');

    expect(amend.exitCode).toBe(0);

    const log = await repo.git('log', '-1', '--format=%s');
    expect(log.stdout.trim()).toBe('amended message');
  });

  it('supports multi-line commit messages', async () => {
    repo = await createTestRepo();
    repo.createFile('ml.txt');
    await repo.git('add', 'ml.txt');
    const result = await repo.git('commit', '-m', 'subject line\n\ndetailed body');

    expect(result.exitCode).toBe(0);

    const log = await repo.git('log', '-1', '--format=%B');
    expect(log.stdout).toContain('subject line');
    expect(log.stdout).toContain('detailed body');
  });

  it('multiple commits create sequential history', async () => {
    repo = await createTestRepo();
    await repo.commitFile('a.txt', 'commit A');
    await repo.commitFile('b.txt', 'commit B');
    await repo.commitFile('c.txt', 'commit C');

    const log = await repo.git('log', '--oneline');
    const lines = log.stdout.trim().split('\n');

    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain('commit C');
    expect(lines[1]).toContain('commit B');
    expect(lines[2]).toContain('commit A');
  });
});
