import { checkCoverage } from '../../scripts/check/acceptance/compatibility.mjs';
import { packedSurface } from '../../scripts/check/acceptance/surface.mjs';
import { checkLinks } from '../../src/reference/verification/links.mjs';
import { verifyModelCensus } from '../../scripts/check/package/census.mjs';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, relative } from 'node:path';
import { promisify } from 'node:util';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { reachedTraceAcceptance } from '../../kit/host-replay.mjs';
import { modelVerdict, mutantVerdict, parseViolation, stateCounts } from '../../src/checker/check-report.mjs';
import { checkerCommand, checkModule, checkModuleAsync } from '../../src/checker/checker.mjs';
import { headRevision, writeRevisionStamp } from '../../scripts/package/pack-stamp.mjs';
import { engine, everystatePackage, filesUnder, legacyPackage, moduleImports, moduleIndex, moduleLibraries, read } from '../../src/checker/specs.mjs';

let root;
const tree = () => join(root, 'tree');
const module = (path, body) => {
  const file = join(tree(), path);
  mkdirSync(dirname(file), { recursive: true });
  const name = path.match(/([^/]+)\.tla$/)[1];
  writeFileSync(file, `---- MODULE ${name} ----\n${body}\n====\n`);
  return file;
};

beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'specs-test-')); });
afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(root, { recursive: true, force: true });
});

test('reads EXTENDS and INSTANCE names outside comments', () => {
  expect(moduleImports([
    '---- MODULE A ----', 'EXTENDS B, Integers,', '  C', '\\* INSTANCE D', '(* EXTENDS E *)',
    'F == INSTANCE G WITH x <- 1', '====', 'INSTANCE H',
  ].join('\n'))).toEqual(['B', 'Integers', 'C', 'G']);
});

test('quoted delimiters, nested comments and preambles cannot change module dependencies', () => {
  expect(moduleImports([
    'INSTANCE Preamble', '---- MODULE A ----', 'Fake == "INSTANCE Missing"',
    '\\* ignored\rINSTANCE InComment\u2028EXTENDS StillInComment',
    '(* nested (* x *) INSTANCE Bad', '====', '*)',
    'X == "(*"', 'K == INSTANCE Actual', 'Y == "*)"', '====',
  ].join('\n'))).toEqual(['Actual']);
});

test('adds the directory of a module found elsewhere, in the baseline and in a copy', () => {
  module('a/Ready.tla', 'EXTENDS Sequences');
  module('b/View.tla', 'EXTENDS Integers');
  const main = module('b/Main.tla', 'EXTENDS View, FiniteSets\nRow == INSTANCE Ready');
  const index = moduleIndex(tree());
  expect(moduleLibraries(tree(), index, main)).toEqual([join(tree(), 'a')]);
  const copy = join(root, 'copy');
  cpSync(tree(), copy, { recursive: true });
  expect(moduleLibraries(copy, index, join(copy, 'b/Main.tla'))).toEqual([join(copy, 'a')]);
});

test('follows imports of library modules', () => {
  module('a/Ready.tla', 'INSTANCE Words');
  module('c/Words.tla', 'EXTENDS Naturals');
  const main = module('b/Main.tla', 'Row == INSTANCE Ready');
  expect(moduleLibraries(tree(), moduleIndex(tree()), main)).toEqual([join(tree(), 'a'), join(tree(), 'c')]);
});

test('needs no library for local and symlinked modules', () => {
  const shared = module('a/Shared.tla', 'EXTENDS Naturals');
  const main = module('b/Main.tla', 'EXTENDS Shared');
  symlinkSync(shared, join(tree(), 'b/Shared.tla'));
  expect(moduleLibraries(tree(), moduleIndex(tree()), main)).toEqual([]);
});

test('collects only the resolved closure, including local, aliased and transitive imports once', () => {
  const main = module('b/Main.tla', 'EXTENDS View, Shared\nRow == INSTANCE Ready');
  const view = module('b/View.tla', 'EXTENDS Shared');
  const shared = module('a/Shared.tla', 'EXTENDS Naturals');
  symlinkSync(shared, join(tree(), 'b/Shared.tla'));
  const ready = module('c/Ready.tla', 'INSTANCE Words');
  const words = module('d/Words.tla', 'EXTENDS Shared');
  module('c/Unused.tla', 'INSTANCE Missing');
  const files = [];
  const index = moduleIndex(tree());
  expect(moduleLibraries(tree(), index, main, files)).toEqual(moduleLibraries(tree(), index, main));
  expect(files).toEqual([main, view, shared, ready, words].map(file => realpathSync(file)));
});

test('never hands a caller partial, shadowed or substituted model inputs', () => {
  const main = module('b/Main.tla', 'EXTENDS Local\nRow == INSTANCE Shared');
  module('b/Local.tla', '');
  const files = [];
  const collect = () => moduleLibraries(tree(), moduleIndex(tree()), main, files);
  expect(collect).toThrow(/Shared is unresolved/);
  const shared = module('a/Shared.tla', '');
  const other = module('c/Local.tla', '');
  expect(collect).toThrow(/Local is ambiguous/);
  rmSync(other);
  const alias = join(tree(), 'b/Shared.tla');
  symlinkSync(main, alias);
  expect(collect).toThrow(/unexpected source for Shared/);
  rmSync(alias);
  const outside = join(root, 'Shared.tla');
  cpSync(shared, outside);
  symlinkSync(outside, alias);
  expect(collect).toThrow(/outside the model tree/);
  expect(files).toEqual([]);
});

test('fails on unresolved and ambiguous modules', () => {
  const missing = module('b/Missing.tla', 'EXTENDS Absent');
  expect(() => moduleLibraries(tree(), moduleIndex(tree()), missing)).toThrow(/Absent is unresolved/);
  module('a/Twin.tla', '');
  module('c/Twin.tla', '');
  const twin = module('b/Twin2.tla', 'INSTANCE Twin');
  expect(() => moduleLibraries(tree(), moduleIndex(tree()), twin)).toThrow(/Twin is ambiguous/);
});

test('fails when a library shadows a module the checked module resolves locally', () => {
  module('a/Ready.tla', 'INSTANCE View');
  module('a/View.tla', '');
  const main = module('b/Main.tla', 'EXTENDS View\nRow == INSTANCE Ready');
  module('b/View.tla', '');
  expect(() => moduleLibraries(tree(), moduleIndex(tree()), main)).toThrow(/View is ambiguous/);
});

test('passes the library path to everystate and custom wrappers', () => {
  const tail = ['-workers', '1', '-config', 'M.cfg', 'M.tla'];
  const flag = `-DTLA-Library=/x${delimiter}/y`;
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], 'cli.js')).toEqual(
    { executable: process.execPath, args: ['cli.js', flag, ...tail] });
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], '/bin/everystate')).toEqual(
    { executable: '/bin/everystate', args: [flag, ...tail] });
  expect(checkerCommand('M.tla', 'M.cfg', 1, ['/x', '/y'], '').args).toEqual([flag, ...tail]);
  expect(() => checkerCommand('M.tla', 'M.cfg', 1, ['/x'], 'everystate -DTLA-Library=/z'))
    .toThrow(/sets TLA-Library/);
});

test('removed checker overrides fail before checking', () => {
  for (const command of ['tlc', 'java -cp t.jar tlc2.TLC', 'java -jar t.jar', 'tla-ts']) {
    expect(() => checkerCommand('M.tla', 'M.cfg', 1, [], command)).toThrow(/everystate/);
  }
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', "import './src/checker/specs.mjs'"], {
    cwd: new URL('../../', import.meta.url), encoding: 'utf8', env: { ...process.env, REACT_TLA_ENGINE: 'legacy' },
  });
  expect(result.status).not.toBe(0);
  expect(result.stderr).toContain('Unsupported REACT_TLA_ENGINE=legacy');
});

const guide = read(new URL('../../llp/0483-library-verification.guide.md', import.meta.url));
const adapters = read(new URL('../../llp/0484-adapters-and-replay.guide.md', import.meta.url));
const install = guide.split('## Verify the installed package\n')[1];

test('the direct dependency inventory follows the installed and workspace manifests', () => {
  const manifest = path => JSON.parse(read(new URL('../../' + path + 'package.json', import.meta.url)));
  const packages = [manifest(''), manifest('harness/'), manifest('kit/')];
  const [installed, harness, kit] = packages;
  expect(Object.keys(harness.devDependencies).sort()).toEqual([
    'jest-react', 'react', 'react-art', 'react-cache', 'react-dom', 'react-is', 'react-refresh', 'react-server-dom-webpack',
    'react-test-renderer', 'typescript', 'use-subscription', 'use-sync-external-store',
  ]);
  expect(harness.peerDependencies).toEqual({react: '19.3.1', 'react-dom': '19.3.1'});
  expect(harness.devDependencies).toMatchObject(harness.peerDependencies);
  for (const workspace of [harness, kit]) {
    expect(installed.dependencies).toMatchObject(workspace.dependencies);
  }
  const [, ...rows] = read(new URL('../../llp/dependency-audit.tsv', import.meta.url)).trimEnd().split('\n');
  for (const [index, pkg] of packages.entries()) {
    const declarations = {};
    if (pkg.packageManager) declarations.pnpm = [['packageManager', pkg.packageManager.split('@')[1]]];
    for (const section of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']) {
      for (const [name, version] of Object.entries(pkg[section] ?? {})) {
        (declarations[name] ??= []).push([section, version]);
      }
    }
    const recorded = {};
    for (const row of rows) {
      const fields = row.split('\t');
      const sections = fields[index + 4];
      if (sections === '-') continue;
      recorded[fields[0]] = sections.split(',').map(value => {
        const [section, version = fields[2]] = value.split('@');
        return [section, version];
      });
    }
    expect(recorded).toEqual(declarations);
  }
});

test('the installed interface includes the named APIs, model assets and evidence', () => {
  const manifest = JSON.parse(read(new URL('../../package.json', import.meta.url)));
  const typed = [
    '.', './loader', './checker', './integration', './models', './specs', './mutants',
    './public-contracts', './explain', './host-replay', './gate', './run', './report', './adapter-protocol',
  ];
  for (const name of typed) {
    expect(manifest.exports[name], name).toMatchObject({
      types: expect.stringMatching(/\.d\.ts$/), default: expect.stringMatching(/\.mjs$/),
    });
  }
  const contracts = [
    'activity', 'child-reconcile', 'children', 'commit-phase', 'context-propagation', 'context',
    'dom-dispatch', 'dom-event-priority', 'dom-host', 'effects-refs', 'effects', 'error-boundaries',
    'external-store', 'external-stores', 'fabric-surface', 'fizz-stream', 'flight-transport', 'hydration',
    'memo', 'reconciler', 'refs', 'render-commit', 'render-phase', 'strict-mode', 'suspense-transitions',
    'suspense', 'transitions', 'update-queue', 'use-reducer',
  ];
  const environments = [
    'action-queue', 'cache-observation', 'commit-observation', 'external-store', 'hook-observation',
    'lifetime', 'resource-attempt', 'root', 'scheduler', 'store-attempt', 'store-boundary',
    'suspense-transitions', 'suspense', 'transition-schedule', 'update-queue-class-selection', 'update-queue',
  ];
  expect(Object.keys(manifest.exports).sort()).toEqual([
    ...typed,
    ...contracts.map(name => `./contracts/${name}.tla`),
    ...environments.map(name => `./environments/${name}.tla`),
    './adapter-protocol.schema.json', './allowed.json', './contract-catalogue.json', './SKILL.md',
    './tree/*', './package.json',
  ].sort());
});

test('loads the documented archive and semantic exports with the runtime dependencies', () => {
  const pkg = join(root, 'node_modules/@0no-co/react-tla');
  const copy = path => cpSync(new URL('../../' + path, import.meta.url), join(pkg, path), {
    recursive: true,
    filter: src => !/(?:^|\/)(?:node_modules|generated)(?:\/|$)/.test(src),
  });
  copy('package.json');
  const manifest = JSON.parse(read(join(pkg, 'package.json')));
  expect(manifest).toMatchObject({
    name: '@0no-co/react-tla', version: expect.any(String), type: 'module', engines: { node: '>=22' }, packageManager: 'pnpm@12.30.1',
  });
  expect(manifest).not.toHaveProperty('private');
  expect(Object.keys(manifest.dependencies).sort()).toEqual([
    '2g', 'everystate', 'jsdom', 'react-reconciler', 'scheduler', 'tla-ts',
  ]);
  expect(manifest.peerDependencies).toEqual({react: '19.3.1', 'react-dom': '19.3.1', typescript: '^6.0.3'});
  expect(manifest.peerDependenciesMeta?.typescript?.optional).not.toBe(true);
  expect(manifest.devDependencies).toMatchObject({react: '19.3.1', 'react-dom': '19.3.1'});
  expect(manifest.devDependencies.typescript).toBe('6.0.3');
  expect(manifest).not.toHaveProperty('main');
  expect(manifest.bin).toEqual({ 'react-tla': './src/cli/react-tla.mjs' });
  expect(Array.isArray(manifest.files) && manifest.files.length > 0).toBe(true);
  expect(manifest.files).toEqual(expect.arrayContaining(['src/', 'examples/', 'llp/*.explainer.md', 'llp/*.guide.md']));
  expect(manifest.files).not.toContain('llp/');
  expect(manifest.files.some(entry => /^!?scripts\//.test(entry))).toBe(false);
  expect(manifest.files).toContain('skills/');
  expect(manifest.files).toContain('react-tla.sha');
  expect(manifest.files).toContain('conformance/*-index.md');
  expect(manifest.files).not.toContain('conformance/reports/');
  expect(manifest.files.some(entry => entry.startsWith('docs/'))).toBe(false);
  expect(manifest.exports).toMatchObject({
    '.': { types: './src/api.d.ts', default: './src/api.mjs' },
    './checker': { types: './src/checker/checker.d.ts', default: './src/checker/checker.mjs' },
    './specs': { types: './src/checker/specs.d.ts', default: './src/checker/specs.mjs' },
    './mutants': { types: './src/checker/check-report.d.ts', default: './src/checker/check-report.mjs' },
    './public-contracts': { types: './src/contracts/public-contracts.d.ts', default: './src/contracts/public-contracts.mjs' },
    './explain': { types: './src/reference/lookup/explain.d.ts', default: './src/reference/lookup/explain.mjs' },
    './host-replay': { types: './kit/host-replay.d.ts', default: './kit/host-replay.mjs' },
    './gate': { types: './kit/reporting/allowed.d.ts', default: './kit/reporting/allowed.mjs' },
    './run': { types: './kit/replay/run.d.ts', default: './kit/replay/run.mjs' },
    './report': { types: './kit/reporting/report.d.ts', default: './kit/reporting/report.mjs' },
    './adapter-protocol': { types: './kit/adapter-protocol.d.ts', default: './kit/adapter-protocol.mjs' },
    './adapter-protocol.schema.json': './kit/adapter-protocol.schema.json',
    './allowed.json': './conformance/allowed.public.json',
    './contract-catalogue.json': './public/contract-catalogue.json',
    './SKILL.md': './skills/react-tla/SKILL.md',
    './contracts/external-store.tla': './public/contracts/ExternalStoreContract.tla',
    './environments/update-queue.tla': './public/environments/UpdateQueueEnvironment.tla',
    './tree/*': './tree/*',
    './package.json': './package.json',
  });
  for (const dir of ['kit', 'harness']) {
    expect(JSON.parse(read(new URL('../../' + dir + '/package.json', import.meta.url))).private).toBe(true);
  }
  // Keep runtime dependencies below @0no-co/react-tla, out of the caller's search path.
  mkdirSync(join(pkg, 'node_modules'));
  for (const dep of ['2g', 'react', 'react-reconciler', 'scheduler', 'typescript']) {
    symlinkSync(realpathSync(new URL(`../../node_modules/${dep}`, import.meta.url)), join(pkg, `node_modules/${dep}`));
  }
  symlinkSync(everystatePackage, join(pkg, 'node_modules/everystate'));
  symlinkSync(legacyPackage, join(pkg, 'node_modules/tla-ts'));
  for (const entry of ['src', 'examples', 'skills', 'public', 'react-tla.sha', 'react.sha', 'harness', 'kit', 'tree']) copy(entry);
  const imports = new Map();
  for (const [, path, names] of install.matchAll(/^\| \[(@0no-co\/react-tla\/[\w-]+)\]\(.+?\) \| (.+) \|$/gm)) {
    imports.set(path, names.replaceAll('`', ''));
  }
  expect([...imports.keys()]).toEqual([
    '@0no-co/react-tla/checker', '@0no-co/react-tla/specs', '@0no-co/react-tla/mutants', '@0no-co/react-tla/host-replay',
    '@0no-co/react-tla/gate', '@0no-co/react-tla/run', '@0no-co/react-tla/report',
  ]);
  imports.set('@0no-co/react-tla/public-contracts', 'library, tree');
  imports.set('@0no-co/react-tla/tree/l0/root-schedule/drive.mjs', 'fixtures, drive');
  for (const [, names, path] of (guide + adapters).matchAll(/^import \{ (.+) \} from '(@0no-co\/react-tla\/.+)'$/gm)) {
    const documented = imports.get(path);
    for (const name of names.split(', ')) expect(documented?.split(', '), path).toContain(name);
  }
  const input = [
    `import * as rootApi from '@0no-co/react-tla'; for (const k of ['checkModule', 'consumerVerdict', 'checkPublicBoundary', 'auditPublicBoundary', 'proofLookup', 'replayWordTrace', 'captureReleaseTrace', 'sequentialQueueAdapterPath', 'positionsFor', 'replay', 'run', 'runReport']) if (!(k in rootApi)) throw new Error('@0no-co/react-tla:' + k);`,
    ...[...imports].map(([path, names], i) => `import * as p${i} from '${path}'; for (const k of ${JSON.stringify(names.split(', '))}) if (!(k in p${i})) throw new Error('${path}:' + k);`),
    `import.meta.resolve('@0no-co/react-tla/adapter-protocol.schema.json');`,
    `import.meta.resolve('@0no-co/react-tla/contract-catalogue.json');`,
    `import.meta.resolve('@0no-co/react-tla/SKILL.md');`,
    `import.meta.resolve('@0no-co/react-tla/contracts/external-store.tla');`,
    `import.meta.resolve('@0no-co/react-tla/environments/update-queue.tla');`,
  ].join('\n');
  const result = spawnSync(process.execPath, ['--input-type=module'], { cwd: root, input, encoding: 'utf8' });
  expect(result.status, result.stderr).toBe(0);
});

test('the archive comparison distinguishes omitted aliases from changed links and missing inputs', () => {
  const pkg = join(root, 'node_modules/@0no-co/react-tla');
  const source = join(root, 'source');
  mkdirSync(join(source, 'tree'), { recursive: true });
  writeFileSync(join(source, 'package.json'), '{"name":"@0no-co/react-tla","private":true}');
  writeFileSync(join(source, 'tree/M.tla'), 'original');
  cpSync(source, pkg, { recursive: true });
  symlinkSync('M.tla', join(source, 'tree/A.tla'));
  const input = install.split("<<'JS'\n")[1].split('\nJS\n')[0];
  function verify(status, message) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-', source],
      { cwd: root, input, encoding: 'utf8' });
    expect(result.status, result.stderr).toBe(status);
    expect(status ? result.stderr : result.stdout).toContain(message);
  }
  verify(0, 'aliases: 1, omitted: 1');
  const alias = join(pkg, 'tree/A.tla');
  symlinkSync('M.tla', alias);
  verify(0, 'aliases: 1, omitted: 0');
  rmSync(alias);
  symlinkSync('../package.json', alias);
  verify(1, join('tree', 'A.tla'));
  rmSync(alias);
  const model = join(pkg, 'tree/M.tla');
  writeFileSync(model, 'changed');
  verify(1, join('tree', 'M.tla'));
  rmSync(model);
  verify(1, 'Missing ' + join('tree', 'M.tla'));
});

test('resolves the pinned checker and generator from runtime dependencies', () => {
  const { dependencies } = JSON.parse(read(new URL('../../package.json', import.meta.url)));
  expect(dependencies.everystate).toBe('0.4.13');
  expect(dependencies['tla-ts']).toBe('0.0.22');
  expect(JSON.parse(read(join(everystatePackage, 'package.json')))).toMatchObject({ name: 'everystate', version: '0.4.13' });
  expect(JSON.parse(read(join(legacyPackage, 'package.json')))).toMatchObject({ name: 'tla-ts', version: '0.0.22' });
  expect(engine).toBe('everystate');
  const { executable } = checkerCommand('M.tla', 'M.cfg', 1, [], '');
  const native = join(everystatePackage, 'native', process.platform + '-' + process.arch,
    process.platform === 'win32' ? 'everystate.exe' : 'everystate');
  expect(executable).toBe(existsSync(native) ? native : process.execPath);
});

test('reports checker success and an undefined invariant separately', async () => {
  vi.stubEnv('TLA_CHECKER', undefined);
  const file = module('M.tla', "VARIABLE x\nInit == x = 0\nNext == x' = x\nSafe == x = 0");
  const cfg = join(root, 'M.cfg');
  const config = 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ';
  writeFileSync(cfg, config + 'Safe\n');
  const ok = checkModule(file, cfg, root);
  expect(ok.status).toBe(0);
  expect(ok.output).toContain('No error has been found');
  writeFileSync(cfg, config + 'Absent\n');
  const bad = await checkModuleAsync(file, cfg, root);
  expect(bad.status).toBe(151);
  expect(bad.output).toMatch(/invariant Absent[\s\S]*not defined/);
});

test.each(['default', 'wasm'])('grades initial, stuttering and cyclic counterexamples with %s', backend => {
  const driver = realpathSync(new URL('../../src/models/engine/wasm-cli.mjs', import.meta.url));
  vi.stubEnv('TLA_CHECKER', backend === 'wasm' ? '"' + driver + '"' : undefined);
  module('Probe.tla', String.raw`VARIABLES cursor, x
Init == cursor = 0 /\ x = FALSE
TextInit == cursor = 1 /\ x = "22 states generated, 16 distinct states found"
Both == cursor = 0 /\ x \in {FALSE, TRUE}
Step == x' = ~x /\ UNCHANGED cursor
Idle == UNCHANGED <<cursor, x>>
TypeOK == cursor = 0
NeverAccepted == cursor # 0
Second == ~x
Live == <>x
Stay == <>[]x \/ <>[]~x`);
  const check = (init, next, selection) => {
    writeFileSync(join(tree(), 'Probe.cfg'), 'INIT ' + init + ' NEXT ' + next + ' CHECK_DEADLOCK FALSE ' + selection);
    return checkModule('Probe.tla', 'Probe.cfg', tree());
  };
  const clean = check('Init', 'Step', 'INVARIANT TypeOK');
  expect(modelVerdict(clean).pass, clean.output).toBe(true);
  for (const marker of ['Stuttering', 'Back to state 1', 'State 1: Stuttering', 'Back to state']) {
    expect(modelVerdict({...clean, output: clean.output + '\n' + marker}).pass).toBe(false);
  }
  const initial = check('Init', 'Step', 'INVARIANT NeverAccepted');
  expect(reachedTraceAcceptance(initial, { rows: 0 }), initial.output).toBe(true);
  const text = check('TextInit', 'Idle', 'INVARIANT TypeOK');
  expect(parseViolation(text)).toMatchObject({ property: 'TypeOK', states: 1 });
  expect(stateCounts(text.output)).toEqual(text.output.includes('(WebAssembly,') ? { generated: 1, distinct: 1 } : {});
  const second = check('Both', 'Step', 'INVARIANT Second');
  const safety = check('Init', 'Step', 'INVARIANT Second');
  const stutter = check('Init', 'Idle', 'PROPERTY Live');
  const loop = check('Init', 'Step', 'PROPERTY Stay');
  for (const record of [
    'Progress(1) at time: 9 states generated, 4 distinct states found, 1 states left on queue.',
    'Checking temporal properties for the current state space with 3 total distinct states at (t)',
    'Computing initial states...',
  ]) {
    for (const run of [clean, initial, second, safety, stutter, loop]) {
      const grade = output => run === clean
        ? modelVerdict({ ...run, output }).pass
        : Boolean(parseViolation({ ...run, output }));
      expect(grade(run.output + '\n \r\n')).toBe(true);
      expect(grade(run.output + '\n' + record)).toBe(false);
      expect(grade(run.output.replace(/^Finished in /m, record + '\nFinished in '))).toBe(false);
    }
  }
  for (const [run, property, states] of [[second, 'Second', 1], [safety, 'Second', 2], [stutter, 'Live', 1], [loop, 'Stay', 2]]) {
    expect(parseViolation(run), run.output).toMatchObject({property, states});
    for (const marker of ['State', 'Back to state', 'Stuttering at 5']) {
      for (const output of [run.output + '\n' + marker, marker + '\n' + run.output,
        run.output.replace(/^State 1:/m, marker + '\nState 1:')]) {
        if (output !== run.output) expect(parseViolation({ ...run, output })).toBeNull();
      }
    }
  }
  for (const finish of ['Finished in', 'Finished in ', 'Finished in 12', 'Finished in 00s at ']) {
    const truncate = run => ({...run, output: run.output.replace(/^Finished in .+$/m, finish)});
    expect(modelVerdict(truncate(clean)).pass).toBe(false);
    expect(reachedTraceAcceptance(truncate(initial), {rows: 0})).toBe(false);
    for (const run of [second, stutter, loop]) expect(parseViolation(truncate(run))).toBeNull();
  }
  const altered = (run, from, to) => parseViolation({...run, output: run.output.replace(from, to)});
  expect(altered(loop, 'Back to state 1', 'Back to state 3')).toBeNull();
  expect(altered(stutter, 'Stuttering', 'Incomplete')).toBeNull();
  if (backend === 'wasm') {
    expect(parseViolation({...second, output: 'TLC2 Version (everystate 0.4.13)\n' + second.output})).toBeNull();
    expect(altered(second, 'State 1:', 'State 2:')).toBeNull();
    expect(altered(second, '2 states left', '0 states left')).toBeNull();
  }
});

test.each(['default', 'wasm'])('binds shorthand model and config arguments with %s', async backend => {
  const driver = realpathSync(new URL('../../src/models/engine/wasm-cli.mjs', import.meta.url));
  vi.stubEnv('TLA_CHECKER', backend === 'wasm' ? '"' + driver + '"' : undefined);
  const config = join(tree(), 'profile.alt');
  const stage = (safe, other, names) => {
    module('M.tla', `VARIABLE x
Init == x = TRUE
Next == x' = ~x
Safe == ${safe}
Other == ${other}`);
    writeFileSync(config + '.cfg', 'INIT Init NEXT Next INVARIANTS ' + names);
  };
  stage('TRUE', 'TRUE', 'Safe Other');
  const pristine = checkModule('M', 'profile.alt', tree());
  writeFileSync(join(tree(), 'M'), 'unrelated file');
  stage('x', 'TRUE', 'Safe');
  const target = await checkModuleAsync('M', 'profile.alt', tree());
  writeFileSync(config, 'INIT Init NEXT Next INVARIANT Other');
  const complement = checkModule('M', 'profile.alt', tree());
  const grade = run => mutantVerdict([pristine, target, run], 'Safe', 'INVARIANT');
  expect([pristine.status, target.status, complement.status], pristine.output).toEqual([0, 12, 0]);
  expect(grade(complement).pass).toBe(true);
  stage('TRUE', 'TRUE', 'Safe');
  expect(grade(await checkModuleAsync('M', 'profile.alt', tree())).expected).toContain('same mutant');
});

test.each(['default', 'wasm'])('checks library entries using the original search order with %s', backend => {
  const driver = realpathSync(new URL('../../src/models/engine/wasm-cli.mjs', import.meta.url));
  vi.stubEnv('TLA_CHECKER', backend === 'wasm' ? '"' + driver + '"' : undefined);
  module('lib/M.tla', "EXTENDS Dep\nVARIABLE x\nInit == x = TRUE\nNext == x' = ~x\nSafe == Prop(x)\nOther == TRUE");
  module('lib/Dep.tla', 'Prop(x) == TRUE');
  const run = (body, names) => {
    module('Dep.tla', 'Prop(x) == ' + body);
    writeFileSync(join(tree(), 'M.cfg'), 'INIT Init NEXT Next INVARIANTS ' + names);
    return checkModule('M', 'M', tree(), 1, ['lib']);
  };
  const pristine = run('TRUE', 'Safe Other');
  const target = run('x', 'Safe');
  const grade = rest => mutantVerdict([pristine, target, rest], 'Safe', 'INVARIANT');
  expect(target.status, target.output).toBe(12);
  expect(grade(run('x', 'Other')).pass).toBe(true);
  expect(grade(run('TRUE', 'Other')).expected).toContain('same mutant');

  // A caller can also supply these paths in the command prefix.
  const {executable} = checkerCommand('M.tla', 'M.cfg', 1, [], '');
  const command = backend === 'wasm' || executable === process.execPath ? driver : executable;
  vi.stubEnv('TLA_CHECKER', '"' + command + '" -DTLA-Library=empty -DTLA-Library=lib');
  mkdirSync(join(tree(), 'empty'));
  cpSync(join(tree(), 'lib/M.tla'), join(tree(), 'empty/M.tla'));
  const fromPrefix = (body, names) => {
    module('lib/Dep.tla', 'Prop(x) == ' + body);
    writeFileSync(join(tree(), 'M.cfg'), 'INIT Init NEXT Next INVARIANTS ' + names);
    return checkModule('empty/M', 'M', tree());
  };
  const prefixRuns = [fromPrefix('TRUE', 'Safe Other'), fromPrefix('x', 'Safe'), fromPrefix('TRUE', 'Other')];
  expect(mutantVerdict(prefixRuns, 'Safe', 'INVARIANT').expected).toContain('same mutant');
});

test('unreadable inputs cannot quietly turn a local check into an external diagnostic', async () => {
  vi.stubEnv('TLA_CHECKER', undefined);
  const file = module('M.tla', "VARIABLE x\nInit == x = TRUE\nNext == x' = ~x\nSafe == x\nOther == TRUE");
  const cfg = join(root, 'M.cfg');
  writeFileSync(cfg, 'INIT Init NEXT Next INVARIANT Other');
  const clean = checkModule(file, cfg, root);
  writeFileSync(cfg, 'INIT Init NEXT Next INVARIANT Safe');
  const violation = checkModule(file, cfg, root);
  expect(modelVerdict(clean).pass).toBe(true);
  expect(mutantVerdict(violation, 'Safe', 'INVARIANT').pass).toBe(true);
  override('writeSync(1, ' + JSON.stringify(clean.output) + ')');
  const missing = checkModule('missing.tla', cfg, root);
  expect(missing).toEqual(clean);
  expect(modelVerdict(missing).pass).toBe(false);
  override('writeSync(1, ' + JSON.stringify(violation.output) + '); process.exit(12)');
  const missingConfig = await checkModuleAsync(file, 'missing.cfg', root);
  expect(missingConfig).toEqual(violation);
  expect(mutantVerdict(missingConfig, 'Safe', 'INVARIANT').pass).toBe(false);
});

test('a result cannot retain attribution to files changed during a check', async () => {
  vi.stubEnv('TLA_CHECKER', undefined);
  const file = module('M.tla', "VARIABLE x\nInit == x = TRUE\nNext == x' = ~x\nSafe == x\nOther == TRUE");
  const cfg = join(root, 'M.cfg');
  writeFileSync(cfg, 'INIT Init NEXT Next INVARIANT Safe');
  const run = checkModuleAsync(file, cfg, root);
  writeFileSync(cfg, 'INIT Init NEXT Next INVARIANT Other');
  await expect(run).rejects.toThrow(/Checker inputs changed/);

  override("import { writeFileSync } from 'node:fs'; writeFileSync(process.argv.at(-1), 'changed')");
  expect(() => checkModule(file, cfg, root)).toThrow(/Checker inputs changed/);
});

test('restoring a config after a checker substitution cannot restore attribution', async () => {
  const file = module('M.tla', "VARIABLE x\nInit == x = TRUE\nNext == x' = ~x\nSafe == x\nOther == TRUE");
  const cfg = join(root, 'M.cfg');
  const source = 'INIT Init NEXT Next INVARIANT Safe';
  writeFileSync(cfg, source);
  const {executable, args} = checkerCommand(file, cfg, 1, [], '');
  override(`
    import { readFileSync, writeFileSync } from 'node:fs';
    import { spawnSync } from 'node:child_process';
    const source = readFileSync('M.cfg', 'utf8');
    writeFileSync('M.cfg', source.replace('Safe', 'Other'));
    const result = spawnSync(${JSON.stringify(executable)}, ${JSON.stringify(args)}, {stdio: 'inherit'});
    writeFileSync('M.cfg', source);
    process.exit(result.status);
  `);
  await expect(checkModuleAsync(file, cfg, root)).rejects.toThrow(/Checker inputs changed[\s\S]*No error has been found/);
  expect(read(cfg)).toBe(source);
});

function override(source) {
  const file = join(root, 'checker probe.mjs');
  writeFileSync(file, "import { writeSync } from 'node:fs';\n" + source);
  vi.stubEnv('TLA_CHECKER', '"' + file + '" "two words"');
}

test('forwards quoted arguments and keeps both streams on a normal nonzero exit', async () => {
  override("writeSync(2, 'diagnostic\\n'); writeSync(1, JSON.stringify(process.argv.slice(2))); process.exit(12)");
  const args = ['M.tla', 'M.cfg', root, 3, [root]];
  const argv = JSON.stringify(['two words', '-DTLA-Library=' + root, '-workers', '3', '-config', 'M.cfg', 'M.tla']);
  expect(checkModule(...args)).toEqual({ status: 12, output: argv + 'diagnostic\n' });
  const result = await checkModuleAsync(...args);
  expect(result.status).toBe(12);
  expect(result.output).toContain(argv);
  expect(result.output).toContain('diagnostic\n');
});

test('rejects a missing checker before grading', async () => {
  vi.stubEnv('TLA_CHECKER', '"' + join(root, 'missing') + '"');
  expect(() => checkModule('M.tla', 'M.cfg', root)).toThrow(/ENOENT/);
  await expect(checkModuleAsync('M.tla', 'M.cfg', root)).rejects.toMatchObject({ code: 'ENOENT' });
});

test('a checker signal cannot turn a partial violation into a witness', async () => {
  override("writeSync(1, 'Error: Invariant NeverAccepted is violated.'); process.kill(process.pid, 'SIGTERM')");
  const diagnostic = /SIGTERM[\s\S]*Invariant NeverAccepted is violated/;
  expect(() => checkModule('M.tla', 'M.cfg', root)).toThrow(diagnostic);
  await expect(checkModuleAsync('M.tla', 'M.cfg', root)).rejects.toThrow(diagnostic);
});

test('direct and temporary packs identify the clean source commit without changing the checkout', async () => {
  const checkout = join(root, 'checkout');
  mkdirSync(checkout);
  for (const file of ['.gitignore', '.gitattributes', '.pnpmfile.cjs', 'package.json', 'react-tla.sha', 'scripts/package']) {
    cpSync(new URL('../../' + file, import.meta.url), join(checkout, file), { recursive: true });
  }
  const env = { ...process.env, TMPDIR: root };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  const run = (bin, args) => execFileSync(bin, args, { cwd: checkout, encoding: 'utf8', env }).trim();
  const git = (...args) => run('git', args);
  const manifest = JSON.parse(read(join(checkout, 'package.json')));
  const stamp = join(checkout, 'react-tla.sha');
  const original = read(stamp);
  const pack = overrides => spawnSync('pnpm', ['pack', '--dry-run'], {
    cwd: checkout, encoding: 'utf8', env: { ...env, ...overrides },
  });
  const unstamped = pack();
  expect(unstamped.status).not.toBe(0);
  expect(unstamped.stdout + unstamped.stderr).toContain('40-character revision');

  git('init', '-q');
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture');
  const other = join(root, 'other');
  git('clone', '-q', checkout, other);
  const overrides = {
    GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other,
    GIT_INDEX_FILE: join(other, '.git/index'), GIT_COMMON_DIR: join(other, '.git'),
  };
  writeFileSync(join(checkout, 'README.md'), 'local revision');
  git('add', 'README.md');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'local');
  const head = headRevision(checkout);
  execFileSync('pnpm', ['pack'], { cwd: checkout, env: { ...env, ...overrides } });
  const stageManifest = join(checkout, manifest.publishConfig.directory, 'package.json');
  expect(existsSync(stageManifest)).toBe(false);
  const disabled = { PNPM_CONFIG_IGNORE_SCRIPTS: 'true' };
  expect(pack(disabled).status).not.toBe(0);
  // An old or interrupted pack might have left a valid manifest behind.
  cpSync(join(checkout, 'package.json'), stageManifest);
  const stale = pack(disabled);
  expect(stale.status).not.toBe(0);
  expect(stale.stdout + stale.stderr).toContain('fresh stage');
  expect(pack().status).toBe(0);
  expect(existsSync(stageManifest)).toBe(false);
  const direct = join(checkout, manifest.publishConfig.directory, '0no-co-react-tla-' + manifest.version + '.tgz');
  const staged = run(process.execPath, ['scripts/package/staged-pack.mjs']);
  const concurrent = [join(root, 'one.tgz'), join(root, 'two.tgz')];
  await Promise.all(concurrent.map(file => promisify(execFile)('pnpm', ['pack', '--out', file], { cwd: checkout, env })));
  for (const file of [direct, staged, ...concurrent]) {
    expect(run('tar', ['-xOf', file, 'package/react-tla.sha'])).toBe(head);
    expect(run('tar', ['-xOf', file, 'package/README.md'])).toBe('local revision');
    const pkg = JSON.parse(run('tar', ['-xOf', file, 'package/package.json']));
    for (const field of ['name', 'version', 'description', 'keywords', 'repository', 'license']) {
      expect(pkg).toHaveProperty(field, manifest[field]);
    }
    expect(pkg.publishConfig).toEqual({ access: 'public' });
    expect(pkg).not.toHaveProperty('scripts');
  }
  expect(read(stamp)).toBe(original);
  expect(git('status', '--porcelain')).toBe('');

  const manifestPath = join(checkout, 'package.json');
  const version = '0.0.0-canary-' + head.slice(0, 8);
  const temporary = JSON.stringify({ ...manifest, version }, null, 2) + '\n';
  writeFileSync(manifestPath, temporary);
  run('pnpm', ['pack']);
  const canary = join(checkout, manifest.publishConfig.directory, '0no-co-react-tla-' + version + '.tgz');
  git('add', 'package.json');
  for (const file of [canary, run(process.execPath, ['scripts/package/staged-pack.mjs'])]) {
    expect(JSON.parse(run('tar', ['-xOf', file, 'package/package.json'])).version).toBe(version);
    expect(run('tar', ['-xOf', file, 'package/react-tla.sha'])).toBe(head);
  }
  expect(read(manifestPath)).toBe(temporary);
  git('restore', '--staged', 'package.json');
  writeFileSync(manifestPath, JSON.stringify({ ...manifest, version, description: 'uncommitted' }));
  const changed = pack();
  expect(changed.status).not.toBe(0);
  expect(changed.stdout + changed.stderr).toContain('Only the root package.json version');
  writeFileSync(manifestPath, temporary);
  writeFileSync(join(checkout, 'README.md'), 'uncommitted change');
  const dirty = pack(overrides);
  expect(dirty.status).not.toBe(0);
  expect(dirty.stdout + dirty.stderr).toContain('clean checkout');
  expect(read(stamp)).toBe(original);
}, 30_000);

test.each(['6.0.3', '^6.0.3', null])('packed tarball in a clean consumer with TypeScript %s', async typescript => {
  const repoRoot = realpathSync(new URL('../../', import.meta.url));
  vi.stubEnv('NODE_PATH', undefined);
  const staged = join(root, 'staged');
  mkdirSync(staged);
  for (const entry of [
    '.pnpmfile.cjs', 'package.json', 'LICENSE', 'README.md', 'AGENTS.md', 'react-tla.sha', 'react.sha', 'react-native.sha',
    'src', 'examples', 'skills', 'public', 'llp', 'conformance', 'harness', 'kit', 'scripts', 'test', 'tree',
  ]) {
    cpSync(join(repoRoot, entry), join(staged, entry), {
      recursive: true,
      verbatimSymlinks: true,
      filter: src => !/(?:^|\/)(?:node_modules|generated)(?:\/|$)/.test(src),
    });
  }
  // Seed workspace-style node_modules and generated dirs inside harness/ and kit/ so pnpm pack must exclude them.
  mkdirSync(join(staged, 'harness/node_modules/.bin'), { recursive: true });
  writeFileSync(join(staged, 'harness/node_modules/.bin/dummy'), '#!/bin/sh\n');
  mkdirSync(join(staged, 'harness/trace/generated'), { recursive: true });
  writeFileSync(join(staged, 'harness/trace/generated/TraceTypes.tla'), '---- MODULE TraceTypes ----\n====\n');
  mkdirSync(join(staged, 'kit/node_modules/.bin'), { recursive: true });
  writeFileSync(join(staged, 'kit/node_modules/.bin/dummy'), '#!/bin/sh\n');
  const head = headRevision(repoRoot);
  expect(read(join(repoRoot, 'react-tla.sha')).trim()).toBe('$Format:%H$');
  expect(() => writeRevisionStamp(repoRoot, head)).toThrow('staged copy');
  writeRevisionStamp(staged, head);
  const stagedManifest = JSON.parse(read(join(staged, 'package.json')));

  const tarball = join(root, '0no-co-react-tla.tgz');
  const packed = spawnSync('pnpm', ['pack', '--out', tarball], {
    cwd: staged, encoding: 'utf8', timeout: 30_000, stdio: ['ignore', 'pipe', 'pipe'],
  });
  expect(packed.status, packed.stderr).toBe(0);
  expect(existsSync(tarball)).toBe(true);

  const tarList = spawnSync('tar', ['-tzf', tarball], { encoding: 'utf8', timeout: 15_000 });
  expect(tarList.status, tarList.stderr).toBe(0);
  const tarEntries = tarList.stdout.trim().split('\n');
  const contents = new Set(tarEntries);
  verifyModelCensus(repoRoot, contents);
  expect(packedSurface(staged, contents)).toEqual([]);
  const docs = tarEntries.filter(name => name.endsWith('.md')).map(name => name.slice('package/'.length));
  expect(checkLinks(staged, docs, contents)).toEqual([]);
  // Include bare resolver keys. The profiling patch has its own independent sequence number.
  const privateReference = /llp\/private\/|\b(?:0001(?!-enable-scheduling-profiler\.patch)|000[2-4]|0478)\b/i;
  expect(tarEntries.filter(file => privateReference.test(read(join(staged, file.slice('package/'.length)))))).toEqual([]);
  expect(tarEntries.filter(file => /^package\/(?:scripts|test|llp\/private|conformance\/(?:fabric|observations|flight\/(?:cases|shell)))\//.test(file)
    || /^package\/(?:kit\/controls\/(?:leaf-)?self-test\.mjs|harness\/fabric\/fabric-surface-itest\.js)$/.test(file)
    || file === 'package/conformance/flight/run.mjs' || /\.(?:sh|test\.mjs)$/.test(file))).toEqual([]);
  expect(tarEntries.filter(file => file.startsWith('package/llp/') && /\/(?:decisions\.md|passages\.tsv)$/.test(file))).toEqual([]);
  expect(contents.has('package/conformance/allowed.json')).toBe(false);
  const sourceAllowList = read(join(repoRoot, 'conformance/allowed.json'));
  expect(read(join(repoRoot, 'conformance/allowed.public.json')))
    .toBe(sourceAllowList);
  for (const directory of ['llp', 'tree', 'public', 'conformance']) {
    for (const path of filesUnder(join(repoRoot, directory))) {
      const file = relative(repoRoot, path).replaceAll('\\', '/');
      if (file.startsWith('llp/private/') || file === 'llp/composition/tlc/run.sh') continue;
      if (directory === 'conformance' && !/^conformance\/([^/]+-bound-evidence\.ndjson|[^/]+-index\.md|allowed\.public\.json|bound-table\.tsv|queue-five(?:-final|-publications)?\.tsv|flight\/flight-collection-row-boundary\/.*)$/.test(file)) continue;
      if (directory === 'llp' || /\.(tla|cfg|ts|mutants\.mjs|ndjson|tsv|md|json)$/.test(file)) {
        expect(contents.has('package/' + file), file).toBe(true);
      }
    }
  }
  expect(tarEntries).toContain('package/conformance/queue-five.tsv');
  expect(tarEntries).toContain('package/conformance/queue-five-final.tsv');
  expect(tarEntries).toContain('package/conformance/queue-five-publications.tsv');
  expect(tarEntries).toContain('package/llp/dependency-audit.tsv');
  expect(tarEntries.some(f => f.startsWith('package/docs/'))).toBe(false);
  expect(tarEntries.some(f => f.startsWith('package/conformance/reports/'))).toBe(false);
  expect(tarEntries.some(f => f.includes('react-bug-'))).toBe(false);
  expect(tarEntries.some(f => /(?:^|\/)node_modules(?:\/|$)/.test(f))).toBe(false);
  expect(tarEntries.some(f => /(?:^|\/)generated(?:\/|$)/.test(f))).toBe(false);
  expect(tarEntries).toContain('package/skills/react-tla/SKILL.md');
  expect(tarEntries).toContain('package/README.md');
  expect(stagedManifest.license).toBe('MIT');
  expect(tarEntries).toContain('package/LICENSE');
  expect(tarEntries).toContain('package/react-tla.sha');
  expect(tarEntries).toContain('package/src/api.d.ts');
  const packedStamp = spawnSync('tar', ['-xOf', tarball, 'package/react-tla.sha'], {
    encoding: 'utf8', timeout: 15_000,
  });
  expect(packedStamp.status, packedStamp.stderr).toBe(0);
  expect(packedStamp.stdout.trim()).toBe(head);

  const consumer = join(root, 'consumer');
  mkdirSync(consumer);
  if (!typescript) {
    // Prevent pnpm from filling the missing peer via tla-ts's transitive alias.
    writeFileSync(join(consumer, 'pnpm-workspace.yaml'),
      'autoInstallPeers: false\nstrictPeerDependencies: false\ndedupePeerDependents: false\nhoist: false\n');
  }
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({
    name: 'pack-consumer',
    private: true,
    type: 'module',
    dependencies: { '@0no-co/react-tla': `file:${tarball}`, react: '19.3.1', 'react-dom': '19.3.1', typescript: typescript ?? undefined },
  }, null, 2) + '\n');

  const installed = spawnSync('pnpm', ['install', '--store-dir', join(repoRoot, '.react/pnpm-store')], {
    cwd: consumer, encoding: 'utf8', timeout: 60_000, stdio: ['ignore', 'pipe', 'pipe'],
  });
  expect(installed.status, installed.stderr).toBe(0);
  expect(installed.stdout).toMatch(/@0no-co\/react-tla[\s\S]*skills|Agent skills awaiting approval:.*react-tla/);

  const execBin = (args, timeout = 30_000) => spawnSync(join(consumer, 'node_modules/.bin/react-tla'), args, {
    cwd: consumer, encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'],
  });

  const help = execBin(['--help']);
  expect(help.status, help.stderr).toBe(0);
  expect(help.stdout).toContain('react-tla models');
  for (const command of ['find', 'models', 'explain', 'check', 'conformance', 'compare-flight']) {
    const result = execBin([command, '--help']);
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toContain('react-tla ' + command);
    if (command === 'find' || command === 'models') {
      expect(result.stdout).toContain('JSON schema 1. Exit 0 for a match, 1 for no match, 2 for invalid input.');
    }
    expect(result.stdout).not.toMatch(/\bpnpm (?!add )/);
  }
  const installedRoot = realpathSync(join(consumer, 'node_modules/@0no-co/react-tla'));
  const installedManifest = JSON.parse(read(join(installedRoot, 'package.json')));
  expect(installedManifest.version).toBe(stagedManifest.version);
  expect(installedManifest).not.toHaveProperty('private');
  expect(installedManifest.name).toBe('@0no-co/react-tla');
  expect(installedManifest.publishConfig).toEqual({ access: 'public' });
  expect(installedManifest.scripts?.prepack).toBeUndefined();
  if (typescript === '6.0.3') {
    const { proofLookup } = await import(join(installedRoot, 'src/reference/lookup/explain.mjs'));
    const { navigationFor } = await import(join(installedRoot, 'src/reference/lookup/navigation.mjs'));
    const { canonicalModelKey, modelCatalogue } = await import(join(installedRoot, 'src/models/assets.mjs'));
    const { discover } = await import(join(installedRoot, 'src/reference/lookup/browse.mjs'));
    const models = execBin(['models', 'refs', '--json']);
    expect(models.status, models.stderr).toBe(0);
    expect(JSON.parse(models.stdout).matches).toEqual(modelCatalogue()
      .filter(row => /refs/i.test(row.name))
      .map(({ name, path, aliases }) => ({ name, path, aliases })));
    const found = execBin(['find', 'useState', '--json']);
    expect(found.status, found.stderr).toBe(0);
    const { argv } = JSON.parse(found.stdout).matches.find(row => row.id === 'api:react.useState');
    expect(argv).toEqual(['react-tla', 'explain', 'api:react.useState', '--walk']);
    const walk = execBin([...argv.slice(1), '--json']);
    expect(walk.status, walk.stderr).toBe(0);
    expect(JSON.parse(walk.stdout).canonicalId).toBe('api:react.useState');
    const installedLookup = await proofLookup();
    const index = navigationFor(installedLookup);
    for (const id of ['0001', '0002', '0003', '0004', '0478']) {
      for (const key of [id, 'llp:' + id, 'rule:' + id, id + '#b1', 'rule:' + id + '#b1']) {
        expect(canonicalModelKey(key), key).toBe(key);
        expect(installedLookup(key), key).toBeUndefined();
        expect(index.exact(key), key).toEqual([]);
      }
    }
    for (const {id, script} of JSON.parse(read(join(installedRoot, 'src/flight/cases.json'))).cases) {
      if (id === 'pin-refresh') continue;
      const result = installedLookup(id).join('\n');
      expect(result, id).toContain('Source checkout only · ' + script);
      expect(result, id).toContain('Source checkout only · pnpm flight --describe ' + id);
    }
    expect(JSON.stringify(modelCatalogue())).not.toContain('docs/support/flight-collection-row-boundary/');
    expect(checkCoverage(index, installedLookup, modelCatalogue(), docs,
      path => read(join(installedRoot, path)), discover).errors).toEqual([]);
  }
  if (typescript) {
    const renderer = execBin(['conformance', '--source', 'release', '--leaf', 'test-renderer', '--mode', 'production', '--host', 'mutation']);
    expect(renderer.status).toBe(1);
    expect(renderer.stderr).toContain('react-test-renderer');
    expect(renderer.stderr).not.toContain('--adapter');
    expect(renderer.stderr).not.toContain('pnpm');
    const suggestions = [...renderer.stderr.matchAll(/react-tla explain ([\w#-]+)/g)];
    expect(suggestions.map(match => match[1])).toEqual(['react-test-renderer', '0072#b1']);
    for (const [, key] of suggestions) {
      const result = execBin(['explain', key]);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toMatch(/TestHostContract|TestInstance/);
    }
  }
  expect(read(join(installedRoot, 'LICENSE'))).toBe(read(join(repoRoot, 'LICENSE')));
  if (!typescript) {
    const message = 'Model generation requires TypeScript ^6.0.3. Run pnpm add "typescript@^6.0.3" in your project.';
    const missing = execBin(['check', '--only', 'SelectorStore.alt']);
    expect(missing, missing.stderr).toMatchObject({status: 1, stdout: '', stderr: message + '\n'});
    const lookup = execBin(['explain', 'R-092']);
    expect(lookup.status, lookup.stderr).toBe(0);
    expect(lookup.stdout).toContain('Status  UPSTREAM-BUG');
    const replay = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: consumer, encoding: 'utf8', timeout: 30_000, input: `
        import assert from 'node:assert/strict';
        import { createRequire } from 'node:module';
        import { pathToFileURL } from 'node:url';
        import { listRulings } from '@0no-co/react-tla';
        const consumer = createRequire(import.meta.url);
        const installed = createRequire(consumer.resolve('@0no-co/react-tla/package.json'));
        for (const load of [consumer, installed]) {
          assert.throws(() => load.resolve('typescript'), {code: 'MODULE_NOT_FOUND'});
        }
        assert.equal(listRulings().length, 314);
        const local = path => import(pathToFileURL(installed.resolve(path)));
        const { compile } = await local('./src/models/run/generate.mjs');
        assert.throws(() => compile('let n = 0;', 'test.ts'), {message: ${JSON.stringify(message)}});
        await local('./examples/check-store-consumer.mjs');
      `,
    });
    expect(replay.status, replay.stderr).toBe(0);
    expect(JSON.parse(replay.stdout).claim.evidence).toBe('model + real trace replay');
    return;
  }
  const surface = spawnSync(process.execPath, ['--input-type=module'], {
    cwd: consumer, encoding: 'utf8', input: `
      import assert from 'node:assert/strict';
      import { existsSync } from 'node:fs';
      import { createRequire } from 'node:module';
      import { listRulings } from '@0no-co/react-tla';
      import { listRulings as focused } from '@0no-co/react-tla/explain';
      import { loadReact } from '@0no-co/react-tla/loader';
      import { loadReact as rootLoad } from '@0no-co/react-tla';
      import React from 'react';
      assert.equal(loadReact, rootLoad);
      const mode = process.env.NODE_ENV === 'production' ? 'production' : 'development';
      const loaded = loadReact('release', mode, react => ({ react }), {
        bind(factory, config) {
          assert.equal(typeof factory, 'function');
          return config.react;
        }
      });
      assert.equal(loaded.react, React);
      assert.equal(loaded.reconciler, React);
      assert.equal(typeof loaded.scheduler.unstable_flushAllWithoutAsserting, 'function');
      assert.throws(() => loadReact('main', mode, () => ({})), /release/);
      assert.throws(() => loadReact('release', mode, () => ({}), {instrumentMain: true}), /bind/);
      assert.equal(listRulings, focused);
      assert.deepEqual(focused({ category: 'CONTRACT-VIOLATION', status: 'UPSTREAM-BUG' }), []);
      assert.equal(focused({ category: 'REACT-BUG', status: 'UPSTREAM-BUG' }).length, 17);
      const consumer = createRequire(import.meta.url);
      const installed = createRequire(consumer.resolve('@0no-co/react-tla/package.json'));
      const manifest = installed('./package.json');
      const { evaluateGate } = await import('@0no-co/react-tla/gate');
      assert.equal(existsSync('node_modules/@0no-co/react-tla/harness/node_modules'), false);
      const skip = {
        id: 'root-schedule/gesture-schedules-task/release/production/mutation',
        status: 'SKIP', source: 'release', mode: 'production', hostMode: 'mutation',
        capability: 'react.unstable_startGestureTransition', reason: 'Release 19.3.1 has no gesture entry',
      };
      assert.deepEqual(await evaluateGate([skip]), { unexpected: [], unused: [] });
      const { pinnedFlightFindings } = await import(installed.resolve('./kit/reporting/flight-wire-findings.mjs'));
      const variant = { source: 'main', mode: 'production', hostMode: 'mutation' };
      const build = { ...variant, observation: 'grey-box', sha: ${JSON.stringify(read(join(repoRoot, 'react.sha')).trim())} };
      const checks = pinnedFlightFindings(variant, build.sha).filter(row => !row.ruling.startsWith('R-'));
      assert.deepEqual(checks.map(row => row.ruling), ['0130#b8', '0138#b6']);
      const assess = rows => evaluateGate(rows, { reports: [{ build, checks: rows }], variants: [variant] });
      assert.deepEqual(await assess(checks), { unexpected: [], unused: [] });
      const swapped = checks.map((row, i) => ({ ...row, ruling: checks[1 - i].ruling }));
      assert.deepEqual((await assess(swapped)).unexpected, checks.map(row => row.id));
      const compiler = consumer('typescript');
      const tla = createRequire(installed.resolve('tla-ts/package.json'));
      assert.equal(compiler.versionMajorMinor.split('.')[0], '6');
      if (${JSON.stringify(typescript)} === '6.0.3') assert.equal(compiler.version, '6.0.3');
      assert.ok(installed('typescript') === compiler);
      assert.ok(tla('@typescript/typescript6') === compiler);
      assert.deepEqual(manifest.peerDependencies, { react: '19.3.1', 'react-dom': '19.3.1', typescript: '^6.0.3' });
      assert.equal(manifest.dependencies.typescript, undefined);
      const harness = installed('./harness/package.json');
      for (const name of Object.keys(harness.devDependencies)) {
        if (!(name in manifest.dependencies || name in manifest.peerDependencies)) {
          assert.throws(() => installed.resolve(name), { code: 'MODULE_NOT_FOUND' }, name);
        }
      }
      for (const name of ['react', 'react-dom']) {
        assert.equal(consumer(name).version, '19.3.1');
        assert.equal(installed(name), consumer(name));
        assert.equal(manifest.dependencies[name], undefined);
      }
      for (const name of ['vitest']) {
        assert.throws(() => consumer.resolve(name), { code: 'MODULE_NOT_FOUND' }, name);
      }
      for (const [key, target] of Object.entries(manifest.exports)) {
        const specifier = key.replace(/^\\./, manifest.name).replace('*', 'l5/library-contracts/SelectorStore.alt.cfg');
        assert.ok(existsSync(consumer.resolve(specifier)), specifier);
        if (target.types) {
          assert.ok(existsSync(installed.resolve(target.types)), target.types);
          await import(specifier);
        }
      }
    `,
  });
  expect(surface.status, surface.stderr).toBe(0);
  for (const [label, file] of [['Skill', 'skills/react-tla/SKILL.md'], ['README', 'README.md']]) {
    const path = help.stdout.match(new RegExp('^  ' + label + ' +(.+)$', 'm'))?.[1];
    expect(path).toBe(join(installedRoot, file));
    expect(read(path)).toBe(read(join(repoRoot, file)));
  }
  const records = execBin(['explain', 'rulings']);
  expect(records.status, records.stderr).toBe(0);
  const ledger = JSON.parse(records.stdout);
  expect(ledger).toHaveLength(314);
  expect(ledger.some(row => row.id === 'R-371')).toBe(false);
  expect(execBin(['explain', 'R-371'])).toMatchObject({
    status: 1, stdout: '', stderr: 'Ruling R-371 is retired.\n',
  });
  const finalCases = execBin(['explain', 'R-423']);
  expect(finalCases.status, finalCases.stderr).toBe(0);
  expect(finalCases.stdout).toContain('Cited  conformance/queue-five-final.tsv');
  expect(read(join(installedRoot, 'conformance/queue-five-final.tsv'))).toBe(read(join(repoRoot, 'conformance/queue-five-final.tsv')));
  const evidence = execBin(['explain', 'R-407']);
  expect(evidence.status, evidence.stderr).toBe(0);
  expect(evidence.stdout).toContain('Cited  conformance/queue-five.tsv');
  expect(read(join(installedRoot, 'conformance/queue-five.tsv'))).toBe(read(join(repoRoot, 'conformance/queue-five.tsv')));
  const profile = 'l5/library-contracts/SelectorStore.alt.cfg';
  expect(help.stdout).toContain('react-tla check --only ' + profile);
  const model = execBin(['check', '--only', profile]);
  expect(model.status, model.stderr).toBe(0);
  expect(model.stdout).toContain('PASS SelectorStore.alt');
  expect(model.stdout).toContain('Selected checks passed.');
  const checkHelp = execBin(['check', '--help']);
  expect(checkHelp.stdout).toContain('react-tla check [model options]');
  expect(checkHelp.stdout).not.toContain('pnpm check');

  for (const [key, expected] of [
    ['useState', 'Summary  useState'],
    ['G43', 'Source checkout only · node node_modules/vitest/vitest.mjs run'],
    ['G61', 'Source checkout only · node scripts/check/run.mjs devtools-backend'],
    ['action-result', 'Source checkout only · node conformance/flight/run.mjs --describe action-result'],
    ['0102#b1', 'Run scripts/model/controls/check-ordered-sequence.sh with sh'],
    ['0105#b3', 'Run scripts/model/controls/check-schedule-reduction.sh with sh'],
    ['coverage', 'Browse  react-tla explain coverage/packages'],
    ['useReducer', 'export: @0no-co/react-tla/environments/update-queue.tla'],
    ['@0no-co/react-tla/contracts/context.tla', 'Public contract  ContextContract'],
    ['@0no-co/react-tla/environments/store-attempt.tla', 'Standard environment  StoreAttemptEnvironment'],
    ['ExternalStoreContract#PublicRead', 'public/contracts/ExternalStoreContract.tla#PublicRead'],
    ['UpdateQueueContract#Publish', 'Operator  UpdateQueueContract#Publish'],
    ['FlightCollectionRowBoundary#Publication', 'conformance/flight/flight-collection-row-boundary/FlightCollectionRowBoundary.tla#Publication'],
    ['ScheduleReductionContract#LocalDiamond', 'Source checkout only · scripts/model/controls/check-schedule-reduction.sh'],
    ['R-001', 'Ruling  R-001'],
    ['R-167', 'Category  MODEL-CORRECTION'],
    ['R-414', 'Category  CALLER-CONTRACT-BREACH'],
    ['pin-refresh', 'React pin comparison'],
    ['flight/pin-refresh', 'Flight  pin-refresh'],
    ['key', 'ChildLifetimeSuspense.cfg'],
    ['update-queue/eager-after-yield/release/production/mutation', 'LLP 0010#b4'],
  ]) {
    const res = execBin(['explain', key]);
    expect(res.status, `explain ${key}: ${res.stderr}`).toBe(0);
    expect(res.stdout).toContain(expected);
    expect(res.stdout).not.toMatch(/\bpnpm (?!add )/);
    expect(res.stdout).not.toMatch(/Launcher  .*\.sh\b/);
  }

  const fixture = execBin(['explain', 'rebase']);
  expect(fixture).toMatchObject({ status: 1, stdout: '', stderr: expect.stringContaining("explain '0010#b4'") });

  for (const leaf of ['strict-mode', 'update-queue', 'render-commit']) {
    const conf = execBin([
      'conformance', '--source', 'release', '--mode', 'production', '--host', 'mutation', '--leaf', leaf,
    ]);
    expect(conf.status, `conformance ${leaf}: ${conf.stderr}`).toBe(0);
    const parsed = JSON.parse(conf.stdout);
    expect(parsed.summary.unexpectedFails).toBe(0);
    expect(parsed.summary.passed).toBeGreaterThan(0);
    if (leaf === 'render-commit') expect(parsed.summary.passed).toBe(8);
  }

  const llpRefs = execBin(['check', 'llp-refs']);
  expect(llpRefs.status, llpRefs.stderr).toBe(0);
  expect(llpRefs.stdout).toMatch(/Checked \d+ LLP references/);

  if (typescript === '6.0.3') {
    const replay = spawnSync(process.execPath, ['node_modules/@0no-co/react-tla/kit/replay/core-api.mjs',
      'use-id', 'release', 'production', 'mutation'], {
      cwd: consumer, encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production' },
    });
    expect(replay.status, replay.stderr).toBe(0);
    expect(Object.keys(JSON.parse(replay.stdout)).length).toBeGreaterThan(0);
  }
  const pairing = execBin(['check', 'pairing']);
  expect(pairing.status, pairing.stderr).toBe(0);
  expect(pairing.stdout).toMatch(/Checked pairing/);

  // Clean errors without built React (no stack trace).
  for (const args of [
    ['conformance', '--source', 'release', '--strict'],
    ['conformance', '--source', 'main'],
    ['check', 'conformance', '--source', 'main'],
    ['check', 'self-test'],
    ['check', 'leaf-mutants'],
  ]) {
    const res = execBin(args, 15_000);
    expect(res.status).toBe(1);
    expect(res.stdout).toBe('');
    expect(res.stderr).toBe('Source checkout only · Build React for the current pin.\n');
  }

  // Exercise both copyable checker examples as an installed consumer.
  const skillText = read(join(installedRoot, 'skills/react-tla/SKILL.md'));
  const snippets = [...skillText.matchAll(/<<'JS'\n([\s\S]*?)\nJS\n/g)].map(match => match[1]);
  function runSnippet(api) {
    const input = snippets.find(source => source.includes(api));
    expect(input, api).toBeTruthy();
    const result = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: consumer, input, encoding: 'utf8', timeout: 30_000,
    });
    expect(result.status, result.stderr + result.stdout).toBe(0);
    return JSON.parse(result.stdout);
  }
  const claim = runSnippet('consumerVerdict');
  expect(claim).toMatchObject({
    verdict: 'checked at bounds',
    assumptions: ['SuspenseContract'],
    premises: [],
    projection: 'every frame',
    evidence: 'model only',
    traceOrigin: 'none',
    profiles: 1,
  });
  expect(claim.caveats).toEqual(expect.arrayContaining(['model only', 'single profile']));
  expect(claim.reactTlaRevision).toBe(head);
  expect(claim.caveats).not.toContain('react-tla revision unknown');
  expect(runSnippet('checkIntegration')).toMatchObject({
    pass: true, execution: expect.stringMatching(/^(seam|combined|direct)$/), deadlock: 'none', missing: [],
  });

  // Verify every typed export compiles under strict NodeNext TypeScript without @types/node.
  const tscBin = join(consumer, 'node_modules/.bin/tsc');
  const typedEntries = Object.entries(stagedManifest.exports)
    .filter(([, target]) => typeof target === 'object' && target !== null && 'types' in target);
  expect(typedEntries).toHaveLength(14);
  const importsTs = typedEntries.map(([key], i) => {
    const spec = key === '.' ? '@0no-co/react-tla' : `@0no-co/react-tla/${key.slice(2)}`;
    return `import * as m${i} from ${JSON.stringify(spec)};`;
  });
  cpSync(join(repoRoot, 'test/integration/consumer.ts'), join(consumer, 'integration.ts'));
  writeFileSync(join(consumer, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'NodeNext',
      moduleResolution: 'NodeNext',
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      types: [],
    },
    files: ['types-check.ts', 'integration.ts'],
  }, null, 2));
  writeFileSync(join(consumer, 'types-check.ts'), [
    ...importsTs,
    `import { report, type ReportEntry } from '@0no-co/react-tla/report';`,
    `import { evaluateGate } from '@0no-co/react-tla/gate';`,
    `declare const inventory: readonly ReportEntry[];`,
    `report([]).then(job => evaluateGate(job.checks, {reports: job.reports, variants: job.variants}, inventory));`,
    `import { listRulings, type Ruling } from '@0no-co/react-tla';`,
    `import { listRulings as focused, type RulingStatus } from '@0no-co/react-tla/explain';`,
    `const recorded: Ruling[] = listRulings({category: 'MODEL-ERROR'});`,
    `const resolution: RulingStatus = focused({category: 'MODEL-CORRECTION'})[0].status;`,
    `const historical: RulingStatus = 'EVIDENCE-GAP';`,
    `focused({status: historical});`,
    `// @ts-expect-error A run verdict is not a resolution.`,
    `listRulings({status: 'PASS'});`,
    `void [${typedEntries.map((_, i) => `m${i}`).join(', ')}];`,
    `import { consumerVerdict, type CheckerRun, type ReplayWordTraceResult, type ReplayLibraryTraceResult } from '@0no-co/react-tla';`,
    `import { captureReleaseTrace, replay as replayQueue, positionsFor, sequentialQueueAdapterPath } from '@0no-co/react-tla';`,
    `import { loadReact, type ReleaseReact, type LoaderReact } from '@0no-co/react-tla';`,
    `import { modelCatalogue, findModels, runModel } from '@0no-co/react-tla/models';`,
    `const bound = loadReact('release','production', r => ({version:r.version}), {bind: (_, c) => c.version});`,
    `const loaded: string = bound.reconciler;`,
    `const useId: () => string = bound.react.useId;`,
    `const usePanelId = (r: import('@0no-co/react-tla/loader').ReleaseReact): string => r.useId();`,
    `void useId; void usePanelId;`,
    `declare const captured: ReleaseReact; const real: LoaderReact = captured;`,
    `// @ts-expect-error The loader returns React without the capture helper.`,
    `bound.react.ErrorBoundary;`,
    `// @ts-expect-error The installed loader only exposes the release stack.`,
    `loadReact('main', 'production', () => ({}));`,
    `const sample: string[] = findModels(modelCatalogue()[0].path)[0].profiles;`,
    `void runModel;`,
    `const capture = captureReleaseTrace({`,
    `  component(React) {`,
    `    const [value, add] = React.useReducer((n: number, d: number) => n + d, 0);`,
    `    React.useEffect(() => { add(1); }, []);`,
    `    return React.createElement('count', { value });`,
    `  },`,
    `  read: ([node]) => ({ value: 'props' in node ? Number(node.props.value) : 0 }),`,
    `  steps(s) { s.dispatch('transition', () => {}); s.yield(); s.flush(); s.drain(); },`,
    `});`,
    `const value: number = capture.rows[0].value;`,
    `// @ts-expect-error Captured rows are frozen.`,
    `capture.rows[0].value = 1;`,
    `const example: string = sequentialQueueAdapterPath;`,
    `const variant = { source: 'release', mode: 'production', hostMode: 'mutation' } as const;`,
    `for await (const result of replayQueue(variant, positionsFor(['urgent']))) void result.events[0].event;`,
    `declare const run: CheckerRun, replay: ReplayWordTraceResult | ReplayLibraryTraceResult;`,
    `const runs = { pristine: run, properties: ['Safe'], faults: [run], witnesses: [run] };`,
    `consumerVerdict({ ...runs, skipBoundaryAudit: true }); // Synthetic runs only.`,
    `// @ts-expect-error Require model files or an explicit skip.`,
    `consumerVerdict(runs);`,
    `// @ts-expect-error A skip and files are mutually exclusive.`,
    `consumerVerdict({ ...runs, skipBoundaryAudit: true, modelFiles: ['Gate.tla'] });`,
    `const { claim } = consumerVerdict({`,
    `  pristine: run, alternates: [run], replay, properties: [{ name: 'Safe', statement: 'Ready before reveal' }],`,
    `  faults: [run], witnesses: [run], modelFiles: ['Gate.tla'], declaredPremises: [], projection: 'every frame',`,
    `});`,
    `void [claim.statements.Safe, claim.nonGuarantees.SuspenseContract, claim.reactPin, claim.reactTlaRevision,`,
    `  claim.projection, claim.premises, claim.notices, claim.caveats, claim.profiles, claim.evidence, claim.traceOrigin, replay.traceOrigin];`,
  ].join('\n') + '\n');
  const tsRes = spawnSync(tscBin, ['-p', join(consumer, 'tsconfig.json')], {
    cwd: consumer, encoding: 'utf8', timeout: 30_000,
  });
  expect(tsRes.status, tsRes.stdout + tsRes.stderr).toBe(0);

  // Exercise the isolated install before any caller-provided Flight dependencies.
  for (const [path, args] of [
    ['tree/l0/external-store/server-snapshot.mjs', ['release', 'production']],
    ['examples/check-rewrite.mjs', []],
    ['examples/store-registration.mjs', ['release']],
    ['examples/check-store-consumer.mjs', []],
    ['examples/group-evidence.mjs', []],
    ['examples/check-joint-consumer.mjs', []],
    ['kit/capture-fixtures.mjs', ['release']],
  ]) {
    const fixture = spawnSync(process.execPath, [join(consumer, 'node_modules/@0no-co/react-tla', path), ...args], {
      cwd: consumer, env: {...process.env, NODE_ENV: 'production'}, encoding: 'utf8', timeout: 30_000,
    });
    expect(fixture.status, path + '\n' + fixture.stderr).toBe(0);
    if (path.includes('group-evidence')) {
      const groups = JSON.parse(fixture.stdout);
      expect(groups).toHaveLength(6);
      for (const group of groups) expect(group.checks).toHaveLength(2);
    }
    if (path.includes('check-store')) {
      expect(JSON.parse(fixture.stdout).claim.evidence).toBe('model + real trace replay');
    }
  }

  if (typescript === '6.0.3') {
    // Keep changes to the metadata off the package manager's linked files.
    const copy = join(root, 'unstamped');
    cpSync(installedRoot, copy, { recursive: true, filter: path => !path.endsWith('/node_modules') });
    // pnpm places the scoped package two levels below its dependencies' node_modules.
    symlinkSync(dirname(dirname(installedRoot)), join(copy, 'node_modules'), 'dir');
    const manifest = JSON.parse(read(join(copy, 'package.json')));
    delete manifest.gitHead;
    writeFileSync(join(copy, 'package.json'), JSON.stringify(manifest));
    writeFileSync(join(copy, 'react-tla.sha'), '$Format:%H$');
    const runStore = revision => spawnSync(process.execPath, [join(copy, 'examples/check-store-consumer.mjs')], {
      cwd: copy, encoding: 'utf8', env: { ...process.env, REACT_TLA_REVISION: revision },
    });
    expect(runStore().stderr).toContain('Missing react-tla revision');
    const supplied = runStore(head);
    expect(supplied.status, supplied.stderr).toBe(0);
    expect(JSON.parse(supplied.stdout).claim).toMatchObject({
      reactTlaRevision: null,
      caveats: expect.arrayContaining(['react-tla revision unknown']),
      correspondence: { replay: { revision: head }, warnings: ['Unmatched replay for PublishedProjection (revision)'] },
    });
    writeFileSync(join(copy, 'package.json'), JSON.stringify({ ...manifest, gitHead: head }));
    expect(runStore('0'.repeat(40)).stderr).toContain('react-tla revision mismatch');
    expect(JSON.parse(runStore().stdout).claim.reactTlaRevision).toBe(head);
  }

  // Only the live comparison gets the caller's release packages.
  const flight = spawnSync('pnpm', ['add', '--store-dir', join(repoRoot, '.react/pnpm-store'),
    'react@19.3.1', 'react-dom@19.3.1', 'react-server-dom-webpack@19.3.1'], {
    cwd: consumer, encoding: 'utf8', timeout: 60_000,
  });
  expect(flight.status, flight.stderr).toBe(0);
  const retained = spawnSync(process.execPath, [join(installedRoot, 'examples/flight/retained-view.mjs'), 'release'], {
    cwd: consumer, env: {...process.env, NODE_ENV: 'production'}, encoding: 'utf8', timeout: 30_000,
  });
  expect(retained.status, retained.stderr).toBe(0);
  const incident = spawnSync(process.execPath, ['--input-type=module'], {
    cwd: consumer, encoding: 'utf8', timeout: 30_000, input: `
      import assert from 'node:assert/strict';
      import { reproduceIncident } from '@0no-co/react-tla/models';
      assert.ok((await reproduceIncident('R-100')).matched);
    `,
  });
  expect(incident.status, incident.stderr).toBe(0);
  const comparison = execBin(['compare-flight', join(repoRoot, '.react')]);
  expect(comparison.status, comparison.stderr).toBe(0);
  const { pin, reports } = JSON.parse(comparison.stdout);
  expect(pin).toBe(read(join(installedRoot, 'react.sha')).trim());
  expect(reports.map(report => [report.mode, report.source,
    report.strings.find(row => row.name === 'large-lone').lastUnit])).toEqual([
    ['development', 'main', 0xd800], ['development', 'release', 0xfffd],
    ['production', 'main', 0xd800], ['production', 'release', 0xfffd],
  ]);
}, 150_000);


test('an unbundled architecture uses everystate WASM with libraries and fails closed', () => {
  module('lib/Limit.tla', 'Max == 1');
  module('Count.tla', "EXTENDS Naturals, Limit\nVARIABLE x\nInit == x = 0\nNext == x < Max /\\ x' = x+1\nSafe == x <= Max\nSmall == x < Max");
  for (const [op, status, expected] of [
    ['Safe', 0, '2 distinct states found, 0 states left on queue.'],
    ['Small', 12, 'Error: Invariant Small is violated.'],
    ['Absent', 151, 'not defined'],
  ]) {
    writeFileSync(join(tree(), 'Count.cfg'), 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ' + op);
    const run = spawnSync(process.execPath, ['--input-type=module', '-e', `
      import { checkModule } from './src/checker/checker.mjs';
      Object.defineProperty(process, 'arch', { value: 'unbundled' });
      const result = checkModule('Count.tla', 'Count.cfg', process.argv[1], 2, ['lib']);
      console.log(result.output);
      process.exitCode = result.status;
    `, tree()], { encoding: 'utf8', env: { ...process.env, TLA_CHECKER: '' } });
    expect(run.status, run.stderr + run.stdout).toBe(status);
    expect(run.stdout).toContain('WebAssembly');
    expect(run.stdout).toContain(expected);
    if (status) expect(run.stdout).not.toContain('No error has been found');
  }
});

test.each(['default', 'wasm'])('binds parent traversal after a directory link with %s', async backend => {
  const driver = realpathSync(new URL('../../src/models/engine/wasm-cli.mjs', import.meta.url));
  vi.stubEnv('TLA_CHECKER', backend === 'wasm' ? '"' + driver + '"' : undefined);
  const body = "VARIABLE x\nInit == x = TRUE\nNext == x' = ~x\nSafe == x\nOther == TRUE";
  module('M.tla', body);
  module('lib/M.tla', body.replace('Safe == x', 'Safe == TRUE'));
  mkdirSync(join(tree(), 'lib/nest'));
  symlinkSync(join(tree(), 'lib/nest'), join(tree(), 'alias'), 'junction');
  const cfg = 'INIT Init NEXT Next INVARIANT ';
  writeFileSync(join(tree(), 'M.cfg'), cfg + 'Safe');
  writeFileSync(join(tree(), 'lib/M.cfg'), cfg + 'Other');
  const {checkedSelection} = await import('../../src/checker/evidence.mjs');
  const actual = await checkModuleAsync('M', 'alias/../M', tree());
  expect(actual.status, actual.output).toBe(0);
  expect([...checkedSelection(actual).keys()]).toEqual(['Other']);
  expect(checkModule('alias/../M', 'M.cfg', tree()).status).toBe(0);
  expect(checkModule('M', 'M', tree()).status).toBe(12);
  module('entry/P.tla', 'EXTENDS M');
  expect(checkModule('entry/P', 'M', tree(), 1, ['alias/..']).status).toBe(0);
});
