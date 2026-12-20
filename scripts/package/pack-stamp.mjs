import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sha40 = /^[0-9a-f]{40}$/;

export function checkoutGit(repoRoot, ...args) {
  // Inherited repository, index and object-store overrides can redirect even git -C.
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  return execFileSync('git', args, { cwd: repoRoot, env, encoding: 'utf8' });
}

export function headRevision(repoRoot) {
  const revision = checkoutGit(repoRoot, 'rev-parse', '--verify', 'HEAD').trim();
  if (!sha40.test(revision)) throw new Error('HEAD is not a 40-character revision');
  return revision;
}

export function writeRevisionStamp(dir, revision) {
  if (!sha40.test(revision)) throw new Error('Pack stamp requires a 40-character revision');
  if (existsSync(join(dir, '.git'))) throw new Error('Pack a staged copy outside the checkout');
  writeFileSync(join(dir, 'react-tla.sha'), `${revision}\n`);
}
