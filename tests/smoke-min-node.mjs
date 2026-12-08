import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { argv, execPath, exit, stdout, version } from 'node:process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cli = resolve(here, '..', 'src', 'index.js');
const dir = mkdtempSync(join(tmpdir(), 'cross-api-smoke-'));
const failures = [];

writeFileSync(
  join(dir, 'package.json'),
  JSON.stringify(
    {
      name: 'smoke',
      version: '1.0.0',
      dependencies: { ioredis: '*' },
      devDependencies: {},
    },
    null,
    2,
  ),
);

const check = (label, condition) => {
  stdout.write(`${condition ? 'ok  ' : 'FAIL'} ${label}\n`);

  if (!condition) failures.push(label);
};

const run = args => {
  const result = spawnSync(execPath, [cli].concat(args), {
    cwd: dir,
    encoding: 'utf8',
  });

  check(`cross ${args.join(' ')}`, result.status === 0);

  if (result.status !== 0) stdout.write(`${result.stderr}\n`);

  return result;
};

stdout.write(`node ${version}\ncli ${cli}\nproject ${dir}\n\n`);

const help = run(['help']);

check('help lists make:module', help.stdout.includes('make:module'));

run(['make:api']);
run(['make:module', 'user']);

[
  'src/shared/app.ts',
  'src/config/app.ts',
  'src/modules/users/entities/User.ts',
  'src/modules/users/services/createUser/CreateUserService.ts',
  'src/routes/userRouter.ts',
  'src/shared/container/providers/CacheProvider/models/ICacheProvider.ts',
].forEach(file => check(`generated ${file}`, existsSync(join(dir, file))));

const providersIndex = join(dir, 'src/shared/container/providers/index.ts');
const beforeProvider = readFileSync(providersIndex, 'utf8');

run(['make:provider', 'cache']);

check(
  'the provider changed the container',
  readFileSync(providersIndex, 'utf8') !== beforeProvider,
);

run(['revert']);

check(
  'revert restored the container',
  readFileSync(providersIndex, 'utf8') === beforeProvider,
);

check(
  'revert removed the provider',
  !existsSync(join(dir, 'src/shared/container/providers/CacheProvider')),
);

check(
  'revert kept the module',
  existsSync(join(dir, 'src/modules/users/entities/User.ts')),
);

const invalid = spawnSync(execPath, [cli, 'make:nothing'], {
  cwd: dir,
  encoding: 'utf8',
});

check('unknown command fails', invalid.status !== 0);

stdout.write(
  `\n${
    failures.length === 0
      ? 'smoke passed'
      : `smoke failed: ${failures.join(', ')}`
  }\n`,
);

if (failures.length) exit(1);
if (argv.includes('--keep')) stdout.write(`kept ${dir}\n`);
