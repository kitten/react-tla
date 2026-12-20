import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { headRevision, writeRevisionStamp } from './pack-stamp.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const revision = headRevision(root);
const output = mkdtempSync(join(tmpdir(), 'react-tla-pack-'));
const archive = join(output, 'source.tar');
const staged = join(output, 'source');
const tarball = join(output, 'react-tla.tgz');
try {
  execFileSync('git', ['archive', '--prefix=source/', '--output', archive, revision], { cwd: root });
  execFileSync('tar', ['-xf', archive, '-C', output]);
  writeRevisionStamp(staged, revision);
  const file = join(staged, 'package.json');
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.version = '0.0.0-staged';
  writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
  execFileSync('pnpm', ['pack', '--out', tarball], { cwd: staged, stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(tarball);
} finally {
  rmSync(archive, { force: true });
  rmSync(staged, { recursive: true, force: true });
}
