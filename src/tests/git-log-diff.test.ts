import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git log & diff', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  // ── log ──────────────────────────────────────────────────────────

  it('log shows full commit history', async () => {
    repo = await createTestRepo();
    await repo.commitFile('a.txt', 'alpha');
    await repo.commitFile('b.txt', 'beta');

    const result = await repo.git('log', '--format=%s');

    expect(result.exitCode).toBe(0);
    const subjects = result.stdout.trim().split('\n');
    expect(subjects).toEqual(['beta', 'alpha']);
  });

  it('log --oneline produces compact output', async () => {
    repo = await createTestRepo();
    await repo.commitFile('f.txt', 'one liner');
    const result = await repo.git('log', '--oneline');

    expect(result.exitCode).toBe(0);
    // format: <short-hash> <subject>
    expect(result.stdout.trim()).toMatch(/^[0-9a-f]+ one liner$/);
  });

  it('log -n limits the number of entries', async () => {
    repo = await createTestRepo();
    await repo.commitFile('1.txt', 'first');
    await repo.commitFile('2.txt', 'second');
    await repo.commitFile('3.txt', 'third');

    const result = await repo.git('log', '-n', '2', '--format=%s');
    const lines = result.stdout.trim().split('\n');

    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe('third');
    expect(lines[1]).toBe('second');
  });

  it('log --format extracts specific fields', async () => {
    repo = await createTestRepo();
    await repo.commitFile('f.txt', 'formatted');

    const result = await repo.git('log', '-1', '--format=%H|%an|%s');
    const [hash, author, subject] = result.stdout.trim().split('|');

    expect(hash).toMatch(/^[0-9a-f]{40}$/);
    expect(author).toBe('Test User');
    expect(subject).toBe('formatted');
  });

  it('show displays a specific commit', async () => {
    repo = await createTestRepo();
    await repo.commitFile('show.txt', 'show me', 'visible content');

    const result = await repo.git('show', '--stat', 'HEAD');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('show me');
    expect(result.stdout).toContain('show.txt');
  });

  // ── diff ─────────────────────────────────────────────────────────

  it('diff shows unstaged changes', async () => {
    repo = await createTestRepo();
    await repo.commitFile('data.txt', 'initial', 'line one\n');
    repo.createFile('data.txt', 'line one\nline two\n');

    const result = await repo.git('diff');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('+line two');
  });

  it('diff --cached shows staged changes', async () => {
    repo = await createTestRepo();
    await repo.commitFile('data.txt', 'base', 'original\n');
    repo.createFile('data.txt', 'modified\n');
    await repo.git('add', 'data.txt');

    const result = await repo.git('diff', '--cached');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('-original');
    expect(result.stdout).toContain('+modified');
  });

  it('diff between two branches', async () => {
    repo = await createTestRepo();
    await repo.commitFile('shared.txt', 'base commit', 'base\n');

    await repo.git('checkout', '-b', 'branch-a');
    repo.createFile('shared.txt', 'branch-a content\n');
    await repo.git('add', 'shared.txt');
    await repo.git('commit', '-m', 'branch-a change');

    const result = await repo.git('diff', 'main..branch-a');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('+branch-a content');
  });

  it('diff with no changes produces empty output', async () => {
    repo = await createTestRepo();
    await repo.commitFile('clean.txt', 'clean');
    const result = await repo.git('diff');

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('');
  });
});
