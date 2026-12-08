import assert from 'node:assert/strict';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import {
  createProject,
  removeProject,
  runCli,
  snapshot,
} from '../helpers/project.mjs';

const logFile = prefix =>
  join(mkdtempSync(join(tmpdir(), `cross-api-${prefix}-`)), 'log');

const settle = () => delay(80);

const rewriteCommand = (dir, command) => {
  const path = join(dir, '.cross', 'manifest.json');

  writeFileSync(
    path,
    JSON.stringify({ ...JSON.parse(readFileSync(path, 'utf8')), command }),
  );
};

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
    assert.equal(existsSync(join(dir, 'src/config/cache.ts')), false);
    assert.equal(
      existsSync(join(dir, 'src/shared/container/providers/index.ts')),
      true,
    );
    assert.match(readFileSync(log, 'utf8'), /(remove|uninstall) .*ioredis/);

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

  it('skips what was already removed by hand', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    runCli(dir, ['make:module', 'user']);

    rmSync(join(dir, 'src', 'modules', 'users', 'entities', 'User.ts'));

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src', 'modules', 'users')), false);

    removeProject(dir);
  });

  it('reverts a provider the list no longer knows', async () => {
    const dir = createProject();
    const log = logFile('revert-unknown-provider');

    runCli(dir, ['make:api']);

    const before = snapshot(dir);

    runCli(dir, ['make:module', 'user']);
    rewriteCommand(dir, ['make:provider', 'telepathy']);

    const result = runCli(dir, ['revert'], {
      stubs: ['child_process'],
      log,
    });
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(snapshot(dir), before);
    assert.equal(existsSync(log), false);

    removeProject(dir);
  });

  it('uninstalls from a package without a devDependencies field', async () => {
    const dir = createProject();
    const log = logFile('revert-no-dev-field');

    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify(
        {
          name: 'fixture',
          version: '1.0.0',
          dependencies: { ioredis: '*' },
        },
        null,
        2,
      ),
    );

    runCli(dir, ['make:api'], { stubs: ['child_process'], log });
    runCli(dir, ['make:provider', 'cache'], { stubs: ['child_process'], log });

    const result = runCli(dir, ['revert'], {
      input: 'y\n',
      stubs: ['child_process'],
      log,
    });
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.match(readFileSync(log, 'utf8'), /(remove|uninstall) ioredis/);

    removeProject(dir);
  });

  it('undoes the last command that changed something', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);

    const before = snapshot(dir);

    runCli(dir, ['make:module', 'user']);
    runCli(dir, ['help']);
    runCli(dir, ['list:provider']);

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /make:module user/);
    assert.deepEqual(snapshot(dir), before);

    removeProject(dir);
  });

  it('undoes a module in a project without an api', async () => {
    const dir = createProject();

    runCli(dir, ['make:module', 'user']);

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src', 'modules', 'users')), false);

    removeProject(dir);
  });

  it('ignores a command it has no recipe for', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    runCli(dir, ['make:module', 'user']);
    rewriteCommand(dir, ['config']);

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src', 'modules', 'users')), false);
    assert.equal(existsSync(join(dir, 'tsconfig.json')), true);

    removeProject(dir);
  });

  it('ignores a module command without a name', async () => {
    const dir = createProject();

    runCli(dir, ['make:api']);
    runCli(dir, ['make:module', 'user']);
    rewriteCommand(dir, ['make:module']);

    const result = runCli(dir, ['revert']);
    await settle();

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src', 'modules', 'users')), false);

    removeProject(dir);
  });

  it('refuses to revert a command that changed nothing', () => {
    const dir = createProject();

    runCli(dir, ['help']);

    const result = runCli(dir, ['revert']);

    assert.notEqual(result.status, 0);

    removeProject(dir);
  });
});
