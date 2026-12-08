import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cwd } from 'node:process';
import { describe, it } from 'node:test';
import { Manifest } from '#tools/manifest';

const root = cwd();

describe('Manifest', () => {
  it('is a singleton', () => {
    assert.equal(Manifest.getInstance(), Manifest.getInstance());
  });

  it('reads nothing while no manifest was flushed', () => {
    assert.equal(Manifest.getInstance().read(), undefined);
  });

  it('writes nothing when the command changed nothing', () => {
    Manifest.getInstance().flush(['help']);

    assert.equal(Manifest.getInstance().read(), undefined);
  });

  it('records the topmost missing directory only once', () => {
    const manifest = Manifest.getInstance();

    manifest.recordDir(join(root, 'tree', 'first', 'leaf'));
    manifest.recordDir(join(root, 'tree', 'second', 'leaf'));
    manifest.flush(['make:module', 'user']);

    const { command, entries } = manifest.read();
    const dirs = entries.filter(entry => entry.kind === 'dir');

    assert.deepEqual(command, ['make:module', 'user']);
    assert.deepEqual(
      dirs.map(entry => entry.path),
      [join(root, 'tree')],
    );
  });

  it('keeps the previous content of a file it overwrites', () => {
    const manifest = Manifest.getInstance();
    const file = join(root, 'kept.txt');

    writeFileSync(file, 'before');
    manifest.recordFile(file);
    manifest.recordFile(join(root, 'created.txt'));
    manifest.flush(['make:api']);

    const { entries } = manifest.read();

    assert.equal(entries.find(entry => entry.path === file).previous, 'before');
    assert.equal(
      entries.find(entry => entry.path === join(root, 'created.txt')).previous,
      undefined,
    );
  });

  it('ignores its own folder and stops recording on demand', () => {
    const manifest = Manifest.getInstance();

    manifest.recordFile(join(root, '.cross', 'commands', 'commands.log'));
    manifest.stop();
    manifest.recordFile(join(root, 'ignored.txt'));
    manifest.flush(['make:api']);

    const paths = manifest.read().entries.map(entry => entry.path);

    assert.equal(
      paths.some(path => path.includes('.cross')),
      false,
    );
    assert.equal(paths.includes(join(root, 'ignored.txt')), false);
  });

  it('clears the manifest it wrote', () => {
    const manifest = Manifest.getInstance();

    manifest.clear();
    manifest.clear();

    assert.equal(manifest.read(), undefined);
  });
});
