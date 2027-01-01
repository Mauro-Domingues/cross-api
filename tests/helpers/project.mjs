import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Provider } from '#tools/provider';

const here = dirname(fileURLToPath(import.meta.url));

export const repoRoot = resolve(here, '..', '..');
export const cli = join(repoRoot, 'src', 'index.js');
export const registerStub = pathToFileURL(
  join(repoRoot, 'tests', 'stubs', 'register.mjs'),
).href;

const providerList = new Provider(undefined).list;

export function providerNames() {
  return Object.keys(providerList);
}

export function providerDependencies() {
  const names = new Set();

  Object.values(providerList).forEach(provider => {
    [...provider.dependencies, ...provider.devDependencies].forEach(
      dependency => names.add(dependency.replace(/@\^.*/, '')),
    );
  });

  return [...names];
}

export function createProject({ dependencies = 'providers' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'cross-api-test-'));
  const deps =
    dependencies === 'providers'
      ? Object.fromEntries(providerDependencies().map(name => [name, '*']))
      : {};

  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify(
      {
        name: 'fixture',
        version: '1.0.0',
        scripts: { lint: 'eslint' },
        dependencies: deps,
        devDependencies: deps,
      },
      null,
      2,
    ),
  );

  return dir;
}

export function removeProject(dir) {
  rmSync(dir, { recursive: true, force: true });
}

export function snapshot(dir, current = dir) {
  return readdirSync(current, { withFileTypes: true }).reduce(
    (files, entry) => {
      const full = join(current, entry.name);

      if (entry.name === '.cross') return files;

      if (entry.isDirectory()) return { ...files, ...snapshot(dir, full) };

      return {
        ...files,
        [relative(dir, full).split(sep).join('/')]: createHash('sha256')
          .update(readFileSync(full))
          .digest('hex'),
      };
    },
    {},
  );
}

export function readProjectFile(dir, ...parts) {
  return readFileSync(join(dir, ...parts), 'utf8');
}

function baseEnv(runner = {}) {
  const env = { ...process.env };

  delete env.npm_config_user_agent;
  delete env.npm_execpath;

  return { ...env, ...runner };
}

export function runCli(
  dir,
  args,
  { input = '', stubs = [], log, runner } = {},
) {
  const env = baseEnv(runner);

  if (stubs.length) {
    env.NODE_OPTIONS = [env.NODE_OPTIONS, `--import=${registerStub}`]
      .filter(Boolean)
      .join(' ');
    stubs.forEach(stub => {
      env[`CROSS_STUB_${stub.toUpperCase()}`] = '1';
    });
  }

  if (log) env.CROSS_STUB_LOG = log;

  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: dir,
    input,
    encoding: 'utf8',
    env,
  });

  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

export function runScript(
  script,
  { dir = repoRoot, stubs = [], log, answers = [], runner } = {},
) {
  const env = baseEnv(runner);

  if (stubs.length) {
    env.NODE_OPTIONS = [env.NODE_OPTIONS, `--import=${registerStub}`]
      .filter(Boolean)
      .join(' ');
    stubs.forEach(stub => {
      env[`CROSS_STUB_${stub.toUpperCase()}`] = '1';
    });
  }

  if (log) env.CROSS_STUB_LOG = log;
  if (answers.length) env.CROSS_STUB_ANSWERS = answers.join(',');

  const result = spawnSync(process.execPath, [script], {
    cwd: dir,
    encoding: 'utf8',
    env,
  });

  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}
