import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd, env } from 'node:process';
import { describe, it } from 'node:test';
import { Manager } from '#tools/manager';

const root = cwd();

const write = (file, content = '') => writeFileSync(join(root, file), content);

const remove = file => rmSync(join(root, file), { force: true });

const writePackage = content =>
  write('package.json', JSON.stringify({ name: 'fixture', ...content }));

const withRunner = ({ userAgent, execPath }, assertion) => {
  const previous = {
    userAgent: env.npm_config_user_agent,
    execPath: env.npm_execpath,
  };

  delete env.npm_config_user_agent;
  delete env.npm_execpath;

  if (userAgent) env.npm_config_user_agent = userAgent;
  if (execPath) env.npm_execpath = execPath;

  try {
    assertion();
  } finally {
    delete env.npm_config_user_agent;
    delete env.npm_execpath;

    if (previous.userAgent) env.npm_config_user_agent = previous.userAgent;
    if (previous.execPath) env.npm_execpath = previous.execPath;
  }
};

describe('Manager', () => {
  it('falls back to npm when nothing points to a manager', () => {
    withRunner({}, () => assert.equal(new Manager().name, 'npm'));
  });

  it('reads the manager from the lock file', () => {
    write('package-lock.json', '{}');

    assert.equal(new Manager().name, 'npm');

    write('deno.lock', '{}');

    assert.equal(new Manager().name, 'deno');

    write('bun.lock');

    assert.equal(new Manager().name, 'bun');

    write('pnpm-lock.yaml');

    assert.equal(new Manager().name, 'pnpm');

    write('yarn.lock');

    assert.equal(new Manager().name, 'yarn');

    [
      'package-lock.json',
      'deno.lock',
      'bun.lock',
      'pnpm-lock.yaml',
      'yarn.lock',
    ].forEach(remove);
  });

  it('reads the manager from the runner when nothing else points to one', () => {
    withRunner(
      { userAgent: 'yarn/1.22.22 npm/? node/v24.11.1 win32 x64' },
      () => assert.equal(new Manager().name, 'yarn'),
    );

    withRunner({ userAgent: 'bun/1.4.2 npm/? node/v26.3.0 win32 x64' }, () =>
      assert.equal(new Manager().name, 'bun'),
    );

    withRunner({ execPath: '/home/user/.local/share/pnpm/pnpm.cjs' }, () =>
      assert.equal(new Manager().name, 'pnpm'),
    );

    withRunner({ execPath: '/usr/lib/node_modules/npm/bin/npm-cli.js' }, () =>
      assert.equal(new Manager().name, 'npm'),
    );
  });

  it('prefers the lock file over the runner', () => {
    write('pnpm-lock.yaml');

    withRunner({ userAgent: 'npm/11.6.2 node/v24.11.1 win32 x64' }, () =>
      assert.equal(new Manager().name, 'pnpm'),
    );

    remove('pnpm-lock.yaml');
  });

  it('prefers the package.json directive over the lock file', () => {
    write('yarn.lock');
    writePackage({ packageManager: 'npm@10.2.4' });

    assert.equal(new Manager().name, 'npm');

    writePackage({ packageManager: 'pnpm@9.1.0' });

    assert.equal(new Manager().name, 'pnpm');

    writePackage({ packageManager: 'bun@1.1.0' });

    assert.equal(new Manager().name, 'bun');

    writePackage({ packageManager: 'deno@2.0.0' });

    assert.equal(new Manager().name, 'deno');

    remove('yarn.lock');
    remove('package.json');
  });

  it('ignores a directive it does not know', () => {
    writePackage({ packageManager: 'cnpm@1.0.0' });

    withRunner({}, () => assert.equal(new Manager().name, 'npm'));

    writePackage({});

    withRunner({}, () => assert.equal(new Manager().name, 'npm'));

    remove('package.json');
  });

  it('builds the cli invocation of each manager', () => {
    const invocations = {
      'npm@10.2.4': 'npx cross help',
      'yarn@4.1.0': 'yarn cross help',
      'pnpm@9.1.0': 'pnpm cross help',
      'bun@1.1.0': 'bun run cross help',
      'deno@2.0.0': 'deno run -A npm:cross-api help',
    };

    Object.entries(invocations).forEach(([packageManager, invocation]) => {
      writePackage({ packageManager });

      assert.equal(new Manager().exec('help'), invocation);
    });

    remove('package.json');
  });

  it('reads the installed dependencies of the manifest', () => {
    writePackage({ dependencies: { express: '^4.21.2' } });

    assert.deepEqual(new Manager().installed('dependencies'), ['express']);
    assert.equal(new Manager().installed('devDependencies'), undefined);

    remove('package.json');
  });

  it('reads the installed dependencies of deno from deno.json', () => {
    writePackage({ packageManager: 'deno@2.0.0' });
    write(
      'deno.json',
      JSON.stringify({
        imports: {
          express: 'npm:express@^4.21.2',
          'npm:cors': 'npm:cors@^2.8.5',
        },
      }),
    );

    const manager = new Manager();

    assert.deepEqual(manager.installed('dependencies'), ['express', 'cors']);
    assert.deepEqual(manager.installed('devDependencies'), ['express', 'cors']);

    remove('deno.json');
    remove('package.json');
  });

  it('falls back to the package.json when deno has no config file', () => {
    writePackage({ packageManager: 'deno@2.0.0' });

    assert.equal(new Manager().installed('dependencies'), undefined);

    writePackage({
      packageManager: 'deno@2.0.0',
      devDependencies: { typescript: '^5.8.3' },
    });

    const manager = new Manager();

    assert.deepEqual(manager.installed('devDependencies'), ['typescript']);
    assert.equal(manager.installed('dependencies'), undefined);

    remove('package.json');
  });

  it('builds the install commands of each manager', () => {
    writePackage({ packageManager: 'npm@10.2.4' });

    const npm = new Manager();

    assert.equal(npm.add(['express', 'cors']), 'npm install express cors');
    assert.equal(npm.add(['typescript'], true), 'npm install typescript -D');
    assert.equal(npm.remove(['express']), 'npm uninstall express');

    writePackage({ packageManager: 'yarn@4.1.0' });

    const yarn = new Manager();

    assert.equal(yarn.add(['express', 'cors']), 'yarn add express cors');
    assert.equal(yarn.add(['typescript'], true), 'yarn add typescript -D');
    assert.equal(yarn.remove(['express']), 'yarn remove express');

    writePackage({ packageManager: 'bun@1.1.0' });

    const bun = new Manager();

    assert.equal(bun.add(['express', 'cors']), 'bun add express cors');
    assert.equal(bun.add(['typescript'], true), 'bun add typescript -D');
    assert.equal(bun.remove(['express']), 'bun remove express');

    writePackage({ packageManager: 'deno@2.0.0' });

    const deno = new Manager();

    assert.equal(
      deno.add(['express', 'cors']),
      'deno add npm:express npm:cors',
    );
    assert.equal(
      deno.add(['typescript'], true),
      'deno add npm:typescript --dev',
    );
    assert.equal(deno.remove(['express']), 'deno remove npm:express');

    remove('package.json');
  });
});
