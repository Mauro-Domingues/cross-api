import assert from 'node:assert/strict';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createProject, removeProject, runCli } from '../helpers/project.mjs';

describe('CLI errors', () => {
  let dir;

  before(() => {
    dir = createProject();
  });

  after(() => removeProject(dir));

  it('rejects an unknown command', () => {
    const result = runCli(dir, ['make:everything']);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /make:module|cross/);
  });

  it('suggests the help command with the detected manager', () => {
    writeFileSync(join(dir, 'yarn.lock'), '');

    assert.match(runCli(dir, ['make:everything']).stderr, /yarn cross help/);

    rmSync(join(dir, 'yarn.lock'));

    assert.match(
      runCli(dir, ['make:everything'], {
        runner: { npm_config_user_agent: 'bun/1.4.2 npm/? node/v24 win32 x64' },
      }).stderr,
      /bun run cross help/,
    );

    assert.match(runCli(dir, ['make:everything']).stderr, /npx cross help/);
  });

  it('rejects make:module without a name', () => {
    const result = runCli(dir, ['make:module']);

    assert.notEqual(result.status, 0);
  });

  it('rejects an unknown provider', () => {
    const result = runCli(dir, ['make:provider', 'telepathy']);

    assert.notEqual(result.status, 0);
  });

  it('rejects make:provider without a name', () => {
    const result = runCli(dir, ['make:provider']);

    assert.notEqual(result.status, 0);
  });

  it('rejects revert with nothing registered', () => {
    const result = runCli(createProject(), ['revert']);

    assert.notEqual(result.status, 0);
  });

  it('rethrows a failure it does not own', () => {
    const broken = createProject();

    writeFileSync(join(broken, 'package.json'), '{"name":"fixture",,}');

    const result = runCli(broken, ['make:provider', 'cache']);

    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /SyntaxError|JSON/);

    removeProject(broken);
  });
});
