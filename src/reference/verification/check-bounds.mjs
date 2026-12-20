import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function checkBounds({ write = false } = {}) {
  const file = new URL('../../../conformance/bound-table.tsv', import.meta.url);
  const command = fileURLToPath(new URL('./bound-inventory.mjs', import.meta.url));
  const table = execFileSync(process.execPath, [command, '--table'], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  if (write) writeFileSync(file, table);
  else if (table !== readFileSync(file, 'utf8')) {
    throw Error('Property or receipt drift in conformance/bound-table.tsv. Verify the evidence before regenerating.');
  }
}
