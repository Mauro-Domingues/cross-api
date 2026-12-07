import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { chdir } from 'node:process';

chdir(mkdtempSync(`${tmpdir()}/cross-api-sandbox-`));
