import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Node resolves the module through pnpm's symlink but preserves argv[1].
export function isEntry(url) {
  const path = process.argv[1];
  return Boolean(path && existsSync(path) && realpathSync(path) === realpathSync(fileURLToPath(url)));
}
