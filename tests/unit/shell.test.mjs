import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { repoRoot, runScript } from '../helpers/project.mjs';
import { Shell } from '#tools/shell';

describe('Shell', () => {
  it('is a singleton', () => {
    assert.equal(Shell.getInstance(), Shell.getInstance());
  });

  it('refuses any command outside the allow list', () => {
    const shell = Shell.getInstance();

    [
      'echo hello',
      'npm run build',
      'yarn add',
      'yarn addexpress',
      'npm install yarn --location=global',
      'npm install express && echo hi',
    ].forEach(command =>
      assert.throws(() => shell.execute(command), /Error/, command),
    );
  });

  it('runs the allowed add and remove commands of every manager', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cross-api-shell-'));
    const log = join(dir, 'log');
    const result = runScript(
      join(repoRoot, 'tests', 'stubs', 'run-shell.mjs'),
      {
        dir,
        stubs: ['child_process'],
        log,
      },
    );

    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readFileSync(log, 'utf8').trim().split('\n'), [
      'npm install express@^4.21.2 cors -D',
      'yarn add express@^4.21.2 cors -D',
      'bun remove express',
      'deno add npm:express@^4.21.2 --dev',
    ]);
  });
});

describe('Readline', () => {
  it('completes from the suggestions and reports an invalid option', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cross-api-rl-'));
    const log = join(dir, 'log');
    const result = runScript(
      join(repoRoot, 'tests', 'stubs', 'run-readline.mjs'),
      {
        dir,
        stubs: ['readline'],
        answers: ['enUs'],
        log,
      },
    );

    assert.equal(result.status, 0, result.stderr);

    const lines = readFileSync(log, 'utf8').trim().split('\n');

    assert.ok(lines.includes('completer:hits=enUs'), lines.join(' / '));
    assert.ok(
      lines.includes('completer:fallback=enUs|ptBr'),
      lines.join(' / '),
    );
    assert.ok(lines.includes('close'), lines.join(' / '));
    assert.match(result.stdout, /enUs/);
  });
});
