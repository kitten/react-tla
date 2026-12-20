import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = mkdtempSync(join(tmpdir(), 'react-tla-pack-'));
const tarball = join(output, '0no-co-react-tla.tgz');
try {
  // Use the same prepack hook and manifest version as a direct pack.
  execFileSync('pnpm', ['pack', '--out', tarball], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
  console.log(tarball);
} catch (error) {
  rmSync(output, { recursive: true, force: true });
  throw error;
}
