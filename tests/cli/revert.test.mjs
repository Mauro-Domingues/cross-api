import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createProject, removeProject, runCli } from '../helpers/project.mjs';

const logFile = prefix =>
  join(mkdtempSync(join(tmpdir(), `cross-api-${prefix}-`)), 'log');

const settle = () => delay(80);

describe('CLI revert', () => {
  it('undoes make:api', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src')), false);
    assert.equal(existsSync(join(dir, 'tsconfig.json')), false);
    assert.equal(existsSync(join(dir, 'Dockerfile')), false);

    removeProject(dir);
  });

  it('undoes a module and its migration', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    runCli(dir, ['make:module', 'user']);

    const migrations = join(dir, 'src', 'shared', 'typeorm', 'migrations');

    assert.ok(readdirSync(migrations).some(file => file.includes('user')));

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src', 'modules', 'users')), false);
    assert.equal(
      existsSync(join(dir, 'src', 'routes', 'userRouter.ts')),
      false,
    );
    assert.equal(
      readdirSync(migrations).some(file => file.includes('user')),
      false,
    );

    removeProject(dir);
  });

  it('undoes a submodule and keeps the father module', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    runCli(dir, ['make:module', 'user']);
    runCli(dir, ['make:module', 'post', 'user']);

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      existsSync(
        join(dir, 'src/modules/users/services/createPost/CreatePostService.ts'),
      ),
      false,
    );
    assert.equal(
      existsSync(join(dir, 'src/modules/users/entities/User.ts')),
      true,
    );

    removeProject(dir);
  });

  it('undoes a provider and uninstalls its dependencies', async () => {
    const dir = createProject();
    const log = logFile('revert-provider');

    runCli(dir, ['make:api']);
    runCli(dir, ['make:provider', 'cache']);

    const result = runCli(dir, ['revert'], {
      input: 'y\n',
      stubs: ['child_process'],
      log,
    });
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      existsSync(join(dir, 'src/shared/container/providers/CacheProvider')),
      false,
    );
    assert.match(readFileSync(log, 'utf8'), /^yarn remove .*ioredis/m);

    removeProject(dir);
  });

  it('undoes a provider bound to a father module', async () => {
    const dir = createProject();
    const log = logFile('revert-father-provider');

    runCli(dir, ['make:api']);
    runCli(dir, ['make:module', 'user']);
    runCli(dir, ['make:provider', 'cache', 'user']);

    const result = runCli(dir, ['revert'], {
      input: 'n\n',
      stubs: ['child_process'],
      log,
    });
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      existsSync(join(dir, 'src/modules/users/providers/CacheProvider')),
      false,
    );

    removeProject(dir);
  });

  it('refuses to revert a command that cannot be reversed', () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    runCli(dir, ['help']);

    const result = runCli(dir, ['revert']);

    assert.notEqual(result.status, 0);

    removeProject(dir);
  });
});
