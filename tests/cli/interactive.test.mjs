import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  createProject,
  readProjectFile,
  removeProject,
  runCli,
} from '../helpers/project.mjs';

const logFile = prefix =>
  join(mkdtempSync(join(tmpdir(), `cross-api-${prefix}-`)), 'log');

describe('CLI language', () => {
  it('stores the chosen language', () => {
    const dir = createProject();
    const result = runCli(dir, ['language'], { input: 'ptBr\n' });

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /ptBr/);

    const messages = JSON.parse(
      readProjectFile(dir, '.cross', 'messages.json'),
    );

    assert.equal(typeof messages.help, 'object');
    assert.match(JSON.stringify(messages.language), /Portugu/i);

    removeProject(dir);
  });

  it('migrates the messages of an older project', () => {
    const dir = createProject();

    runCli(dir, ['language'], { input: 'ptBr\n' });

    mkdirSync(join(dir, '.cross', 'messages'), { recursive: true });
    renameSync(
      join(dir, '.cross', 'messages.json'),
      join(dir, '.cross', 'messages', 'messages.json'),
    );

    const result = runCli(dir, ['help']);

    assert.equal(result.status, 0, result.stderr);
    assert.equal(existsSync(join(dir, '.cross', 'messages')), false);
    assert.match(
      JSON.stringify(
        JSON.parse(readProjectFile(dir, '.cross', 'messages.json')).language,
      ),
      /Portugu/i,
    );

    removeProject(dir);
  });

  it('asks again after an invalid answer', () => {
    const dir = createProject();
    const result = runCli(dir, ['language'], { input: 'klingon\nenUs\n' });

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /klingon/);
    assert.match(result.stdout, /enUs/);

    const messages = JSON.parse(
      readProjectFile(dir, '.cross', 'messages.json'),
    );

    assert.match(JSON.stringify(messages.language), /English/i);

    removeProject(dir);
  });
});

describe('CLI config', () => {
  it('patches the package and installs with npm when the lock file is npm', () => {
    const dir = createProject();
    const log = logFile('config');

    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name: 'fixture', version: '1.0.0' }, null, 2),
    );
    writeFileSync(join(dir, 'package-lock.json'), '{}');

    const result = runCli(dir, ['config'], {
      input: 'enUs\n',
      stubs: ['child_process'],
      log,
    });

    assert.equal(result.status, 0, result.stderr);

    const { scripts } = JSON.parse(readProjectFile(dir, 'package.json'));

    assert.equal(scripts.typeCheck, 'npx tsc --noEmit');
    assert.ok(scripts.dev.includes('ts-node-dev'));

    const commands = readFileSync(log, 'utf8');

    assert.doesNotMatch(commands, /--location=global/);
    assert.match(commands, /^npm install .*express/m);
    assert.match(commands, /^npm install .*typescript.* -D$/m);

    removeProject(dir);
  });

  it('installs yarn globally and uses yarn when the lock file is yarn', () => {
    const dir = createProject();
    const log = logFile('config-yarn');

    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name: 'fixture', version: '1.0.0' }, null, 2),
    );
    writeFileSync(join(dir, 'yarn.lock'), '');

    const result = runCli(dir, ['config'], {
      input: 'enUs\n',
      stubs: ['child_process'],
      log,
    });

    assert.equal(result.status, 0, result.stderr);

    const commands = readFileSync(log, 'utf8');

    assert.match(commands, /^npm install yarn --location=global$/m);
    assert.match(commands, /^yarn add .*express/m);
    assert.match(commands, /^yarn add .*typescript.* -D$/m);

    removeProject(dir);
  });

  it('uses pnpm when the package.json names it', () => {
    const dir = createProject();
    const log = logFile('config-pnpm');

    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify(
        { name: 'fixture', version: '1.0.0', packageManager: 'pnpm@9.1.0' },
        null,
        2,
      ),
    );

    const result = runCli(dir, ['config'], {
      input: 'enUs\n',
      stubs: ['child_process'],
      log,
    });

    assert.equal(result.status, 0, result.stderr);

    const commands = readFileSync(log, 'utf8');

    assert.doesNotMatch(commands, /--location=global/);
    assert.match(commands, /^pnpm add .*express/m);
    assert.match(commands, /^pnpm add .*typescript.* -D$/m);

    removeProject(dir);
  });

  it('skips the dependencies already present', () => {
    const dir = createProject();
    const log = logFile('config-installed');

    const result = runCli(dir, ['config'], {
      input: 'ptBr\n',
      stubs: ['child_process'],
      log,
    });

    assert.equal(result.status, 0, result.stderr);

    const commands = readFileSync(log, 'utf8');

    assert.match(commands, /^npm install yarn --location=global$/m);
    assert.doesNotMatch(commands, /ioredis/);

    removeProject(dir);
  });

  it('asks again after an invalid answer', () => {
    const dir = createProject();
    const log = logFile('config-invalid');

    const result = runCli(dir, ['config'], {
      input: 'nope\nenUs\n',
      stubs: ['child_process'],
      log,
    });

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /nope/);

    removeProject(dir);
  });
});
