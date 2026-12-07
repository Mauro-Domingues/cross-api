import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { argv, env, execPath, exit, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const threshold = Number(argv[2] ?? 100);
const covDir = mkdtempSync(join(tmpdir(), 'cross-api-coverage-'));

const coverageEnv = { ...env };

coverageEnv.NODE_V8_COVERAGE = covDir;

const run = spawnSync(
  execPath,
  ['--import', './tests/helpers/sandbox.mjs', '--test', 'tests/**/*.test.mjs'],
  {
    cwd: repoRoot,
    stdio: 'inherit',
    env: coverageEnv,
  },
);

const files = new Map();
const prefix = repoRoot.replaceAll('\\', '/').toLowerCase();

const toSourcePath = url => {
  if (!url?.startsWith('file:')) return undefined;

  try {
    return fileURLToPath(url).replaceAll('\\', '/');
  } catch {
    return undefined;
  }
};

readdirSync(covDir)
  .filter(entry => entry.endsWith('.json'))
  .flatMap(entry => {
    const { result = [] } = JSON.parse(
      readFileSync(join(covDir, entry), 'utf8'),
    );

    return result;
  })
  .forEach(script => {
    const path = toSourcePath(script.url);

    if (!path) return;

    const lower = path.toLowerCase();

    if (!lower.startsWith(`${prefix}/src/`)) return;
    if (lower.includes('/node_modules/')) return;

    const relative = path.slice(prefix.length + 1);

    if (!files.has(relative)) files.set(relative, new Map());

    const functions = files.get(relative);

    (script.functions ?? []).forEach(fn => {
      const [range] = fn.ranges ?? [];

      if (!range) return;

      const key = `${fn.functionName || '(anonymous)'}@${range.startOffset}`;

      functions.set(key, (functions.get(key) ?? false) || range.count > 0);
    });
  });

rmSync(covDir, { recursive: true, force: true });

const stats = [...files]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([file, functions]) => ({
    file,
    size: functions.size,
    missing: [...functions]
      .filter(([, isCovered]) => !isCovered)
      .map(([key]) => key.split('@')[0]),
  }));

const total = stats.reduce((sum, entry) => sum + entry.size, 0);
const covered = stats.reduce(
  (sum, entry) => sum + entry.size - entry.missing.length,
  0,
);
const gaps = stats
  .filter(entry => entry.missing.length)
  .map(entry => `  ${entry.file}: ${entry.missing.join(', ')}`);

const percentage = total === 0 ? 0 : (covered / total) * 100;

stdout.write(
  `\nfunction coverage in src/: ${covered}/${total} (${percentage.toFixed(
    2,
  )}%)\n`,
);
stdout.write(`files observed: ${files.size}\n`);

if (gaps.length) {
  stdout.write(`\nuncovered functions:\n${gaps.join('\n')}\n`);
}

if (run.status !== 0) {
  stdout.write('\ntests failed\n');
  exit(run.status ?? 1);
}

if (percentage + Number.EPSILON < threshold) {
  stdout.write(`\nbelow the ${threshold}% threshold\n`);
  exit(1);
}
