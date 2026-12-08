import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import { describe, it } from 'node:test';
import { Manager } from '#tools/manager';

const root = cwd();

const write = (file, content = '') => writeFileSync(join(root, file), content);

const remove = file => rmSync(join(root, file), { force: true });

const writePackage = content =>
  write('package.json', JSON.stringify({ name: 'fixture', ...content }));

describe('Manager', () => {
  it('falls back to yarn when nothing points to a manager', () => {
    assert.equal(new Manager().name, 'yarn');
  });

  it('reads the manager from the lock file', () => {
    write('package-lock.json', '{}');

    assert.equal(new Manager().name, 'npm');

    write('pnpm-lock.yaml');

    assert.equal(new Manager().name, 'pnpm');

    write('yarn.lock');

    assert.equal(new Manager().name, 'yarn');

    ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'].forEach(remove);
  });

  it('prefers the package.json directive over the lock file', () => {
    write('yarn.lock');
    writePackage({ packageManager: 'npm@10.2.4' });

    assert.equal(new Manager().name, 'npm');

    writePackage({ packageManager: 'pnpm@9.1.0' });

    assert.equal(new Manager().name, 'pnpm');

    remove('yarn.lock');
  });

  it('ignores a directive it does not know', () => {
    writePackage({ packageManager: 'bun@1.1.0' });

    assert.equal(new Manager().name, 'yarn');

    writePackage({});

    assert.equal(new Manager().name, 'yarn');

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

    remove('package.json');
  });
});
