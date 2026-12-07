import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const previous = process.cwd();

process.chdir(mkdtempSync(join(tmpdir(), 'cross-api-fm-')));

const root = process.cwd();

const { FileManager: fileManagerClass } = await import('#tools/fileManager');

const fileManager = fileManagerClass.getInstance();

describe('FileManager', () => {
  before(() => {
    fileManager.checkAndCreateMultiDirSync([['a'], ['a', 'b'], ['a', 'b']]);
  });

  after(() => {
    process.chdir(previous);
  });

  it('is a singleton rooted at the process cwd', () => {
    assert.equal(fileManagerClass.getInstance(), fileManager);
    assert.equal(fileManager.resolvePath(['x.ts']), join(root, 'x.ts'));
  });

  it('creates directories only when they are missing', () => {
    assert.equal(fileManager.checkIfExistsSync(['a', 'b']), true);
    fileManager.checkAndCreateDirSync(['a', 'b']);
    assert.equal(fileManager.checkIfExistsSync(['a', 'b']), true);
    fileManager.createDirSync(['a', 'c']);
    assert.equal(fileManager.checkIfExistsSync(['a', 'c']), true);
  });

  it('appends, reads, overwrites and truncates a file', async () => {
    fileManager.createFileSync(['a', 'one.ts'], 'first');
    fileManager.createFile(['a', 'one.ts'], '-second');
    await delay(30);
    assert.equal(fileManager.readFileSync(['a', 'one.ts']), 'first-second');

    fileManager.writeFileSync(['a', 'one.ts'], 'replaced');
    assert.equal(fileManager.readFileSync(['a', 'one.ts']), 'replaced');

    fileManager.truncateFileSync(['a', 'one.ts']);
    assert.equal(fileManager.readFileSync(['a', 'one.ts']), '');
  });

  it('rewrites a file through checkAndCreateFile', async () => {
    const instance = { execute: () => 'generated' };

    fileManager.checkAndCreateFile(['a', 'two.ts'], instance);
    await delay(30);
    assert.equal(fileManager.readFileSync(['a', 'two.ts']), 'generated');

    fileManager.checkAndCreateFile(['a', 'two.ts'], instance);
    await delay(30);
    assert.equal(fileManager.readFileSync(['a', 'two.ts']), 'generated');
  });

  it('creates many files at once', async () => {
    fileManager.checkAndCreateMultiFile([
      [['a', 'three.ts'], { execute: () => '3' }],
      [['a', 'four.ts'], { execute: () => '4' }],
    ]);
    await delay(30);

    assert.equal(fileManager.readFileSync(['a', 'three.ts']), '3');
    assert.equal(fileManager.readFileSync(['a', 'four.ts']), '4');
  });

  it('filters timestamped files by name', () => {
    writeFileSync(join(root, 'a', '1700000000000-user.ts'), '');
    writeFileSync(join(root, 'a', '1700000000001-user.ts'), '');
    writeFileSync(join(root, 'a', '1700000000002-post.ts'), '');
    writeFileSync(join(root, 'a', 'user.ts'), '');

    const found = fileManager.filterPathSync(['a'], 'user');

    assert.deepEqual(found.map(path => path.at(-1)).sort(), [
      '1700000000000-user.ts',
      '1700000000001-user.ts',
    ]);
    assert.deepEqual(fileManager.filterPathSync(['a'], 'missing'), []);
  });

  it('removes files, skipping the ones that are gone', async () => {
    fileManager.createFileSync(['a', 'five.ts'], '5');
    fileManager.checkAndRemoveMultiFile([
      ['a', 'five.ts'],
      ['a', 'never-existed.ts'],
    ]);
    await delay(30);

    assert.equal(fileManager.checkIfExistsSync(['a', 'five.ts']), false);
  });

  it('removes directories, one or many', async () => {
    fileManager.createDirSync(['d1', 'inner']);
    fileManager.createDirSync(['d2']);
    fileManager.createFileSync(['d1', 'inner', 'file.ts'], 'x');

    fileManager.removeMultiDir([['d1'], ['d2']]);
    await delay(50);

    assert.equal(existsSync(join(root, 'd1')), false);
    assert.equal(existsSync(join(root, 'd2')), false);

    fileManager.createDirSync(['d3']);
    fileManager.removeDir(['d3']);
    await delay(50);
    assert.equal(existsSync(join(root, 'd3')), false);
  });
});
