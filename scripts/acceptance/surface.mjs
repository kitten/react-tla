import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isEntry } from '../../kit/entry.mjs';
import { checkLinks } from '../reference/links.mjs';
import { ledgers } from '../reference/llps.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const source = path => readFileSync(join(root, path), 'utf8');
const driver = /(?:^|[\s`])(scripts\/(?:check-flight-[\w.-]+|run-flight\.mjs|[\w.-]+\.cfg))\b|(?:--java\s+\d+|java\s+[^`\n]*tla2tools\.jar)|\b(?:until [^\n]{1,50} lands|in the next round|next free (?:question|ruling)|plan\.md|round \d+ (?:task|plan|handoff))\b/i;
const decision = /(?<![$\w])Q[1-9]\d*\b/;
export function procedures(file, text) {
  const errors = [];
  if (file.includes('/private/')) {
    if (/\b(?:until [^\n]{1,50} lands|in the next round|next free (?:question|ruling)|round \d+ handoff)\b/i.test(text)) errors.push(file+' retired planning instruction');
    return errors;
  }
  if (file.startsWith('docs/') || !/\.(?:md|sh|mjs|tla|ts)$/.test(file)) return errors;
  for (const [i, line] of text.split('\n').entries()) {
    if (!file.endsWith('.md') && !file.endsWith('.sh') && !/^\s*(?:\/\/|\/\*|\*|\\\*)/.test(line)) continue;
    const units = /(?:0112-flight-ordinary|FlightCaptureBeforeDiscovery|FlightCapturedReuse)/.test(file);
    if (driver.test(line) || decision.test(units ? line.replace(/\bQ[0-9]\b/g,'') : line)) errors.push(file+':'+(i+1)+' retired instruction or planning reference');
  }
  return errors;
}

export function artifacts(files, read) {
  const errors = [], hashes = new Map();
  for (const file of files) {
    const body = read(file);
    if ((!body.length && file !== 'tree/.gitkeep') ||
        /\.(?:tgz|tmp|bak|orig|rej)$/.test(file) ||
        (/\.(?:log|ndjson)$/.test(file) && !file.startsWith('llp/composition/tlc/') &&
         !ledgers.includes(file.slice('conformance/'.length)) &&
         !/^conformance\/(?:external-store-r001\/trace-uses(?:-silent)?|flight\/residuals-pin-production)\.ndjson$/.test(file))) {
      errors.push('Review unowned artifact ' + file);
    }
    // Equal cfg bytes in distinct modules do not mean the same check.
    const hash = createHash('sha256').update(body).digest('hex');
    const other = hashes.get(hash);
    if (other && !(file.endsWith('.cfg') && other.endsWith('.cfg') &&
        file.split('.')[0] !== other.split('.')[0])) errors.push('Duplicate ' + file + ' and ' + other);
    hashes.set(hash, file);
    if (file.endsWith('.json') && !/^conformance\/allowed(?:\.public)?\.json$/.test(file) &&
        body.trimStart().startsWith('[') && body.includes('"citation"') &&
        JSON.parse(body).some(entry=>entry?.citation && entry?.id && entry?.reason)) {
      errors.push('Review allowance copy ' + file);
    }
  }
  return errors;
}

export function packedSurface(root, contents) {
  const read = path => readFileSync(join(root, path), 'utf8');
  const has = path => contents.has('package/'+path);
  const errors = [];
  const requirePath = (from,path) => {
    if (!has(path)) errors.push(from+' requires missing package file '+path);
  };
  const pkg = JSON.parse(read('package.json'));
  for (const [key,target] of Object.entries({...pkg.bin,...pkg.exports})) {
    for (const entry of typeof target === 'string' ? [target] : Object.values(target)) {
      if (!entry.includes('*')) requirePath(key, entry.replace(/^\.\//,''));
    }
  }
  for (const file of contents) {
    const path = file.slice('package/'.length);
    if (!path.endsWith('.mjs')) continue;
    const text = read(path);
    for (const [,target] of text.matchAll(/^(?:import|export)\s+(?:[\w$*,\s]+|\{[^}]+\})?\s*(?:from\s*)?['"](\.[^'"\n]+)['"]/gm)) {
      requirePath(path,posix.join(posix.dirname(path),target));
    }
  }
  const dispatch = read('scripts/check-suite.mjs');
  for (const [,path] of dispatch.matchAll(/['"]((?:tree|scripts|kit)\/[\w./-]+\.mjs)['"]/g)) {
    if (path.startsWith('scripts/acceptance/')) continue;
    if (path==='scripts/flight/run.mjs' && dispatch.includes("name === 'flight-traces'")) continue;
    requirePath('dispatcher',path);
  }
  for (const {id,script} of JSON.parse(read('scripts/flight/cases.json')).cases) {
    if (!existsSync(join(root,'scripts',script))) errors.push(id+' missing source runner '+script);
  }
  for (const doc of ['README.md','skills/react-tla/SKILL.md']) {
    const text = read(doc);
    const peers = Object.entries(pkg.peerDependencies).map(([name,version]) => name+'@'+version);
    const install = text.match(/^pnpm add react-tla\b.*/m)?.[0].replaceAll('"','').split(/\s+/) ?? [];
    for (const peer of peers) if (!install.includes(peer)) errors.push(doc+' missing registry peer '+peer);
    for (const [,file] of text.matchAll(/\bnode_modules\/react-tla\/([\w./-]+\.(?:mjs|tla|cfg|json|md))\b/g)) {
      requirePath(doc,file);
    }
  }
  return errors;
}

export function verifySource() {
  const files = execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  const errors = artifacts(files,source);
  for (const file of files) if (/\.(?:md|sh|mjs|ts|tla)$/.test(file)) errors.push(...procedures(file,source(file)));
  errors.push(...checkLinks(root,files.filter(f=>f.endsWith('.md'))));
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Verified tracked artifacts, instructions and links in ' + files.length + ' files');
}
if (isEntry(import.meta.url)) verifySource();
