import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { configuredSpecs, filesUnder, moduleImports, moduleIndex, moduleLibraries, read } from '../../src/checker/specs.mjs';
import { builtReactStampMessage, hasBuiltReactStamp } from '../../tree/l5/library-contracts/check.mjs';
import { auditPublicBoundary, checkPublicBoundary, contracts, environments, library, publicRoot, tree } from '../../src/contracts/public-contracts.mjs';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const manifest = JSON.parse(read(join(repoRoot, 'package.json')));
const cataloguePath = join(publicRoot, 'contract-catalogue.json');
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
    expect(manifest).toMatchObject({ name: '@0no-co/react-tla', version: expect.any(String) });
    expect(manifest).not.toHaveProperty('private');
    expect(manifest.files.some(entry => entry.startsWith('docs/'))).toBe(false);
    expect(manifest.files).toContain('llp/*.guide.md');

    const exportEntries = Object.entries(manifest.exports)
      .filter(([key]) => key.startsWith('./contracts/'));
    expect(exportEntries.length).toBe(Object.keys(contracts).length);

    const exportedByPath = new Map();
    for (const [subpath, target] of exportEntries) {
      expect(subpath).toMatch(/^\.\/contracts\/[a-z-]+\.tla$/);
      expect(target).toMatch(/^\.\/(?:public\/contracts|tree\/l[01]\/[a-z-]+|tree\/l3\/dom(?:\/events)?|tree\/l4\/(?:fizz|fabric))\/\w+Contract\.tla$/);
      const rel = target.slice('./'.length);
      expect(read(join(repoRoot, rel)).length).toBeGreaterThan(0);
      exportedByPath.set(rel, subpath);
    }

    const allowListPaths = new Map(
      Object.entries(contracts).map(([name, [dir]]) => [relative(repoRoot, resolve(tree, dir, `${name}.tla`)), name]),
    );
    expect([...exportedByPath.keys()].sort()).toEqual([...allowListPaths.keys()].sort());

    const consumer = makeTempDir('rtla-boundary-exports-');
    const pkg = join(consumer, 'node_modules/@0no-co/react-tla');
    cpSync(join(repoRoot, 'package.json'), join(pkg, 'package.json'));
    cpSync(join(repoRoot, 'public'), join(pkg, 'public'), { recursive: true });
    cpSync(join(repoRoot, 'tree'), join(pkg, 'tree'), { recursive: true });
    const checks = [
      ...exportEntries.map(([subpath]) =>
        `import.meta.resolve(${JSON.stringify('@0no-co/react-tla/' + subpath.slice('./'.length))});`),
      `import { readFileSync } from 'node:fs';`,
      `import { fileURLToPath } from 'node:url';`,
      `const cat = JSON.parse(readFileSync(fileURLToPath(new URL('public/contract-catalogue.json', import.meta.resolve('@0no-co/react-tla/package.json'))), 'utf8'));`,
      `if (cat.contracts.filter(c => c.publicLibraryInterface).length !== ${Object.keys(contracts).length}) throw new Error('catalogue mismatch');`,
    ].join('\n');
    const resolved = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: consumer, input: checks, encoding: 'utf8',
    });
    expect(resolved.status, resolved.stderr).toBe(0);
  });

  test('package.json ./environments/* exports match the public environments allow-list 1-to-1 and .d.ts files match runtime exports', async () => {
    const envExports = Object.entries(manifest.exports)
      .filter(([key]) => key.startsWith('./environments/'));
    expect(envExports.length).toBe(Object.keys(environments).length);

    const exportedEnvPaths = new Map();
    for (const [subpath, target] of envExports) {
      expect(subpath).toMatch(/^\.\/environments\/[a-z-]+\.tla$/);
      expect(typeof target === 'string' && target.startsWith('./public/environments/')).toBe(true);
      const rel = target.slice('./'.length);
      expect(read(join(repoRoot, rel)).length).toBeGreaterThan(0);
      exportedEnvPaths.set(rel, subpath);
    }
    const allowEnvPaths = new Map(
      Object.entries(environments).map(([name, [dir]]) => [relative(repoRoot, resolve(tree, dir, `${name}.tla`)), name]),
    );
    expect([...exportedEnvPaths.keys()].sort()).toEqual([...allowEnvPaths.keys()].sort());

    const typedTargets = new Map();
    for (const [, target] of Object.entries(manifest.exports)) {
      if (target && typeof target === 'object' && target.types && target.default) {
        typedTargets.set(target.default, target.types);
      }
    }
    expect(typedTargets.size).toBeGreaterThan(0);
    for (const [jsRel, dtsRel] of typedTargets) {
      const mod = await import(pathToFileURL(join(repoRoot, jsRel)).href);
      const dts = read(join(repoRoot, dtsRel));
      const declared = new Set();
      for (const [, name] of dts.matchAll(/^export\s+(?:declare\s+)?(?:const|function)\s+([A-Za-z_]\w*)\b/gm)) {
        declared.add(name);
      }
      for (const [, block] of dts.matchAll(/^export\s*\{([^}]+)\}\s*from\s*['"][^'"]+['"];?$/gm)) {
        for (const token of block.split(',').map(s => s.trim()).filter(Boolean)) {
          declared.add(token.split(/\s+as\s+/).at(-1));
        }
      }
      expect(declared.size, `${dtsRel} should declare runtime exports`).toBeGreaterThan(0);
      for (const name of declared) {
        expect(Object.hasOwn(mod, name), `${dtsRel} declares ${name} missing from ${jsRel}`).toBe(true);
      }
      for (const name of Object.keys(mod)) {
        expect(declared.has(name), `${jsRel} exports ${name} missing from ${dtsRel}`).toBe(true);
      }
    }
  });

  test('every admitted relation is defined in its contract or environment module', () => {
    for (const [name, [dir, relations]] of [...Object.entries(contracts), ...Object.entries(environments)]) {
      expect(relations.length).toBeGreaterThan(0);
      const source = read(resolve(tree, dir, `${name}.tla`))
        .replace(/\(\*[\s\S]*?\*\)/g, ' ')
        .replace(/\\\*[^\n]*/g, ' ');
      for (const relation of relations) {
        const def = new RegExp(`^\\s*${relation}(?:\\([^=\\n]*\\))?\\s*==`, 'm');
        expect(source, `${name}!${relation} should be defined`).toMatch(def);
      }
    }
    expect(Object.keys(environments).sort()).toEqual([
      'ActionQueueEnvironment',
      'CacheObservationEnvironment',
      'CommitObservationEnvironment',
      'ExternalStoreEnvironment',
      'HookObservationEnvironment',
      'LifetimeEnvironment',
      'ResourceAttemptEnvironment',
      'RootEnvironment',
      'SchedulerEnvironment',
      'StoreAttemptEnvironment',
      'StoreBoundaryEnvironment',
      'SuspenseEnvironment',
      'SuspenseTransitionsEnvironment',
      'TransitionSchedule',
      'UpdateQueueClassSelection',
      'UpdateQueueEnvironment',
    ]);
  });

  test('machine-readable contract catalogue is separate from the allow-list and matches public/contracts/ and tree/', () => {
    expect(catalogue.publicAllowList).toBe('src/contracts/public-contracts.mjs');
    expect(existsSync(join(repoRoot, catalogue.publicAllowList))).toBe(true);

    const actualFiles = [...filesUnder(join(publicRoot, 'contracts')), ...filesUnder(tree)]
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

    const llpIds = loadLLPs(repoRoot);

    const exportByPath = new Map(
      Object.entries(manifest.exports)
        .filter(([key]) => key.startsWith('./contracts/'))
        .map(([key, value]) => [value.slice('./'.length), `@0no-co/react-tla/${key.slice('./'.length)}`]),
    );

    const publicModules = [];
    for (const entry of catalogue.contracts) {
      const file = join(repoRoot, entry.path);
      expect(entry.module).toBe(basename(file, '.tla'));
      expect(entry.level).toBe(entry.path.startsWith('public/') ? 'public' : entry.path.split('/')[1]);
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

describe('checkPublicBoundary on in-repo models and contracts', () => {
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

  test('accepts in-repo callers of the five standard consumer environments and reports their underlying public contracts', () => {
    const cases = [
      ['l0/update-queue/UpdateQueueEnvironmentCheck.tla', ['UpdateQueueContract']],
      ['l0/update-queue/UpdateQueueClassSelectionCheck.tla', ['UpdateQueueContract']],
      ['l0/suspense/SuspenseEnvironmentCheck.tla', ['SuspenseContract']],
      ['l1/suspense-transitions/SuspenseTransitionsEnvironmentCheck.tla', ['SuspenseTransitionsContract']],
      ['l2/reconciler/RootEnvironmentCheck.tla', ['ReconcilerContract']],
    ];
    for (const [relPath, expectedAssumptions] of cases) {
      expect(checkPublicBoundary([join(tree, relPath)]), relPath).toEqual({
        modules: 1,
        assumptions: expectedAssumptions,
      });
    }
  });

  test('rejects internal sub-instance access and bare imports on admitted environments', () => {
    const dir = makeTempDir('rtla-env-bad-op-');
    writeFileSync(join(dir, 'BadEnvOp.tla'), [
      '---- MODULE BadEnvOp ----',
      'EXTENDS Naturals, Sequences',
      'VARIABLES requests, acknowledged, value, calculations',
      'Apply(v, r) == v',
      'Env == INSTANCE UpdateQueueEnvironment WITH InitialValue <- 0, Apply <- Apply, DeferredClasses <- {"d"}',
      'Bad == Env!Queue!Init',
      '====',
      '',
    ].join('\n'));
    expect(() => checkPublicBoundary(dir)).toThrow(/Non-public relation: UpdateQueueEnvironment!Queue/);

    const bare = makeTempDir('rtla-env-bare-');
    writeFileSync(join(bare, 'BareEnv.tla'), [
      '---- MODULE BareEnv ----',
      'EXTENDS UpdateQueueEnvironment',
      '====',
      '',
    ].join('\n'));
    expect(() => checkPublicBoundary(bare)).toThrow(/Use a named public instance: UpdateQueueEnvironment/);

    const shadow = makeTempDir('rtla-env-shadow-');
    writeFileSync(join(shadow, 'UpdateQueueEnvironment.tla'), '---- MODULE UpdateQueueEnvironment ----\n====\n');
    expect(() => checkPublicBoundary(shadow)).toThrow(/Local module shadows public environment: UpdateQueueEnvironment/);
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
    const dir = makeTempDir('rtla-boundary-reconciler-');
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
    const dir = makeTempDir('rtla-boundary-strict-mode-');
    const file = join(dir, 'StrictCaller.tla');
    const cfg = join(dir, 'StrictCaller.cfg');
    const example = read(join(repoRoot, 'llp/0024-strict-mode.explainer.md')).split('```tla\n')[1].split('\n```')[0];
    const init = example.split('\n').find(line => line.startsWith('Init =='));
    expect(read(join(repoRoot, 'llp/0331-contract-catalogue.guide.md'))).toContain(init);
    writeFileSync(file, [
      '---- MODULE StrictCaller ----',
      'EXTENDS Integers, Sequences',
      example,
      'Sample == SM!Event(TRUE, TRUE, "mount", 7, <<<<"setup", <<"layout", 7>>>>>>, <<>>, <<>>, SM!NoWindow)',
      'Valid == [Sample EXCEPT !.trace = SM!Ordered(Sample)]',
      'Next == SM!Offer(Valid)',
      'Allowed == SM!Allows(observation)',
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

  test('requires Window for each strict instance or a declared premise excluding replay writes', () => {
    const dir = makeTempDir('rtla-window-');
    const file = join(dir, 'Reader.tla');
    writeFileSync(file, [
      '---- MODULE Reader ----',
      'VARIABLE observation',
      'SM == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}',
      'Other == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}',
      'Absent == SM!NoWindow',
      'Seen == Other!Window("store", "seen", 8)',
      'Pair(e) == SM!Follows(observation, e)',
      'Text == "SM!Window" \\* SM!Window',
      '====',
    ].join('\n'));
    expect(auditPublicBoundary(dir).requiredPremises).toEqual([expect.objectContaining({
      id: 'noReplayWindowWrites', operator: 'Window', modules: ['Reader'],
      contracts: ['StrictModeContract'], ref: '0024#b5',
    })]);
    for (const declaredPremises of [['noReplayWindowWrites'], new Set(['noReplayWindowWrites'])]) {
      expect(auditPublicBoundary(dir, { declaredPremises }).requiredPremises).toEqual([]);
    }
    writeFileSync(join(dir, 'Consumer.tla'), [
      '---- MODULE Consumer ----',
      'EXTENDS Reader',
      'Missed == SM ! Window("effect", "missed", 8)',
      '====',
    ].join('\n'));
    expect(auditPublicBoundary(dir).requiredPremises).toEqual([]);
  });

  test('still rejects non-admitted internal contracts', () => {
    for (const nonPublic of [
      'UseReducerBailout',
      'HostConfigContract',
      'RootScheduleContract',
      'SchedulerContract',
      'ConcurrentUpdatesContract',
      'StarvationContract',
    ]) {
      const dir = makeTempDir('rtla-boundary-nonpublic-');
      writeFileSync(join(dir, 'Bad.tla'), [
        '---- MODULE Bad ----',
        `C == INSTANCE ${nonPublic}`,
        '====',
        '',
      ].join('\n'));
      expect(() => checkPublicBoundary(dir), nonPublic).toThrow(`Non-public dependency: ${nonPublic}`);
      if (nonPublic === 'UseReducerBailout') {
        expect(() => checkPublicBoundary(dir)).toThrow('@0no-co/react-tla/contracts/use-reducer.tla');
      }
    }

    // The scope admits lifecycle actions, but not render-phase explorer symmetry.
    const dir = makeTempDir('rtla-boundary-private-');
    writeFileSync(join(dir, 'Bad.tla'), '---- MODULE Bad ----\nR == INSTANCE RenderPhaseContract\nLeak == R!DeferredSymmetry\n====');
    expect(() => checkPublicBoundary(dir)).toThrow('Non-public relation: RenderPhaseContract!DeferredSymmetry');
  });

  test('still rejects non-admitted operators on the four contracts', () => {
    const cases = [
      ['UpdateQueueContract', 'Through', 'Q == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- A\nBad == Q!Through(<<>>, 1)'],
      ['StrictModeContract', 'Init', 'M == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- o\nBad == M!Init'],
      ['StrictModeContract', 'Next', 'M == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- o\nBad == M!Next'],
      ['RenderCommitContract', 'WalkOrder', 'C == INSTANCE RenderCommitContract\nBad == C!WalkOrder(<<>>, "layout-setup", FALSE)'],
      ['ReconcilerContract', 'ExplorerOffers', 'P == INSTANCE ReconcilerContract\nBad == P!ExplorerOffers'],
      ['ReconcilerContract', 'Next', 'P == INSTANCE ReconcilerContract\nBad == P!Next'],
    ];
    for (const [contract, op, body] of cases) {
      const dir = makeTempDir('rtla-boundary-op-');
      writeFileSync(join(dir, 'BadOp.tla'), `---- MODULE BadOp ----\n${body}\n====\n`);
      const message = `Non-public relation: ${contract}!${op}`;
      expect(() => checkPublicBoundary(dir), `${contract}!${op}`).toThrow(
        contract === 'StrictModeContract' ? message + '. Public relations: Event, Allows, Ordered, Offer, NoWindow, Window, Follows' : message,
      );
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
      const dir = makeTempDir('rtla-boundary-vocab-');
      writeFileSync(join(dir, 'BadVocab.tla'), `---- MODULE BadVocab ----\n${body}\n====\n`);
      expect(() => checkPublicBoundary(dir), label).toThrow(/Internal vocabulary in BadVocab/);
    }

    const bareDir = makeTempDir('rtla-boundary-bare-');
    writeFileSync(join(bareDir, 'Bare.tla'), '---- MODULE Bare ----\nEXTENDS UpdateQueueContract\n====\n');
    expect(() => checkPublicBoundary(bareDir)).toThrow(/Use a named public instance: UpdateQueueContract/);

    const shadowDir = makeTempDir('rtla-boundary-shadow-');
    writeFileSync(join(shadowDir, 'ReconcilerContract.tla'), '---- MODULE ReconcilerContract ----\n====\n');
    expect(() => checkPublicBoundary(shadowDir)).toThrow(/Local module shadows public contract: ReconcilerContract/);
  });

  test('auditPublicBoundary flags omitted Calculate and AcknowledgeNoops on consumer-local modules only', () => {
    // UpdateQueueLibrary calls Queue!Calculate but omits Queue!AcknowledgeNoops.
    const libAudit = auditPublicBoundary([join(tree, 'l0/update-queue/UpdateQueueLibrary.tla')]);
    expect(libAudit.modules).toBe(1);
    expect(libAudit.assumptions).toEqual(['UpdateQueueContract']);
    expect(libAudit.requiredPremises.map(p => p.id)).toEqual(['noFinishedIdentityNoops']);
    expect(libAudit.requiredPremises[0]).toMatchObject({
      id: 'noFinishedIdentityNoops',
      operator: 'AcknowledgeNoops',
      modules: ['UpdateQueueLibrary'],
      contracts: ['UpdateQueueContract'],
      ref: '0010#b2',
    });

    // UpdateQueueEnvironmentCheck omits both in consumer-local code even though UpdateQueueEnvironment.tla calls them internally.
    const envAudit = auditPublicBoundary([join(tree, 'l0/update-queue/UpdateQueueEnvironmentCheck.tla')]);
    expect(envAudit.assumptions).toEqual(['UpdateQueueContract']);
    expect(envAudit.requiredPremises.map(p => p.id)).toEqual([
      'noRenderAdjustments', 'noFinishedIdentityNoops', 'callerChosenClassSets',
    ]);
    expect(envAudit.requiredPremises[0]).toMatchObject({
      id: 'noRenderAdjustments',
      operator: 'Calculate',
      modules: ['UpdateQueueEnvironmentCheck'],
      contracts: ['UpdateQueueEnvironment'],
      ref: '0010#b6',
    });

    // UpdateQueueClassSelectionCheck also omits both in consumer-local code.
    const selAudit = auditPublicBoundary([join(tree, 'l0/update-queue/UpdateQueueClassSelectionCheck.tla')]);
    expect(selAudit.requiredPremises.map(p => p.id)).toEqual([
      'noRenderAdjustments', 'noFinishedIdentityNoops', 'callerChosenReservation',
    ]);
    expect(selAudit.requiredPremises[0].contracts).toEqual(['UpdateQueueClassSelection']);

    // Commented calls and unprefixed local operators must not clear the obligations.
    const commentDir = makeTempDir('rtla-audit-comment-');
    writeFileSync(join(commentDir, 'Consumer.tla'), [
      '---- MODULE Consumer ----',
      'EXTENDS Naturals, Sequences',
      'VARIABLES requests, acknowledged, value, calculations',
      'Apply(v, r) == v',
      'Q == INSTANCE UpdateQueueContract WITH InitialValue <- 0, Apply <- Apply',
      '\\* Q!Calculate(<<>>) and Q!AcknowledgeNoops({})',
      'Calculate == TRUE',
      'AcknowledgeNoops == TRUE',
      'Init == Q!Init',
      '====',
      '',
    ].join('\n'));
    const commentAudit = auditPublicBoundary(commentDir);
    expect(commentAudit.requiredPremises.map(p => p.id)).toEqual(['noRenderAdjustments', 'noFinishedIdentityNoops']);

    // Explicitly declaring premises (via array, Set, or justification object) clears matching obligations.
    const clearedArray = auditPublicBoundary(commentDir, {
      declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops'],
    });
    expect(clearedArray.requiredPremises).toEqual([]);
    expect(clearedArray.declaredPremises).toEqual(['noFinishedIdentityNoops', 'noRenderAdjustments']);

    const clearedObj = auditPublicBoundary(commentDir, {
      declaredPremises: {
        noRenderAdjustments: 'Hook never calls setState during render.',
        noFinishedIdentityNoops: '',
      },
    });
    expect(clearedObj.requiredPremises.map(p => p.id)).toEqual(['noFinishedIdentityNoops']);

    // Calling both through an environment instance (including from a sibling local module) clears both obligations.
    const fullDir = makeTempDir('rtla-audit-full-');
    writeFileSync(join(fullDir, 'Base.tla'), [
      '---- MODULE Base ----',
      'EXTENDS Naturals, Sequences',
      'VARIABLES requests, acknowledged, value, calculations',
      'Apply(v, r) == v',
      'Env == INSTANCE UpdateQueueEnvironment WITH InitialValue <- 0, Apply <- Apply, DeferredClasses <- {"d"}',
      'Init == Env!Init',
      '====',
      '',
    ].join('\n'));
    writeFileSync(join(fullDir, 'App.tla'), [
      '---- MODULE App ----',
      'EXTENDS Base',
      'Step == Env!Calculate(<<>>) \\/ Env!AcknowledgeNoops({})',
      '====',
      '',
    ].join('\n'));
    const fullAudit = auditPublicBoundary(fullDir);
    expect(fullAudit.requiredPremises).toEqual([]);
    expect(fullAudit.assumptions).toEqual(['UpdateQueueContract']);

    // Boundary violations still throw as in checkPublicBoundary.
    expect(() => auditPublicBoundary([join(tree, 'l0/strict-mode/StrictMode.tla')]))
      .toThrow(/Non-public relation: EffectsContract!Slots/);
  });

  test('checks named instances only in module code', () => {
    const dir = makeTempDir('rtla-audit-instance-');
    const file = join(dir, 'Counter.tla');
    const source = [
      'Before == INSTANCE Unknown',
      '---- MODULE Counter ----',
      'Note == "escaped \\" Alias == INSTANCE Unknown"',
      'Env\n  == INSTANCE UpdateQueueEnvironment',
      'Step == Env ! Drain(3, <<>>)',
      '====',
      'After == INSTANCE Unknown',
    ].join('\n');
    writeFileSync(file, source);
    expect(auditPublicBoundary(dir).requiredPremises.map(p => p.id)).toEqual([
      'noRenderAdjustments', 'noFinishedIdentityNoops', 'drainedProjectionOnly',
    ]);
    writeFileSync(file, source.replace('Env ! Drain', 'Env ! Queue'));
    expect(() => checkPublicBoundary(dir)).toThrow(/Non-public relation: UpdateQueueEnvironment!Queue/);
  });

  test('audits Drain after a complete module inside a leading comment', () => {
    const dir = makeTempDir('rtla-audit-preamble-');
    writeFileSync(join(dir, 'Counter.tla'), [
      '(*',
      '  ---- MODULE Old ----',
      'Step == Env!Publish(Env!Classes, 3, <<>>)',
      '====',
      '*)',
      '---- MODULE Counter ----',
      'EXTENDS Naturals, Sequences',
      'VARIABLES requests, acknowledged, value, calculations',
      'Increment(v, r) == v + 1',
      'Env == INSTANCE UpdateQueueEnvironment WITH InitialValue <- 0, Apply <- Increment, DeferredClasses <- {"d"}',
      'Step == Env!Drain(3, <<>>)',
      '====',
    ].join('\r\n'));
    expect(auditPublicBoundary(dir).requiredPremises.map(p => p.id)).toEqual([
      'noRenderAdjustments', 'noFinishedIdentityNoops', 'drainedProjectionOnly',
    ]);
  });

  test('ignores module headers and terminators inside unterminated multiline strings', () => {
    const dir = makeTempDir('rtla-boundary-string-');
    writeFileSync(join(dir, 'Counter.tla'), [
      '"preamble',
      '---- MODULE Old ----',
      '====',
      '"',
      '---- MODULE Counter ----',
      'Env == INSTANCE UpdateQueueEnvironment',
      'Label == "unfinished',
      '====',
      '(* Env!Publish *)"',
      'Step == Env!Drain(3, <<>>)',
      '====',
    ].join('\n'));
    expect(auditPublicBoundary(dir).requiredPremises.map(p => p.id)).toContain('drainedProjectionOnly');
  });

  test('ignores non-public relations after a commented-out module header', () => {
    const dir = makeTempDir('rtla-boundary-preamble-');
    writeFileSync(join(dir, 'Counter.tla'), [
      '(*',
      '---- MODULE Old ----',
      'Init == Env!Queue!Init',
      '*)',
      '---- MODULE Counter ----',
      'Env == INSTANCE UpdateQueueEnvironment',
      'Init == Env!Init',
      '====',
    ].join('\n'));
    expect(checkPublicBoundary(dir).assumptions).toEqual(['UpdateQueueContract']);
  });

  test('checks the relation name before a postfix prime against the public allow-list', () => {
    const dir = makeTempDir('rtla-boundary-prime-');
    const file = join(dir, 'Counter.tla');
    const source = [
      '---- MODULE Counter ----',
      'Env == INSTANCE UpdateQueueEnvironment',
      "Step == ~Env!Quiescent'",
      '====',
    ].join('\n');
    writeFileSync(file, source);
    expect(checkPublicBoundary([file]).assumptions).toEqual(['UpdateQueueContract']);

    writeFileSync(file, source.replace('Quiescent', 'Queue'));
    expect(() => checkPublicBoundary([file])).toThrow(
      `Non-public relation: UpdateQueueEnvironment!Queue. Public relations: ${environments.UpdateQueueEnvironment[1].join(', ')}`,
    );
  });

  test('does not count a prime before Publish arguments as a publication locally or in an importer', () => {
    const dir = makeTempDir('rtla-audit-prime-');
    const file = join(dir, 'Counter.tla');
    const instance = 'Env == INSTANCE UpdateQueueEnvironment';
    const source = [
      '---- MODULE Counter ----',
      instance,
      'Step == Env!Drain(3, <<>>)',
      "Other == Env!Publish'(Env!Classes, 3, <<>>)",
      '====',
    ].join('\n');
    writeFileSync(file, source);
    expect(auditPublicBoundary(dir).requiredPremises.map(p => p.id)).toContain('drainedProjectionOnly');

    writeFileSync(join(dir, 'Base.tla'), ['---- MODULE Base ----', instance, '===='].join('\n'));
    writeFileSync(file, source.replace(instance, 'EXTENDS Base'));
    expect(auditPublicBoundary(dir).requiredPremises.map(p => p.id)).toContain('drainedProjectionOnly');
  });

  test('checks Drain and Publish through the same environment alias in local importers', () => {
    const dir = makeTempDir('rtla-audit-drain-');
    writeFileSync(join(dir, 'Base.tla'), [
      '---- MODULE Base ----',
      'Env == INSTANCE UpdateQueueEnvironment',
      'Other == INSTANCE UpdateQueueEnvironment',
      '====',
    ].join('\n'));
    const check = step => {
      writeFileSync(join(dir, 'App.tla'), [
        '---- MODULE App ----',
        'EXTENDS Base',
        'Drain == Env!Drain(3, <<>>)',
        '\\* Env!Publish({}, 3, <<>>)',
        `Step == ${step}`,
        '====',
      ].join('\n'));
      return auditPublicBoundary(dir, {
        declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops'],
      }).requiredPremises.map(p => p.id);
    };
    expect(check('Other!Publish(Other!Classes, 3, <<>>)')).toEqual(['drainedProjectionOnly', 'callerChosenClassSets']);
    expect(check('Env!Publish(Env!Classes, 3, <<>>)')).toEqual(['callerChosenClassSets']);
    expect(check('Env!PublishAny(3, <<>>)')).toEqual([]);
    expect(check('Other!PublishAny(3, <<>>)')).toEqual(['drainedProjectionOnly']);

    // The name scan cannot distinguish an alias reused in an importer.
    writeFileSync(join(dir, 'Base.tla'), [
      '---- MODULE Base ----', 'Env == INSTANCE UpdateQueueEnvironment',
      'Drain == Env!Drain(3, <<>>)', '====',
    ].join('\n'));
    writeFileSync(join(dir, 'App.tla'), [
      '---- MODULE App ----', 'EXTENDS Base', 'Env == INSTANCE UpdateQueueEnvironment',
      'Step == Env!Publish(Env!Classes, 3, <<>>)', '====',
    ].join('\n'));
    expect(auditPublicBoundary(dir).requiredPremises.map(p => p.id)).toEqual([
      'noRenderAdjustments', 'noFinishedIdentityNoops', 'callerChosenClassSets',
    ]);
  });

  test.each([
    ['UpdateQueueEnvironment', 'Publish', 'callerChosenClassSets', '0010#b7'],
    ['UpdateQueueClassSelection', 'Reserve', 'callerChosenReservation', '0010#b9'],
  ])('scans exact %s operator names for each alias', (target, operator, id, ref) => {
    const dir = makeTempDir('rtla-audit-choice-');
    const check = body => {
      writeFileSync(join(dir, 'Base.tla'), [
        '---- MODULE Base ----', `Env == INSTANCE ${target}`, `Other == INSTANCE ${target}`, '====',
      ].join('\n'));
      writeFileSync(join(dir, 'App.tla'), [
        '---- MODULE App ----', 'EXTENDS Base', body, '====',
      ].join('\n'));
      return auditPublicBoundary(dir, {
        declaredPremises: ['noRenderAdjustments', 'noFinishedIdentityNoops'],
      }).requiredPremises;
    };
    const direct = `Step == Env ! ${operator}`;
    const any = `Env ! ${operator}Any`;
    expect(check(`Step == ${any}`)).toEqual([]);
    expect(check(`Step == ${any}'`)).toEqual([]);
    expect(check(`${direct}\nAll == ${any}`)).toEqual([]);
    for (const decoy of [`"${any}"`, `(* ${any} *) TRUE`, `${any}'`, `Other!${operator}Any`]) {
      expect(check(`${direct}\nOtherStep == ${decoy}`)).toEqual([expect.objectContaining({
        id, operator: operator + 'Any', modules: ['Base'], contracts: [target], rule: 'LLP 0483 Rule 3', ref,
      })]);
    }
  });

  test('auditPublicBoundary emits multiContractComposition notice when composing more than one public contract', () => {
    // Single-contract consumers emit no multi-contract notice.
    const single = auditPublicBoundary([join(tree, 'l0/update-queue/UpdateQueueLibrary.tla')]);
    expect(single.notices).toEqual([]);

    // tree/l5/library-contracts composes four public contracts.
    const libraryAudit = auditPublicBoundary();
    expect(libraryAudit.assumptions).toEqual([
      'ExternalStoreContract',
      'SuspenseContract',
      'SuspenseTransitionsContract',
      'TransitionsContract',
    ]);
    expect(libraryAudit.requiredPremises).toEqual([]);
    expect(libraryAudit.notices).toEqual([
      expect.objectContaining({
        id: 'multiContractComposition',
        contracts: libraryAudit.assumptions,
        declared: false,
      }),
    ]);

    // A consumer combining UpdateQueueContract + SuspenseTransitionsContract receives both notices and omitted-transition obligations.
    const comboDir = makeTempDir('rtla-audit-multi-');
    writeFileSync(join(comboDir, 'Combo.tla'), [
      '---- MODULE Combo ----',
      'EXTENDS Naturals, Sequences',
      'VARIABLES requests, acknowledged, value, calculations, visible',
      'Apply(v, r) == v',
      'Q == INSTANCE UpdateQueueContract WITH InitialValue <- 0, Apply <- Apply',
      'ST == INSTANCE SuspenseTransitionsContract WITH visible <- visible',
      'Init == Q!Init /\\ visible = ST!Frame("content", 1, 0, FALSE, 0, 0, 0, FALSE)',
      '====',
      '',
    ].join('\n'));
    const combo = auditPublicBoundary(comboDir);
    expect(combo.assumptions).toEqual(['SuspenseTransitionsContract', 'UpdateQueueContract']);
    expect(combo.requiredPremises.map(p => p.id)).toEqual(['noRenderAdjustments', 'noFinishedIdentityNoops']);
    expect(combo.notices).toEqual([
      expect.objectContaining({
        id: 'multiContractComposition',
        contracts: ['SuspenseTransitionsContract', 'UpdateQueueContract'],
        declared: false,
      }),
    ]);

    const declaredCombo = auditPublicBoundary(comboDir, {
      declaredPremises: ['multiContractComposition', 'noRenderAdjustments', 'noFinishedIdentityNoops'],
    });
    expect(declaredCombo.requiredPremises).toEqual([]);
    expect(declaredCombo.notices).toEqual([
      expect.objectContaining({
        id: 'multiContractComposition',
        declared: true,
      }),
    ]);
  });
});

describe('library-contracts built.sha stamp check', () => {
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

  test('harness/adapter/load-react.mjs guards missing and stale .react/built.sha and still loads a matching stamp', async () => {
    // Load the shim and its relative export from one canonical URL under Vitest.
    const dir = realpathSync(makeTempDir('rtla-loader-guard-'));
    const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0\n';
    writeFileSync(join(dir, 'react.sha'), pin);
    mkdirSync(join(dir, 'harness/adapter'), { recursive: true });
    mkdirSync(join(dir, 'harness/probes'), { recursive: true });
    cpSync(join(repoRoot, 'harness/package.json'), join(dir, 'harness/package.json'));
    cpSync(join(repoRoot, 'harness/load-react.mjs'), join(dir, 'harness/load-react.mjs'));
    cpSync(join(repoRoot, 'harness/adapter/load-react.mjs'), join(dir, 'harness/adapter/load-react.mjs'));
    cpSync(join(repoRoot, 'harness/probes/transform.mjs'), join(dir, 'harness/probes/transform.mjs'));
    cpSync(join(repoRoot, 'harness/probes/manifest.json'), join(dir, 'harness/probes/manifest.json'));

    const loaderMod = await import(pathToFileURL(join(dir, 'harness/adapter/load-react.mjs')).href);
    const shimMod = await import(pathToFileURL(join(dir, 'harness/load-react.mjs')).href);
    expect(shimMod.loadReact).toBe(loaderMod.loadReact);
    expect(shimMod.builtReactStampMessage).toBe(builtReactStampMessage);

    // Missing .react/built.sha throws the pnpm build react message (not raw ENOENT).
    expect(() => loaderMod.loadReact('main', 'production', () => ({}))).toThrow(builtReactStampMessage);
    expect(() => shimMod.loadReact('main', 'production', () => ({}))).toThrow(builtReactStampMessage);

    // Stale .react/built.sha throws the pnpm build react message.
    mkdirSync(join(dir, '.react'));
    writeFileSync(join(dir, '.react/built.sha'), '0'.repeat(40) + '\n');
    expect(() => loaderMod.loadReact('main', 'production', () => ({}))).toThrow(builtReactStampMessage);

    // Non-ENOENT filesystem error (directory at .react/built.sha) rethrows EISDIR.
    rmSync(join(dir, '.react/built.sha'));
    mkdirSync(join(dir, '.react/built.sha'));
    expect(() => loaderMod.loadReact('main', 'production', () => ({}))).toThrow(/EISDIR/);

    // Matching stamp loads the built React modules as before.
    rmSync(join(dir, '.react/built.sha'), { recursive: true });
    writeFileSync(join(dir, '.react/built.sha'), pin);
    const buildNodeModules = join(dir, '.react/source/build/node_modules');
    mkdirSync(join(buildNodeModules, 'react'), { recursive: true });
    mkdirSync(join(buildNodeModules, 'scheduler'), { recursive: true });
    mkdirSync(join(buildNodeModules, 'react-reconciler/cjs'), { recursive: true });
    writeFileSync(join(buildNodeModules, 'react/package.json'), '{"name":"react","version":"19.3.1"}\n');
    writeFileSync(join(buildNodeModules, 'react/index.js'), 'module.exports = { version: "19.3.1-main-stub" };\n');
    writeFileSync(join(buildNodeModules, 'scheduler/unstable_mock.js'), 'module.exports = { unstable_flushAll: () => {} };\n');
    writeFileSync(join(buildNodeModules, 'react-reconciler/constants.js'), 'module.exports = { ConcurrentRoot: 1 };\n');
    const manifest = JSON.parse(read(join(repoRoot, 'harness/probes/manifest.json')));
    const probeStubs = manifest
      .filter(entry => !entry.optional)
      .map(entry => `function ${entry.fn}(${(entry.args ?? []).join(', ')}) {}`)
      .join('\n');
    writeFileSync(
      join(buildNodeModules, 'react-reconciler/cjs/react-reconciler.production.js'),
      `const sched = require('scheduler');\n${probeStubs}\nfunction checkSample(getSnapshot, check) { if (!objectIs(getSnapshot(), check)) return !1; }\nmodule.exports = (config) => ({ config, sched });\n`,
    );

    const loaded = loaderMod.loadReact('main', 'production', (react, constants) => ({
      tag: react.version,
      rootType: constants.ConcurrentRoot,
    }));
    expect(loaded.react.version).toBe('19.3.1-main-stub');
    expect(loaded.constants.ConcurrentRoot).toBe(1);
    expect(loaded.reconciler.config).toEqual({ tag: '19.3.1-main-stub', rootType: 1 });
    expect(loaded.reconciler.sched).toBe(loaded.scheduler);
  });

  test('replay.mjs, replayJsonSync, and pnpm check libraries print one line with no stack trace when .react is missing', () => {
    if (existsSync(join(repoRoot, '.react/built.sha'))) return;

    // 1. Direct invocation of tree/l5/library-contracts/replay.mjs prints one line, no stack trace.
    const replayScript = join(repoRoot, 'tree/l5/library-contracts/replay.mjs');
    const direct = spawnSync(process.execPath, [replayScript, 'development', 'mutation', 'selectors', 'batched'], {
      cwd: repoRoot, encoding: 'utf8',
    });
    expect(direct.status).toBe(1);
    expect(direct.stdout).toBe('');
    expect(direct.stderr).toBe(`${builtReactStampMessage}\n`);

    // 2. Child run through replayJsonSync inside withScratch prints one line, no stack trace, and cleans scratch.
    const hostReplayHref = pathToFileURL(join(repoRoot, 'kit/host-replay.mjs')).href;
    const loaderHref = pathToFileURL(join(repoRoot, 'harness/adapter/load-react.mjs')).href;
    const scratchMarker = join(makeTempDir('rtla-replay-marker-'), 'scratch-path.txt');
    const unguardedChild = join(makeTempDir('rtla-unguarded-child-'), 'child.mjs');
    writeFileSync(
      unguardedChild,
      `import { loadReact } from ${JSON.stringify(loaderHref)};\nloadReact('main', 'production', () => ({}));\n`,
    );
    for (const childPath of [replayScript, unguardedChild]) {
      const childArgs = childPath === replayScript ? ['development', 'mutation', 'selectors', 'batched'] : [];
      const viaReplay = spawnSync(
        process.execPath,
        [
          '--input-type=module', '-e',
          `import { writeFileSync } from 'node:fs';
           import { replayJsonSync, withScratch } from ${JSON.stringify(hostReplayHref)};
           withScratch('rtla-guard-scratch-', dir => {
             writeFileSync(${JSON.stringify(scratchMarker)}, dir);
             replayJsonSync(${JSON.stringify(childPath)}, ${JSON.stringify(childArgs)});
           });`,
        ],
        { cwd: repoRoot, encoding: 'utf8' },
      );
      expect(viaReplay.status).toBe(1);
      expect(viaReplay.stdout).toBe('');
      expect(viaReplay.stderr).toBe(`${builtReactStampMessage}\n`);
      expect(existsSync(read(scratchMarker))).toBe(false);
    }

    // 3. pnpm check libraries (via scripts/check/run.mjs) prints one error line naming pnpm build react, no stack trace, exits non-zero.
    const libraries = spawnSync(process.execPath, [join(repoRoot, 'scripts/check/run.mjs'), 'libraries'], {
      cwd: repoRoot, encoding: 'utf8', timeout: 30000,
    });
    expect(libraries.status).toBe(1);
    expect(libraries.stderr).toBe(`${builtReactStampMessage}\n`);
    expect(libraries.stderr.trim().split('\n')).toHaveLength(1);
    expect(libraries.stderr).toContain('pnpm build react');
    expect(libraries.stdout).not.toMatch(/\bat\s+\S+\s+\(/);
    expect(libraries.stderr).not.toMatch(/\bat\s+\S+\s+\(/);
  }, 40000);
});

describe('limited renderer and transport interfaces', () => {
  for (const [module, ids] of Object.entries({
    DOMHostContract: ['settledDOMContainer'],
    DOMDispatchContract: ['suppliedDispatchPath'],
    DOMEventPriorityContract: ['isolatedDOMRequest'],
    FizzStreamContract: ['logicalNodeStream'],
    FabricSurfaceContract: ['directSurfaceChildren'],
    FlightTransportContract: ['flightIndependentStrings', 'flightRowDelivery', 'flightDemandProgress'],
  })) {
    test(module + ' requires the scope on every relation and rejects private helpers', () => {
      const file = join(makeTempDir('rtla-projection-'), 'Projection.tla');
      const audit = (op, declaredPremises) => {
        writeFileSync(file, [
          '---- MODULE Projection ----', 'Bound == INSTANCE ' + module,
          'Sample == Bound!' + op, '====',
        ].join('\n'));
        return auditPublicBoundary([file], { declaredPremises });
      };
      for (const op of contracts[module][1]) {
        expect(audit(op).requiredPremises.map(row => row.id)).toEqual(ids);
        expect(audit(op, ids).requiredPremises).toEqual([]);
      }
      expect(() => audit('Private', ids)).toThrow('Non-public relation');
    });
  }
});
