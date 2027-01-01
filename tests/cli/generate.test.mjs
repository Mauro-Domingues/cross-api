import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import {
  createProject,
  providerNames,
  readProjectFile,
  removeProject,
  runCli,
} from '../helpers/project.mjs';

describe('CLI generation', () => {
  let dir;

  before(() => {
    dir = createProject();
  });

  after(() => removeProject(dir));

  it('prints the board on help and lists the providers', () => {
    const help = runCli(dir, ['help']);
    const list = runCli(dir, ['list:provider']);

    assert.equal(help.status, 0, help.stderr);
    assert.equal(list.status, 0, list.stderr);
    assert.match(help.stdout, /make:module/);
    assert.match(list.stdout, /cache/);
  });

  it('scaffolds the api structure', () => {
    const result = runCli(dir, ['make:api']);

    assert.equal(result.status, 0, result.stderr);

    [
      'src/shared/app.ts',
      'src/shared/server.ts',
      'src/config/app.ts',
      'src/utils/baseConfig.ts',
      'src/shared/typeorm/index.ts',
      'tsconfig.json',
      'jest.config.ts',
      'Dockerfile',
      '.env',
    ].forEach(file => assert.equal(existsSync(join(dir, file)), true, file));
  });

  it('keeps the generated files free of escape leftovers', () => {
    const app = readProjectFile(dir, 'src', 'config', 'app.ts');
    const base = readProjectFile(dir, 'src', 'utils', 'baseConfig.ts');

    assert.match(app, /^import \{ baseConfig \} from '@utils\/baseConfig';/m);
    assert.match(base, /^import \{ Joi \} from 'celebrate';/m);
    assert.match(base, /Joi\.assert\(/);
    assert.doesNotMatch(app, /u006F/);
  });

  it('creates a module with its whole crud', () => {
    const result = runCli(dir, ['make:module', 'user']);

    assert.equal(result.status, 0, result.stderr);

    [
      'src/modules/users/entities/User.ts',
      'src/modules/users/dtos/IUserDTO.ts',
      'src/modules/users/repositories/IUsersRepository.ts',
      'src/modules/users/services/createUser/CreateUserService.ts',
      'src/modules/users/services/createUser/CreateUserController.ts',
      'src/modules/users/services/createUser/CreateUserService.spec.ts',
      'src/routes/userRouter.ts',
    ].forEach(file => assert.equal(existsSync(join(dir, file)), true, file));

    const entity = readProjectFile(
      dir,
      'src',
      'modules',
      'users',
      'entities',
      'User.ts',
    );

    assert.match(entity, /@Entity\('users'\)/);
    assert.match(entity, /export class User extends Base/);
  });

  it('creates a submodule under an existing father module', () => {
    const result = runCli(dir, ['make:module', 'post', 'user']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      existsSync(join(dir, 'src/modules/users/entities/Post.ts')),
      true,
    );
    assert.equal(
      existsSync(
        join(dir, 'src/modules/users/services/createPost/CreatePostService.ts'),
      ),
      true,
    );
  });

  it('creates every provider', () => {
    providerNames().forEach(provider => {
      const result = runCli(dir, ['make:provider', provider]);

      assert.equal(result.status, 0, `${provider}: ${result.stderr}`);
    });

    assert.equal(
      existsSync(
        join(
          dir,
          'src/shared/container/providers/CacheProvider/models/ICacheProvider.ts',
        ),
      ),
      true,
    );
  });

  it('creates a provider bound to a father module', () => {
    const result = runCli(dir, ['make:provider', 'cache', 'user']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(
      existsSync(join(dir, 'src/modules/users/providers/index.ts')),
      true,
    );
  });
});

describe('CLI generation without a father router', () => {
  let dir;

  before(() => {
    dir = createProject();
    runCli(dir, ['make:api']);
  });

  after(() => removeProject(dir));

  it('creates the father router it did not find', () => {
    const result = runCli(dir, ['make:module', 'post', 'user']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src/routes/userRouter.ts')), true);
    assert.match(
      readProjectFile(dir, 'src', 'routes', 'userRouter.ts'),
      /Router/,
    );
  });
});

describe('CLI generation without an api', () => {
  let dir;

  before(() => {
    dir = createProject();
  });

  after(() => removeProject(dir));

  it('creates the container index it did not find', () => {
    const result = runCli(dir, ['make:module', 'user']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, 'src/shared/container/index.ts')), true);
    assert.match(
      readProjectFile(dir, 'src', 'shared', 'container', 'index.ts'),
      /UsersRepository/,
    );
  });
});

describe('CLI generation installing what is missing', () => {
  let dir;
  let log;

  before(() => {
    dir = createProject({ dependencies: 'none' });
    log = join(mkdtempSync(join(tmpdir(), 'cross-api-install-')), 'log');
    runCli(dir, ['make:api'], { stubs: ['child_process'], log });
  });

  after(() => removeProject(dir));

  it('installs the dependencies of a provider without dev ones', () => {
    const result = runCli(dir, ['make:provider', 'cache'], {
      stubs: ['child_process'],
      log,
    });

    assert.equal(result.status, 0, result.stderr);
    assert.match(readFileSync(log, 'utf8'), /^npm install ioredis@/m);
    assert.match(result.stdout, /ioredis/);
  });
});
