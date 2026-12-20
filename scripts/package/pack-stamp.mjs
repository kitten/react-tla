import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sha40 = /^[0-9a-f]{40}$/;

export function headRevision(repoRoot) {
  const revision = execFileSync('git', ['rev-parse', '--verify', 'HEAD'], {
    cwd: repoRoot, encoding: 'utf8',
  }).trim();
  if (!sha40.test(revision)) throw new Error('HEAD is not a 40-character revision');
  return revision;
}

export function writeRevisionStamp(dir, revision) {
  if (!sha40.test(revision)) throw new Error('Pack stamp requires a 40-character revision');
  if (existsSync(join(dir, '.git'))) throw new Error('Pack a staged copy outside the checkout');
  writeFileSync(join(dir, 'react-tla.sha'), `${revision}\n`);
}
