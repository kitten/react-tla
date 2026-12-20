import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));

export function requireReplayBuild(target, root = workspace) {
  const pin = readFileSync(join(root, 'react.sha'), 'utf8').trim();
  const file = join(root, '.react', target + '.sha');
  let stamp;
  try {
    stamp = readFileSync(file, 'utf8').trim();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (stamp !== pin) {
    throw new Error(`${file} is ${stamp === undefined ? 'missing' : 'stale'}. In the source checkout, run pnpm build ${target} for ${pin}.`);
  }
}
