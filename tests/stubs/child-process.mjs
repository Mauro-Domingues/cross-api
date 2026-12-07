import { appendFileSync } from 'node:fs';

export function execSync(command) {
  const log = process.env.CROSS_STUB_LOG;

  if (log) appendFileSync(log, `${command}\n`, 'utf8');

  return '';
}

export default { execSync };
