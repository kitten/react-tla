import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { checkModule } from './checker.mjs';
import { configuredSpecs, filesUnder, moduleImports, moduleIndex, moduleLibraries, read } from './specs.mjs';
import { builtReactStampMessage, hasBuiltReactStamp } from '../tree/l5/library-contracts/check.mjs';
import { checkPublicBoundary, contracts, library, tree } from '../tree/l5/library-contracts/public-contracts.mjs';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const manifest = JSON.parse(read(join(repoRoot, 'package.json')));
const cataloguePath = join(library, 'contract-catalogue.json');
const catalogue = JSON.parse(read(cataloguePath));
const tempDirs = [];

function makeTempDir(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

describe('package exports, public allow-list, and contract catalogue', () => {
  test('package.json ./contracts/* exports match the public-contracts allow-list 1-to-1', () => {
    expect(manifest).toMatchObject({ name: 'react-tla', private: true });
    expect(manifest).not.toHaveProperty('version');
    expect(manifest.files.some(entry => entry.startsWith('docs/') || entry.startsWith('llp/'))).toBe(false);

    const exportEntries = Object.entries(manifest.exports)
      .filter(([key]) => key.startsWith('./contracts/'));
    expect(exportEntries.length).toBe(Object.keys(contracts).length);

    const exportedByPath = new Map();
    for (const [subpath, target] of exportEntries) {
      expect(subpath).toMatch(/^\.\/contracts\/[a-z-]+\.tla$/);
      expect(target.startsWith('./tree/')).toBe(true);
      const rel = target.slice('./'.length);
      expect(read(join(repoRoot, rel)).length).toBeGreaterThan(0);
      exportedByPath.set(rel, subpath);
    }

    const allowListPaths = new Map(
      Object.entries(contracts).map(([name, [dir]]) => [`tree/${dir}/${name}.tla`, name]),
    );
    expect([...exportedByPath.keys()].sort()).toEqual([...allowListPaths.keys()].sort());

    const consumer = makeTempDir('rtla-q75-exports-');
    const pkg = join(consumer, 'node_modules/react-tla');
    cpSync(join(repoRoot, 'package.json'), join(pkg, 'package.json'));
    cpSync(join(repoRoot, 'tree'), join(pkg, 'tree'), { recursive: true });
    const checks = [
      ...exportEntries.map(([subpath]) =>
        `import.meta.resolve(${JSON.stringify('react-tla/' + subpath.slice('./'.length))});`),
      `import { readFileSync } from 'node:fs';`,
      `import { fileURLToPath } from 'node:url';`,
      `const cat = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve('react-tla/tree/l5/library-contracts/contract-catalogue.json')), 'utf8'));`,
      `if (cat.contracts.filter(c => c.publicLibraryInterface).length !== ${Object.keys(contracts).length}) throw new Error('catalogue mismatch');`,
    ].join('\n');
    const resolved = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: consumer, input: checks, encoding: 'utf8',
    });
    expect(resolved.status, resolved.stderr).toBe(0);
  });

  test('every admitted relation is defined in its contract module', () => {
    for (const [name, [dir, relations]] of Object.entries(contracts)) {
      expect(relations.length).toBeGreaterThan(0);
      const source = read(join(tree, dir, `${name}.tla`))
        .replace(/\(\*[\s\S]*?\*\)/g, ' ')
        .replace(/\\\*[^\n]*/g, ' ');
      for (const relation of relations) {
        const def = new RegExp(`^\\s*${relation}(?:\\([^)]*\\))?\\s*==`, 'm');
        expect(source, `${name}!${relation} should be defined`).toMatch(def);
      }
    }
  });

  test('machine-readable contract catalogue is separate from the allow-list and matches tree/', () => {
    expect(catalogue.publicAllowList).toBe('tree/l5/library-contracts/public-contracts.mjs');
    expect(cataloguePath).not.toBe(join(library, 'public-contracts.mjs'));

    const actualFiles = filesUnder(tree)
      .filter(file => file.endsWith('Contract.tla'))
      .map(file => relative(repoRoot, file))
      .sort();
    expect(catalogue.contracts.map(entry => entry.path)).toEqual(actualFiles);

    const specs = configuredSpecs(tree);
    const configsByTla = new Map();
    for (const spec of specs) {
      const relTla = relative(repoRoot, spec.tla);
      const relCfg = relative(repoRoot, spec.cfg);
      configsByTla.set(relTla, [...(configsByTla.get(relTla) ?? []), relCfg].sort());
    }

    const llpIds = new Set(
      filesUnder(join(repoRoot, 'llp'))
        .filter(file => file.endsWith('.md'))
        .map(file => basename(file).slice(0, 4)),
    );

    const exportByPath = new Map(
      Object.entries(manifest.exports)
        .filter(([key]) => key.startsWith('./contracts/'))
        .map(([key, value]) => [value.slice('./'.length), `react-tla/${key.slice('./'.length)}`]),
    );

    const publicModules = [];
    for (const entry of catalogue.contracts) {
      const file = join(repoRoot, entry.path);
      expect(entry.module).toBe(basename(file, '.tla'));
      expect(entry.level).toBe(entry.path.split('/')[1]);
      expect(entry.llps.length).toBeGreaterThan(0);
      for (const id of entry.llps) expect(llpIds.has(id), `LLP ${id} for ${entry.module}`).toBe(true);
      expect(entry.imports).toEqual(moduleImports(read(file)));
      expect(entry.configs).toEqual(configsByTla.get(entry.path) ?? []);

      const isPublic = Object.hasOwn(contracts, entry.module);
      expect(entry.publicLibraryInterface).toBe(isPublic);
      if (isPublic) {
        publicModules.push(entry.module);
        expect(entry.packageExport).toBe(exportByPath.get(entry.path));
        expect(entry.admittedRelations).toEqual([...contracts[entry.module][1]]);
      } else {
        expect(entry.packageExport).toBeNull();
        expect(entry.admittedRelations).toBeNull();
        expect(exportByPath.has(entry.path)).toBe(false);
      }
    }
    expect(publicModules.sort()).toEqual(Object.keys(contracts).sort());
  });
});

describe('checkPublicBoundary on in-repo models and Q75 contracts', () => {
  test('existing tree/l5/library-contracts directory passes unchanged', () => {
    expect(checkPublicBoundary()).toEqual({
      modules: 6,
      assumptions: [
        'ExternalStoreContract',
        'SuspenseContract',
        'SuspenseTransitionsContract',
        'TransitionsContract',
      ],
    });
  });

  test('accepts in-repo UpdateQueueLibrary against UpdateQueueContract', () => {
    expect(checkPublicBoundary([join(tree, 'l0/update-queue/UpdateQueueLibrary.tla')])).toEqual({
      modules: 1,
      assumptions: ['UpdateQueueContract'],
    });
  });

  test('accepts in-repo RenderCommitContract callers (ProfilerCommit, EffectEvent, ViewTransitionCommit)', () => {
    for (const dir of ['l1/profiler', 'l1/effect-event', 'l3/view-transition']) {
      expect(checkPublicBoundary(join(tree, dir))).toEqual({
        modules: 2,
        assumptions: ['RenderCommitContract'],
      });
    }
  });

  test('accepts in-repo ReconcilerCaller body against ReconcilerContract (including FiniteSets) and model-checks it', () => {
    const dir = makeTempDir('rtla-q75-reconciler-');
    const original = read(join(tree, 'l2/reconciler/ReconcilerCaller.tla'));
    const renamed = original.replace('---- MODULE ReconcilerCaller ----', '---- MODULE Caller ----');
    expect(renamed).not.toBe(original);
    const file = join(dir, 'Caller.tla');
    const cfg = join(dir, 'Caller.cfg');
    writeFileSync(file, renamed);
    writeFileSync(cfg, read(join(tree, 'l2/reconciler/ReconcilerCaller.cfg')));

    expect(checkPublicBoundary(dir)).toEqual({
      modules: 1,
      assumptions: ['ReconcilerContract'],
    });

    const result = checkModule(file, cfg, dir, 1, moduleLibraries(tree, moduleIndex(tree), file));
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain('No error has been found');
  });

  test('accepts a named StrictModeContract caller using Event, Ordered, Allows, and Offer and model-checks it', () => {
    const dir = makeTempDir('rtla-q75-strict-mode-');
    const file = join(dir, 'StrictCaller.tla');
    const cfg = join(dir, 'StrictCaller.cfg');
    writeFileSync(file, [
      '---- MODULE StrictCaller ----',
      'EXTENDS Integers, Sequences',
      'VARIABLE obs',
      'M == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- obs',
      'Sample == M!Event(TRUE, TRUE, "mount", 7, <<<<"setup", <<"layout", 7>>>>>> , <<>>, <<>>)',
      'Valid == [Sample EXCEPT !.trace = M!Ordered(Sample)]',
      'Init == obs = Valid',
      'Next == M!Offer(Valid)',
      'Allowed == M!Allows(obs)',
      '====',
      '',
    ].join('\n'));
    writeFileSync(cfg, 'INIT Init\nNEXT Next\nINVARIANT Allowed\nCHECK_DEADLOCK FALSE\n');

    expect(checkPublicBoundary(dir)).toEqual({
      modules: 1,
      assumptions: ['StrictModeContract'],
    });

    const result = checkModule(file, cfg, dir, 1, moduleLibraries(tree, moduleIndex(tree), file));
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain('No error has been found');
  });

  test('still rejects non-public contracts that Q75 did not make public', () => {
    for (const nonPublic of [
      'ActivityContract',
      'ErrorBoundariesContract',
      'RootScheduleContract',
      'SchedulerContract',
      'EffectsContract',
      'ExternalStoresContract',
    ]) {
      const dir = makeTempDir('rtla-q75-nonpublic-');
      writeFileSync(join(dir, 'Bad.tla'), [
        '---- MODULE Bad ----',
        `C == INSTANCE ${nonPublic}`,
        '====',
        '',
      ].join('\n'));
      expect(() => checkPublicBoundary(dir), nonPublic).toThrow(`Non-public dependency: ${nonPublic}`);
    }

    // StrictMode.tla also depends on non-public RenderPhaseContract and EffectsContract.
    expect(() => checkPublicBoundary([join(tree, 'l0/strict-mode/StrictMode.tla')]))
      .toThrow(/Non-public dependency: (?:RenderPhaseContract|EffectsContract)/);
  });

  test('still rejects non-admitted operators on the four Q75 contracts', () => {
    const cases = [
      ['UpdateQueueContract', 'Through', 'Q == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- A\nBad == Q!Through(<<>>, 1)'],
      ['StrictModeContract', 'Init', 'M == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- o\nBad == M!Init'],
      ['StrictModeContract', 'Next', 'M == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- o\nBad == M!Next'],
      ['RenderCommitContract', 'WalkOrder', 'C == INSTANCE RenderCommitContract\nBad == C!WalkOrder(<<>>, "layout-setup", FALSE)'],
      ['ReconcilerContract', 'ExplorerOffers', 'P == INSTANCE ReconcilerContract\nBad == P!ExplorerOffers'],
      ['ReconcilerContract', 'Next', 'P == INSTANCE ReconcilerContract\nBad == P!Next'],
    ];
    for (const [contract, op, body] of cases) {
      const dir = makeTempDir('rtla-q75-op-');
      writeFileSync(join(dir, 'BadOp.tla'), `---- MODULE BadOp ----\n${body}\n====\n`);
      expect(() => checkPublicBoundary(dir), `${contract}!${op}`).toThrow(`Non-public relation: ${contract}!${op}`);
    }
  });

  test('still rejects bare imports and internal reconciler vocabulary outside INSTANCE ReconcilerContract', () => {
    // ReconcilerCaller.tla itself has MODULE ReconcilerCaller, which must stay rejected.
    expect(() => checkPublicBoundary([join(tree, 'l2/reconciler/ReconcilerCaller.tla')]))
      .toThrow(/Internal vocabulary in ReconcilerCaller/);

    const vocabCases = [
      ['Reconciler alias', 'Reconciler == INSTANCE ReconcilerContract'],
      ['reconciler variable', 'VARIABLE reconcilerState\nP == INSTANCE ReconcilerContract'],
      ['local ReconcilerContract operator', 'ReconcilerContract == 1'],
      ['bare EXTENDS ReconcilerContract', 'EXTENDS ReconcilerContract'],
      ['unnamed INSTANCE ReconcilerContract', 'INSTANCE ReconcilerContract'],
      ['fiber vocabulary', 'VARIABLE fibers\nP == INSTANCE ReconcilerContract'],
      ['lanes vocabulary', 'VARIABLE renderLanes\nP == INSTANCE ReconcilerContract'],
      ['hostConfig vocabulary', 'VARIABLE hostConfig\nP == INSTANCE ReconcilerContract'],
    ];
    for (const [label, body] of vocabCases) {
      const dir = makeTempDir('rtla-q75-vocab-');
      writeFileSync(join(dir, 'BadVocab.tla'), `---- MODULE BadVocab ----\n${body}\n====\n`);
      expect(() => checkPublicBoundary(dir), label).toThrow(/Internal vocabulary in BadVocab/);
    }

    const bareDir = makeTempDir('rtla-q75-bare-');
    writeFileSync(join(bareDir, 'Bare.tla'), '---- MODULE Bare ----\nEXTENDS UpdateQueueContract\n====\n');
    expect(() => checkPublicBoundary(bareDir)).toThrow(/Use a named public instance: UpdateQueueContract/);

    const shadowDir = makeTempDir('rtla-q75-shadow-');
    writeFileSync(join(shadowDir, 'ReconcilerContract.tla'), '---- MODULE ReconcilerContract ----\n====\n');
    expect(() => checkPublicBoundary(shadowDir)).toThrow(/Local module shadows public contract: ReconcilerContract/);
  });
});

describe('item 2.1: library-contracts built.sha stamp check', () => {
  const checkScript = join(library, 'check.mjs');
  const checkScriptHref = pathToFileURL(checkScript).href;

  test('hasBuiltReactStamp distinguishes missing, stale, empty, matching, and non-ENOENT errors', () => {
    const dir = makeTempDir('rtla-stamp-');
    const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0\n';

    // Missing react.sha throws ENOENT.
    expect(() => hasBuiltReactStamp(dir)).toThrow(/ENOENT/);

    // Missing .react/ directory returns false.
    writeFileSync(join(dir, 'react.sha'), pin);
    expect(hasBuiltReactStamp(dir)).toBe(false);

    // .react/ exists without built.sha returns false.
    mkdirSync(join(dir, '.react'));
    expect(hasBuiltReactStamp(dir)).toBe(false);

    // Stale or newline-mismatched built.sha returns false.
    writeFileSync(join(dir, '.react/built.sha'), '0'.repeat(40) + '\n');
    expect(hasBuiltReactStamp(dir)).toBe(false);
    writeFileSync(join(dir, '.react/built.sha'), pin.trim());
    expect(hasBuiltReactStamp(dir)).toBe(false);

    // Exact match returns true.
    writeFileSync(join(dir, '.react/built.sha'), pin);
    expect(hasBuiltReactStamp(dir)).toBe(true);

    // Empty react.sha and built.sha must not match.
    writeFileSync(join(dir, 'react.sha'), '\n');
    writeFileSync(join(dir, '.react/built.sha'), '\n');
    expect(hasBuiltReactStamp(dir)).toBe(false);

    // Non-ENOENT error (directory at .react/built.sha) rethrows instead of returning false.
    rmSync(join(dir, '.react/built.sha'));
    mkdirSync(join(dir, '.react/built.sha'));
    writeFileSync(join(dir, 'react.sha'), pin);
    expect(() => hasBuiltReactStamp(dir)).toThrow(/EISDIR/);
  });

  test('requireBuiltReactStamp prints one line naming pnpm build react and exits 1 when missing or stale', () => {
    const dir = makeTempDir('rtla-stamp-cli-');
    const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0\n';
    writeFileSync(join(dir, 'react.sha'), pin);

    const runStamp = () => spawnSync(
      process.execPath,
      ['--input-type=module', '-e', `import { requireBuiltReactStamp } from ${JSON.stringify(checkScriptHref)}; requireBuiltReactStamp(process.argv[1]);`, dir],
      { encoding: 'utf8' },
    );

    const missing = runStamp();
    expect(missing.status).toBe(1);
    expect(missing.stdout).toBe('');
    expect(missing.stderr).toBe(`${builtReactStampMessage}\n`);
    expect(missing.stderr).toContain('pnpm build react');

    mkdirSync(join(dir, '.react'));
    writeFileSync(join(dir, '.react/built.sha'), 'stale\n');
    const stale = runStamp();
    expect(stale.status).toBe(1);
    expect(stale.stdout).toBe('');
    expect(stale.stderr).toBe(`${builtReactStampMessage}\n`);

    writeFileSync(join(dir, '.react/built.sha'), pin);
    const matched = runStamp();
    expect(matched.status).toBe(0);
    expect(matched.stdout).toBe('');
    expect(matched.stderr).toBe('');
  });

  test('running tree/l5/library-contracts/check.mjs without .react/built.sha prints one line naming pnpm build react', () => {
    if (existsSync(join(repoRoot, '.react/built.sha'))) return;
    const result = spawnSync(process.execPath, [checkScript], { cwd: repoRoot, encoding: 'utf8' });
    expect(result.status).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toBe(`${builtReactStampMessage}\n`);
    expect(result.stderr.trim().split('\n')).toHaveLength(1);
    expect(result.stderr).toContain('pnpm build react');
  });
});
