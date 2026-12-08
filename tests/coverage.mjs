import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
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
const prefix = repoRoot.split(sep).join('/').toLowerCase();

const toSourcePath = url => {
  if (!url?.startsWith('file:')) return undefined;

  try {
    return fileURLToPath(url).split(sep).join('/');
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
      const [body] = fn.ranges ?? [];

      if (!body) return;

      const key = `${body.startOffset}-${body.endOffset}`;

      if (!functions.has(key)) {
        functions.set(key, {
          name: fn.functionName || '(anonymous)',
          instances: [],
        });
      }

      functions.get(key).instances.push(fn.ranges);
    });
  });

rmSync(covDir, { recursive: true, force: true });

const countAt = (ranges, offset) => {
  const [innermost] = ranges
    .filter(range => range.startOffset <= offset && range.endOffset > offset)
    .sort(
      (left, right) =>
        left.endOffset -
        left.startOffset -
        (right.endOffset - right.startOffset),
    );

  return innermost ? innermost.count : 0;
};

const lineOfFactory = source => offset =>
  source.slice(0, offset).split('\n').length;

const measure = ([relative, functions]) => {
  const lineOf = lineOfFactory(readFileSync(join(repoRoot, relative), 'utf8'));
  const stats = [...functions.values()].map(({ name, instances }) => {
    const blocks = new Map();

    instances.forEach(ranges =>
      ranges.forEach(range =>
        blocks.set(`${range.startOffset}-${range.endOffset}`, range),
      ),
    );

    const missingBlocks = [...blocks.values()].filter(
      range =>
        !instances.some(ranges => countAt(ranges, range.startOffset) > 0),
    );

    return {
      blocks: blocks.size,
      isCovered: instances.some(([body]) => body.count > 0),
      missingBlocks: missingBlocks.map(range => lineOf(range.startOffset)),
      name,
    };
  });

  return {
    blocks: stats.reduce((sum, entry) => sum + entry.blocks, 0),
    file: relative,
    functions: stats.length,
    missingBlocks: stats
      .flatMap(entry => entry.missingBlocks)
      .sort((left, right) => left - right),
    missingFunctions: stats
      .filter(entry => !entry.isCovered)
      .map(entry => entry.name),
  };
};

const stats = [...files]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(measure);

const sum = field => stats.reduce((total, entry) => total + entry[field], 0);

const report = (label, total, missing, format) => {
  const covered = total - missing;
  const percentage = total === 0 ? 0 : (covered / total) * 100;

  stdout.write(
    `\n${label} coverage in src/: ${covered}/${total} (${percentage.toFixed(
      2,
    )}%)\n`,
  );

  const gaps = stats
    .filter(entry => entry[format].length)
    .map(entry => `  ${entry.file}: ${entry[format].join(', ')}`);

  if (gaps.length) {
    stdout.write(`\nuncovered ${label}s:\n${gaps.join('\n')}\n`);
  }

  return percentage;
};

const functionPercentage = report(
  'function',
  sum('functions'),
  stats.reduce((total, entry) => total + entry.missingFunctions.length, 0),
  'missingFunctions',
);

const blockPercentage = report(
  'block',
  sum('blocks'),
  stats.reduce((total, entry) => total + entry.missingBlocks.length, 0),
  'missingBlocks',
);

stdout.write(`\nfiles observed: ${files.size}\n`);

if (run.status !== 0) {
  stdout.write('\ntests failed\n');
  exit(run.status ?? 1);
}

if (
  Math.min(functionPercentage, blockPercentage) + Number.EPSILON <
  threshold
) {
  stdout.write(`\nbelow the ${threshold}% threshold\n`);
  exit(1);
}
