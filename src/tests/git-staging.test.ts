import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git staging (add / status / rm)', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  it('status is clean on a fresh repo', async () => {
    repo = await createTestRepo();
    const result = await repo.git('status', '--porcelain');

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('');
  });

  it('status shows untracked files', async () => {
    repo = await createTestRepo();
    repo.createFile('untracked.txt');
    const result = await repo.git('status', '--porcelain');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('?? untracked.txt');
  });

  it('add stages a single file', async () => {
    repo = await createTestRepo();
    repo.createFile('hello.txt', 'hello world');
    await repo.git('add', 'hello.txt');
    const result = await repo.git('status', '--porcelain');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('A  hello.txt');
  });

  it('add stages multiple files', async () => {
    repo = await createTestRepo();
    repo.createFile('a.txt');
    repo.createFile('b.txt');
    repo.createFile('c.txt');
    await repo.git('add', 'a.txt', 'b.txt', 'c.txt');
    const result = await repo.git('status', '--porcelain');

    expect(result.stdout).toContain('A  a.txt');
    expect(result.stdout).toContain('A  b.txt');
    expect(result.stdout).toContain('A  c.txt');
  });

  it('add --all stages everything', async () => {
    repo = await createTestRepo();
    repo.createFile('one.txt');
    repo.createFile('sub/two.txt');
    await repo.git('add', '--all');
    const result = await repo.git('status', '--porcelain');

    expect(result.stdout).toContain('A  one.txt');
    expect(result.stdout).toContain('A  sub/two.txt');
  });

  it('rm --cached unstages a file', async () => {
    repo = await createTestRepo();
    repo.createFile('staged.txt');
    await repo.git('add', 'staged.txt');
    await repo.git('rm', '--cached', 'staged.txt');
    const result = await repo.git('status', '--porcelain');

    expect(result.stdout).toContain('?? staged.txt');
    expect(result.stdout).not.toContain('A  staged.txt');
  });

  it('.gitignore excludes matching files from status', async () => {
    repo = await createTestRepo();
    repo.createFile('.gitignore', '*.log\n');
    repo.createFile('app.log', 'debug info');
    repo.createFile('readme.txt', 'visible');
    const result = await repo.git('status', '--porcelain');

    expect(result.stdout).not.toContain('app.log');
    expect(result.stdout).toContain('readme.txt');
  });

  it('add on a non-existent file returns an error', async () => {
    repo = await createTestRepo();
    const result = await repo.git('add', 'no-such-file.txt');

    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/did not match|pathspec/i);
  });
});
