import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { filesUnder, read, tlaPackage } from './specs.mjs';

// Checks the TLAPS proofs named by tree/**/*.proofs.mjs with the prover of
// the pinned tla-ts. A proof passes when every obligation is proved and the
// summary reports no missing or omitted proof; tlapm alone accepts a theorem
// with no proof. Each mutant edits a live module once and must make a named
// theorem fail. See LLP 0155 B13.
const { values: options } = parseArgs({
  options: {
    only: { type: 'string', multiple: true, default: [] },
    jobs: { type: 'string', default: '2' },
  },
});
const jobs = Number(options.jobs);
if (!Number.isInteger(jobs) || jobs < 1) throw new Error('--jobs takes a positive integer');

const tree = fileURLToPath(new URL('../tree/', import.meta.url));
const cli = join(tlaPackage, 'dist/cli.js');
const scratch = mkdtempSync(join(tmpdir(), 'react-tla-proofs-'));
const header = /^(?:THEOREM|LEMMA|PROPOSITION|COROLLARY)\s+(\w+)\s*==/;

function tlapm(dir, args, stackKiB) {
  return new Promise((done) => {
    const nodeArgs = stackKiB ? [`--stack-size=${stackKiB}`] : [];
    const child = spawn(process.execPath, [...nodeArgs, cli, 'tlapm', ...args], { cwd: dir });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('close', (status) => done({ status, output }));
  });
}

// Each theorem spans its header line to the line before the next header.
function theoremLines(source) {
  const starts = source.split('\n').flatMap((line, index) => {
    const match = header.exec(line);
    return match ? [{ name: match[1], start: index + 1 }] : [];
  });
  return starts.map((entry, index) => ({ ...entry, end: (starts[index + 1]?.start ?? Infinity) - 1 }));
}

function failedTheorems(output, module, theorems) {
  const failed = new Set();
  const locus = new RegExp(`File "\\./${module}\\.tla", line (\\d+), [^\\n]*\\n\\[ERROR\\]: Could not prove`, 'g');
  for (const [, line] of output.matchAll(locus)) {
    const hit = theorems.find(({ start, end }) => start <= Number(line) && Number(line) <= end);
    failed.add(hit ? hit.name : `line ${line}`);
  }
  return failed;
}

function stage(folder, label, files, edit) {
  const dir = join(scratch, label);
  mkdirSync(dir);
  for (const name of files) {
    copyFileSync(join(folder, name), join(dir, name));
  }
  if (edit) writeFileSync(join(dir, edit.file), read(join(dir, edit.file)).replace(edit.find, () => edit.replace));
  return dir;
}

// Compare live pins against executable text, not definitions quoted in
// comments or written after the module's closing line.
function liveCode(source) {
  let depth = 0;
  return source.replace(/"(?:\\.|[^"\\])*"|\(\*|\*\)|\\\*[^\n]*|./gs, (token) => {
    if (token === '(*') {
      depth++;
      return '';
    }
    if (token === '*)' && depth) {
      depth--;
      return '';
    }
    if (depth) return token === '\n' ? '\n' : '';
    return token.startsWith('\\*') ? '' : token;
  }).split(/^={4,}[ \t]*$/m, 1)[0];
}

// A dependency may instance only the modules it names, and those must be
// staged beside it (LLP 0176 B3). Its assumptions are the named texts, in
// order; each is followed by the next one, then by `after` (LLP 0176 B10).
function checkModule(file, expectedExtends, expectedAssumption, instances = [], after = 'VARIABLES') {
  const source = read(file);
  const code = source.replace(/\(\*[\s\S]*?\*\)/g, '').replace(/\\\*[^\n]*/g, '');
  const imports = code.match(/^\s*EXTENDS[^\n]*/gm)?.map((line) => line.trim()) ?? [];
  const instanced = [...code.matchAll(/\bINSTANCE\b(?:\s+(\w+))?/g)].map((match) => match[1]);
  if (imports.length !== 1 || imports[0] !== expectedExtends
      || instanced.some((name) => !instances.includes(name))) {
    throw new Error(`${file}: unexpected proof dependency`);
  }
  const assumptions = code.match(/^\s*(?:ASSUME|ASSUMPTION|AXIOM)\b[^\n]*/gm)?.map((line) => line.trim()) ?? [];
  const expected = [expectedAssumption ?? []].flat();
  if (assumptions.length !== expected.length || assumptions.some((text, index) => text !== expected[index])) {
    throw new Error(`${file}: unexpected proof assumption`);
  }
  expected.forEach((text, index) => {
    const next = index + 1 < expected.length ? 'ASSUME' : after;
    if (code.split(text).length !== 2 || code.split(text)[1].trimStart().split(/\s/, 1)[0] !== next) {
      throw new Error(`${file}: unexpected continuation of proof assumption`);
    }
  });
  return source;
}

async function pool(items, width, task) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await task(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, () => worker()));
  return results;
}

try {
  const tasks = [];
  const checked = [];
  for (const list of filesUnder(tree).filter((file) => file.endsWith('.proofs.mjs'))) {
    const { default: entry } = await import(pathToFileURL(list).href);
    const folder = dirname(list);
    const proofFile = resolve(folder, entry.module);
    const module = basename(proofFile, '.tla');
    const files = [entry.module, ...entry.deps.map(({ file }) => file)];
    if (entry.instances?.some((name) => !files.includes(`${name}.tla`))) {
      throw new Error(`${entry.module}: an instanced module is not staged`);
    }
    const source = checkModule(proofFile, entry.extends, undefined, entry.instances);
    for (const dep of entry.deps) {
      if (dep.instances?.some((name) => !files.includes(`${name}.tla`))) {
        throw new Error(`${dep.file}: an instanced module is not staged`);
      }
      checkModule(resolve(folder, dep.file), dep.extends, dep.assumption, dep.instances, dep.after);
    }
    for (const { file, text } of entry.premises ?? []) {
      if (!files.includes(file) || read(resolve(folder, file)).split(text).length !== 2) {
        throw new Error(`${module}: proof premise changed in ${file}`);
      }
    }
    // A live module that the prover cannot load is pinned by text: it takes
    // the named operators from a staged module (LLP 0176 B6).
    for (const { file, text } of entry.live ?? []) {
      const pinned = liveCode(text).trim();
      if (files.includes(file) || !pinned ||
          liveCode(read(resolve(folder, file))).split(pinned).length !== 2 ||
          read(resolve(folder, file)).split(text).length !== 2) {
        throw new Error(`${module}: live definition changed in ${file}`);
      }
    }
    if (entry.uses?.some(({ file }) => !files.includes(file))) {
      throw new Error(`${module}: a used theorem is not staged`);
    }
    const uses = (entry.uses ?? []).map((use) => ({ ...use, file: resolve(folder, use.file) }));
    checked.push({ module, file: proofFile, goal: entry.goal, uses });
    const goal = source.split('\n').filter((line) => line === entry.goal);
    if (goal.length !== 1 || source.split(entry.laws).length !== 2
        || !source.split(entry.laws)[1].trimStart().startsWith('THEOREM ')) {
      throw new Error(`${module}: proof goal or law list changed`);
    }
    if (/\bOMITTED\b/.test(source)) throw new Error(`${module}: omitted proof`);
    const theorems = theoremLines(source);
    const selected = (names) => !options.only.length || names.some((name) => options.only.includes(name));
    const task = { module, folder, files, theorems, stackKiB: entry.stackKiB };
    if (selected([module])) tasks.push({ ...task, kind: 'proof', label: module });
    for (const { name, file, find, replace, theorem } of entry.mutants) {
      const target = resolve(folder, file);
      if (dirname(target) !== folder || !files.includes(file)) throw new Error(`${name}: the mutant target must be beside the proof`);
      if (!find || read(target).split(find).length !== 2 || find === replace) {
        throw new Error(`${name}: expected one changed source match`);
      }
      if (!theorems.some((entry) => entry.name === theorem)) throw new Error(`${name}: no theorem ${theorem}`);
      if (selected([module, name])) {
        tasks.push({ ...task, kind: 'mutant', label: name, theorem,
          edit: { file: basename(target), find, replace } });
      }
    }
  }
  // A theorem that a proof imports from a staged dependency must be the
  // checked goal of that dependency's own entry (LLP 0176 B5).
  for (const { module, uses } of checked) {
    for (const use of uses) {
      if (!checked.some(({ file, goal }) => file === use.file && goal === use.goal)) {
        throw new Error(`${module}: ${use.goal} is not a checked proof goal`);
      }
    }
  }
  const unmatched = options.only.filter((name) => !tasks.some(({ module, label }) => name === module || name === label));
  if (unmatched.length) throw new Error(`--only matched nothing: ${unmatched.join(', ')}`);

  const results = await pool(tasks, jobs, async (task) => {
    const dir = stage(task.folder, task.label, task.files, task.edit);
    const run = await tlapm(dir, [`${task.module}.tla`], task.stackKiB);
    const summary = task.kind === 'proof' ? await tlapm(dir, ['--summary', `${task.module}.tla`], task.stackKiB) : undefined;
    return { run, summary };
  });
  let failed = false;
  tasks.forEach((task, index) => {
    const { run, summary } = results[index];
    if (task.kind === 'proof') {
      const proved = /\[INFO\]: All (\d+) obligations? proved\./.exec(run.output);
      const count = /obligations_count = (\d+)/.exec(summary.output);
      const gaps = [...summary.output.matchAll(/(missing|omitted)_proofs_count = (\d+)/g)].filter(([, , n]) => n !== '0');
      if (run.status !== 0 || !proved || summary.status !== 0 || !count || count[1] !== proved[1] || gaps.length) {
        failed = true;
        console.error(`FAIL ${task.module}\n${run.output}\n${summary.output}`);
      } else {
        console.log(`PASS ${task.module}: ${proved[1]} obligations proved, no missing or omitted proof`);
      }
    } else {
      const hit = failedTheorems(run.output, task.module, task.theorems);
      if (run.status === 0 || !hit.has(task.theorem)) {
        failed = true;
        console.error(`FAIL ${task.label}: expected ${task.theorem} to fail; failed: ${[...hit].join(', ') || 'none'}\n${run.output}`);
      } else {
        console.log(`PASS ${task.label} breaks ${task.theorem} (failed: ${[...hit].join(', ')})`);
      }
    }
  });
  if (failed) process.exitCode = 1;
  else console.log(`Checked ${tasks.length} proof items${options.only.length ? ' (partial)' : ''}`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
