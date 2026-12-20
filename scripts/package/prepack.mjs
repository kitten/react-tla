import { execFileSync } from 'node:child_process';
import {
  cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { headRevision, writeRevisionStamp } from './pack-stamp.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = join(root, '.react/pack');
const read = path => readFileSync(path, 'utf8');
const manifest = JSON.parse(read(join(root, 'package.json')));

function stage(dir) {
  if (existsSync(join(root, '.git'))) {
    const revision = headRevision(root);
    if (execFileSync('git', ['status', '--porcelain'], { cwd: root }).length) {
      throw new Error('Pack from a clean checkout so the revision identifies the package contents.');
    }
    const archive = join(dir, 'source.tar');
    execFileSync('git', ['archive', '--output', archive, revision], { cwd: root });
    execFileSync('tar', ['-xf', archive, '-C', dir]);
    rmSync(archive);
    writeRevisionStamp(dir, revision);
  } else {
    // A git archive already carries the commit. Never borrow an enclosing repository's HEAD.
    const revision = read(join(root, 'react-tla.sha')).trim();
    writeRevisionStamp(dir, revision);
    for (const entry of readdirSync(root)) {
      if (entry.startsWith('.') || entry === 'react-tla.sha') continue;
      cpSync(join(root, entry), join(dir, entry), {
        recursive: true, filter: path => !['node_modules', 'generated'].includes(basename(path)),
      });
    }
  }
  const file = join(dir, 'package.json');
  const pkg = JSON.parse(read(file));
  if (!pkg.version || pkg.version !== manifest.version) {
    throw new Error('Pack version must match the source manifest');
  }
  // An installed gitHead takes precedence over the stamp.
  delete pkg.gitHead;
  // Only the checkout has the build scripts and the staging directory.
  delete pkg.scripts;
  delete pkg.publishConfig;
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
}

// pnpm reads this directory again after postpack. Refresh it before each pack
// and preserve tarballs that pnpm wrote here by default.
mkdirSync(join(root, '.react'), { recursive: true });
const next = mkdtempSync(join(root, '.react/pack-'));
try {
  stage(next);
  if (existsSync(output)) {
    if (!lstatSync(output).isDirectory() || existsSync(join(output, '.git'))) {
      throw new Error('Expected a staging directory at ' + output);
    }
    for (const name of readdirSync(output)) {
      if (name.endsWith('.tgz')) renameSync(join(output, name), join(next, name));
    }
    rmSync(output, { recursive: true });
  }
  renameSync(next, output);
} finally {
  rmSync(next, { force: true, recursive: true });
}
