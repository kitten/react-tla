import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isEntry } from '../../../kit/entry.mjs';
import { checkLinks } from '../../../src/reference/verification/links.mjs';
import { ledgers } from '../../../src/reference/verification/llps.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const source = path => readFileSync(join(root, path), 'utf8');
// Scheduler fixture families also name checks in the stored conformance reports.
const schedulerFamilies = new Set(readdirSync(join(root, 'tree/l0/root-schedule'))
  .flatMap(name => name.match(/^rr\d+(?=-neighbourhood\.mjs$)/) ?? []));
const decision = /(?<![a-z0-9])q[-#]?\d+[a-z]?(?![a-z0-9])/gi;
// Single-digit Flight task IDs and occurrence ordinals describe the wire.
// Four-digit P labels name source-line events in the scalar model.
const planning = new RegExp([
  /\b(?:plans?|rounds?|sprints?|threads?|milestones?|phases?|drivers?)(?:[._-]|[ \t]*#?[ \t]*)(?:[a-z]-?)?\d+[a-z]?\b/,
  /\b(?:lan-|rr)\d+\b|\b(?:rtla|react-tla)-[a-e]-?\d+-|\b(?:task|ordinal)\s+\d+:/,
  /(?:^\s*\/\/\s*|\b(?:test|it|describe)\(\s*['"`])[a-e]-?\d+:/,
  /(?:^|[^a-z0-9])(?:wp|task|ordinal|work[ _-]package)[_-]\d+(?![a-z0-9])|\bwork[ _-]package\s+(?:wp[ _-]?)?\d+\b/,
  /\b(?:ordinal|task)\s*(?:#\s*\d+|\d{2,})\b|\b(?:review|audit|task|thread|planning) ordinal\b/,
  /\b(?:plan|phase)[ -][a-z]\b|\b(?:todo|review|audit|fix) (?:task|round) #?\d+\b/,
  /\b(?:plan|planning|decisions|docs\/brief)\.md\b|\b(?:driver|coordinator) (?:call|decision|asked|ruled|approved|said)\b/,
  /\b(?:(?:of (?:that|this)|[a-z]+-[a-z]+)\s+round(?![ -]trip)|review\s+probe|decision\s+log)\b/,
  /\b(?:next free (?:question|ruling)|in the next\s+round|until\s+[^\n]{1,50} lands|planning\s+task|round\s+handoff|task\s+burndown)\b/,
  /\b(?:t\d+u|P\d+\.\d+|S\d\d-\d\d|[PS]\d{2}|P\d+(?:–P\d+)?(?= ·| (?:core|host platforms|return,|Flight (?:capture|wire)|gate\b))|P\d+(?:P\d+)?(?=--))\b/,
  /t3-thread:\/\//,
].map(pattern => pattern.source).join('|'), 'gi');
const retired = /\bscripts\/(?:check-flight-[\w.-]+|run-flight\.mjs|[\w.-]+\.cfg)\b|--java\s+\d+|java\s+[^\n`]*tla2tools\.jar/gi;

function technical(file, line) {
  // Flight Map references are a case-sensitive tag followed by a hex row ID.
  line = line.replace(/\$Q[0-9a-f]+\b/g, '');
  if (file === 'pnpm-lock.yaml') return line.replace(/sha512-[a-zA-Z0-9+/=]+/g, '');
  if (file.endsWith('/FlightEntryTransportProof.tla')) {
    const offset = line.indexOf('\\*');
    const end = offset < 0 ? line.length : offset;
    return line.slice(0,end).replace(/\bq[12]\b/g,'') + line.slice(end);
  }
  if (file.endsWith('/FlightOrdinaryIdentity.tla')) {
    const offset = line.indexOf('\\*');
    const end = offset < 0 ? line.length : offset;
    return line.slice(0,end).replace(/"q[12]"|\bq[12](?=\s*\|->\s*"q")/g,'') + line.slice(end);
  }
  if (/^llp\/016[14]-/.test(file)) return line.replace(/(?:holds|with the ID) `q[2]`/g,'');
  if (file.startsWith('llp/0105-')) return line.replace(/(?:state|from) q[0]\b/g,'');
  return line;
}

export function references(file, text) {
  const hits = [];
  const lines = text.split('\n');
  const inspect = (line, number) => {
    for (const [kind, pattern] of [['decision', decision], ['planning', planning], ['retired instruction', retired]]) {
      for (const [token] of line.matchAll(pattern)) {
        if (schedulerFamilies.has(token.toLowerCase())) continue;
        hits.push({ file, number, kind, token });
      }
    }
  };
  inspect(file, 0);
  for (const [i,line] of lines.entries()) {
    // Give the round-trip exception its next word across a Markdown soft break.
    const wrapped = /\bround\s*$/i.test(line) && /^\s*trips?\b/i.test(lines[i+1] ?? '');
    inspect(technical(file,wrapped ? line.trimEnd() + ' trip' : line), i+1);
  }
  return hits;
}

export function procedures(file, text) {
  return references(file,text).map(({number,kind,token}) => file + ':' + number + ' remove ' + kind + ' reference ' + token);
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
    const mirror = other === 'conformance/allowed.json' && file === 'conformance/allowed.public.json';
    if (other && !mirror && !(file.endsWith('.cfg') && other.endsWith('.cfg') &&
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
  const dispatch = read('src/cli/check.mjs');
  for (const [,path] of dispatch.matchAll(/['"]((?:tree|src|kit)\/[\w./-]+\.mjs)['"]/g)) {
    requirePath('dispatcher',path);
  }
  for (const {id,script} of JSON.parse(read('src/flight/cases.json')).cases) {
    if (!existsSync(join(root,script))) errors.push(id+' missing source runner '+script);
  }
  for (const doc of ['README.md','skills/react-tla/SKILL.md']) {
    const text = read(doc);
    const peers = Object.entries(pkg.peerDependencies).map(([name,version]) => name+'@'+version);
    const install = text.match(/^pnpm add (?:-D )?@0no-co\/react-tla .*/m)?.[0].replaceAll('"','').split(/\s+/) ?? [];
    for (const peer of peers) if (!install.includes(peer)) errors.push(doc+' missing registry peer '+peer);
    for (const [,file] of text.matchAll(/\bnode_modules\/@0no-co\/react-tla\/([\w./-]+\.(?:mjs|tla|cfg|json|md))\b/g)) {
      requirePath(doc,file);
    }
  }
  return errors;
}

export function verifySource() {
  const files = execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
  const errors = artifacts(files,source);
  for (const file of files) errors.push(...procedures(file,source(file)));
  errors.push(...checkLinks(root,files.filter(f=>f.endsWith('.md'))));
  if (errors.length) throw Error(errors.join('\n'));
  console.log('Verified tracked artifacts, instructions and links in ' + files.length + ' files');
}
if (isEntry(import.meta.url)) verifySource();
