import { createTestRepo, TestRepo } from '../helpers/git-test-helper';

describe('git config', () => {
  let repo: TestRepo;

  afterEach(() => repo?.cleanup());

  it('sets and retrieves a config value', async () => {
    repo = await createTestRepo();
    await repo.git('config', 'user.name', 'Alice QA');
    const result = await repo.git('config', 'user.name');

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('Alice QA');
  });

  it('overwrites an existing config value', async () => {
    repo = await createTestRepo();
    await repo.git('config', 'user.email', 'old@example.com');
    await repo.git('config', 'user.email', 'new@example.com');
    const result = await repo.git('config', 'user.email');

    expect(result.stdout.trim()).toBe('new@example.com');
  });

  it('lists all local config entries', async () => {
    repo = await createTestRepo();
    const result = await repo.git('config', '--local', '--list');

    expect(result.exitCode).toBe(0);
    expect(result.stdout).toContain('user.email=test@example.com');
    expect(result.stdout).toContain('user.name=Test User');
  });

  it('unsets a config value', async () => {
    repo = await createTestRepo();
    await repo.git('config', 'custom.key', 'temp-value');
    const unset = await repo.git('config', '--unset', 'custom.key');
    expect(unset.exitCode).toBe(0);

    const get = await repo.git('config', 'custom.key');
    expect(get.exitCode).not.toBe(0);
  });

  it('returns non-zero for a non-existent key', async () => {
    repo = await createTestRepo();
    const result = await repo.git('config', 'no.such.key');

    expect(result.exitCode).not.toBe(0);
  });

  it('supports boolean config values', async () => {
    repo = await createTestRepo();
    await repo.git('config', 'core.autocrlf', 'false');
    const result = await repo.git('config', '--bool', 'core.autocrlf');

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toBe('false');
  });
});
