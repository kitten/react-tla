import { execFileSync } from 'node:child_process';
import {
  cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { checkoutGit, headRevision, writeRevisionStamp } from './pack-stamp.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = join(root, '.react/pack');
const read = path => readFileSync(path, 'utf8');
const manifest = JSON.parse(read(join(root, 'package.json')));

function stage(dir) {
  if (existsSync(join(root, '.git'))) {
    const revision = headRevision(root);
    const status = checkoutGit(root, 'status', '--porcelain');
    if (status && status !== ' M package.json\n' && status !== 'M  package.json\n') {
      throw new Error('Pack from a clean checkout or change only the root package.json version.');
    }
    const archive = join(dir, 'source.tar');
    checkoutGit(root, 'archive', '--output', archive, revision);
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
  // A temporary release version labels the committed source without changing its revision.
  if (typeof manifest.version !== 'string' || !manifest.version.trim()) {
    throw new Error('Pack requires a version in the root package.json.');
  }
  pkg.version = manifest.version;
  if (!isDeepStrictEqual(pkg, manifest)) {
    throw new Error('Only the root package.json version may differ from the committed manifest.');
  }
  // An installed gitHead takes precedence over the stamp.
  delete pkg.gitHead;
  // Keep public access on the staged package, without the checkout's scripts or directory settings.
  delete pkg.scripts;
  pkg.publishConfig = { access: pkg.publishConfig.access };
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
}

// The lifecycle shell execs Node so the parent is pnpm. Hold the stage
// through pnpm's last read, even for dry runs and interrupted commands.
function active(path, pid) {
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
    rmSync(join(path, pid), { force: true });
    return false;
  }
}

async function claimStage() {
  const locks = join(root, '.react/packing');
  mkdirSync(locks, { recursive: true });
  const owner = String(process.ppid);
  const ticket = join(locks, owner);
  const deadline = Date.now() + 30_000;
  for (;;) {
    // Announce before checking. If two contenders both back off, jitter
    // their retries so one can proceed while the other waits.
    writeFileSync(ticket, '');
    if (!readdirSync(locks).some(pid => pid !== owner && /^[1-9]\d*$/.test(pid) && active(locks, pid))) return owner;
    rmSync(ticket);
    if (Date.now() >= deadline) throw new Error('Another pnpm pack is reading the staging directory.');
    await setTimeout(50 + Math.random() * 100);
  }
}

mkdirSync(join(root, '.react'), { recursive: true });
const next = mkdtempSync(join(root, '.react/pack-'));
try {
  const owner = await claimStage();
  stage(next);
  writeFileSync(join(next, '.owner'), owner);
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
