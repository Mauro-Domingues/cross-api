import { appendFileSync } from 'node:fs';

const answers = (process.env.CROSS_STUB_ANSWERS ?? '')
  .split(',')
  .filter(Boolean);

function record(entry) {
  const log = process.env.CROSS_STUB_LOG;

  if (log) appendFileSync(log, `${entry}\n`, 'utf8');
}

export function createInterface(options) {
  if (typeof options?.completer === 'function') {
    const [hits] = options.completer('e');
    const [fallback] = options.completer('zzz');

    record(`completer:hits=${hits.join('|')}`);
    record(`completer:fallback=${fallback.join('|')}`);
  }

  return {
    question(prompt, callback) {
      record(`question:${String(prompt).trim()}`);
      return callback(answers.shift() ?? '');
    },
    close() {
      record('close');
    },
  };
}

export default { createInterface };
