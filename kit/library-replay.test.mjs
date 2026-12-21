import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { makeHost } from '../harness/host.mjs';
import { loadReact, release } from '../harness/load-react.mjs';
import { checkModule } from '../src/checker/checker.mjs';
import { consumerVerdict } from '../src/checker/check-report.mjs';
import { moduleIndex, moduleLibraries } from '../src/checker/specs.mjs';
import { library, tree } from '../src/contracts/public-contracts.mjs';
import { captureReleaseTrace } from './release-capture.mjs';
import { reactTlaRevision, replayLibraryTrace, replayWordTrace } from './host-replay.mjs';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const checkout = existsSync(join(repoRoot, '.git'));
const headRevision = checkout
  ? execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim()
  : readFileSync(join(repoRoot, 'react-tla.sha'), 'utf8').trim();
const modules = moduleIndex(tree);
const selectorConfig = join(library, 'SelectorStoreTrace.trace.cfg');
const resolveLibraries = file => moduleLibraries(tree, modules, file);

// Matches the 17-row SelectorStore trace documented in LLP 0329 and tree/l5/library-contracts/replay.mjs.
const selectorStoreTrace = [
  { kind: 'frame', selected: [0, 0] },
  { kind: 'write', value: 1 },
  { kind: 'frame', selected: [1, 0] },
  { kind: 'drained', selected: [1, 0] },
  { kind: 'write', value: 3 },
  { kind: 'frame', selected: [1, 1] },
  { kind: 'drained', selected: [1, 1] },
  { kind: 'write', value: 2 },
  { kind: 'write', value: 0 },
  { kind: 'frame', selected: [0, 0] },
  { kind: 'drained', selected: [0, 0] },
  { kind: 'write', value: 0 },
  { kind: 'drained', selected: [0, 0] },
  { kind: 'write', value: 3 },
  { kind: 'write', value: 2 },
  { kind: 'frame', selected: [0, 1] },
  { kind: 'drained', selected: [0, 1] },
];

const tempDirs = [];
function makeTempDir(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length) rmSync(tempDirs.pop(), { recursive: true, force: true });
});

async function makeTempHostReplay(dir, manifest) {
  mkdirSync(join(dir, 'kit'), { recursive: true });
  mkdirSync(join(dir, 'harness'), { recursive: true });
  cpSync(join(repoRoot, 'src/contracts/module-code.mjs'), join(dir, 'src/contracts/module-code.mjs'));
  cpSync(join(repoRoot, 'kit/host-replay.mjs'), join(dir, 'kit/host-replay.mjs'));
  cpSync(join(repoRoot, 'kit/replay-validation.mjs'), join(dir, 'kit/replay-validation.mjs'));
  for (const path of ['src/composition/joint-profiles.mjs', 'src/checker/parse-config.mjs', 'src/checker/evidence.mjs', 'kit/release-capture.mjs', 'kit/trace-tags.mjs', 'harness/package.json', 'harness/adapter', 'harness/probes']) {
    cpSync(join(repoRoot, path), join(dir, path), { recursive: true });
  }
  const grader = new URL('../src/checker/check-report.mjs', import.meta.url);
  writeFileSync(join(dir, 'src/checker/check-report.mjs'), 'export {completeLibraryAcceptance} from ' + JSON.stringify(grader.href));
  if (manifest !== undefined) {
    writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest) + '\n');
  }
  return import(pathToFileURL(join(dir, 'kit/host-replay.mjs')).href);
}

function initTempGitRepo(dir) {
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 'Test',
    GIT_AUTHOR_EMAIL: 'test@example.com',
    GIT_COMMITTER_NAME: 'Test',
    GIT_COMMITTER_EMAIL: 'test@example.com',
  };
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  execFileSync('git', ['init', '-q'], { cwd: dir, env });
  execFileSync('git', ['add', '.'], { cwd: dir, env });
  execFileSync('git', ['commit', '-q', '-m', 'init'], { cwd: dir, env });
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, env, encoding: 'utf8' }).trim();
}

async function captureSelectorStoreRelease() {
  let host;
  const { react, reconciler, constants, scheduler } = loadReact('release', 'production', (api, config) => {
    host = makeHost(api, config, () => {}, 'mutation');
    return host.config;
  });
  const h = react.createElement;
  const raise = error => { throw error; };
  const root = reconciler.createContainer(
    host.container, constants.ConcurrentRoot, null, false, null, '',
    raise, raise, raise, () => {}, null,
  );
  const rows = [];
  async function drain() {
    for (let round = 0; round < 4; round += 1) {
      await Promise.resolve();
      host.drainMicrotasks();
      scheduler.unstable_flushAllWithoutAsserting();
      host.drainMicrotasks();
    }
    expect(scheduler.unstable_hasPendingWork()).toBe(false);
  }
  let state = Object.freeze({ low: 0, high: 0 });
  const subscriptions = new Set();
  const subscribe = listener => {
    subscriptions.add(listener);
    return () => subscriptions.delete(listener);
  };
  const readLow = () => state.low;
  const readHigh = () => state.high;
  function Reader({ read }) {
    return h('selected', { value: react.useSyncExternalStore(subscribe, read) });
  }
  const readView = () => host.container.children.map(child => child.props.value);
  host.setCommitObserver(stage => {
    if (stage === 'publish') rows.push({ kind: 'frame', selected: readView() });
  });
  reconciler.updateContainer(
    h(react.Fragment, null, h(Reader, { read: readLow }), h(Reader, { read: readHigh })),
    root, null, null,
  );
  await drain();
  for (const batch of [[1], [3], [2, 0], [0], [3, 2]]) {
    for (const value of batch) {
      rows.push({ kind: 'write', value });
      state = Object.freeze({ low: value % 2, high: Math.floor(value / 2) });
      for (const listener of [...subscriptions]) listener();
    }
    await drain();
    rows.push({ kind: 'drained', selected: readView() });
  }
  return { reactVersion: react.version, rows };
}

function replaySelector(overrides = {}, helper = replayLibraryTrace) {
  return helper({
    model: 'SelectorStoreTrace',
    config: selectorConfig,
    rows: selectorStoreTrace,
    checkModule,
    libraries: resolveLibraries,
    reactVersion: release.react,
    ...overrides,
  });
}

describe('library replay helper', () => {
  test('library replay recognizes only the unchanged frozen capture', () => {
    const capture = captureReleaseTrace({
      component: React => React.createElement('count', { value: 0 }),
      read: ([node]) => ({ selected: [node.props.value, 0] }),
    });
    const { rows } = capture;
    expect(() => rows.pop()).toThrow(TypeError);
    expect(() => { rows[0].kind = 'write'; }).toThrow(TypeError);
    expect(() => { rows[0].selected[0] = 1; }).toThrow(TypeError);
    const result = replaySelector(capture);
    expect(result.accepted, result.reason).toBe(true);
    expect(result.traceOrigin).toBe('captured in this process');
    expect(result.claim.caveats).not.toContain('trace origin not verified');
    // Only grading the evidence field here, without a separate consumer model.
    const grade = replay => consumerVerdict({ skipBoundaryAudit: true, replay }).claim;
    expect(grade(result).traceOrigin).toBe('captured in this process');
    expect(grade({ ...result }).traceOrigin).toBe('supplied by caller');
    const copy = replaySelector({ rows: structuredClone(rows) });
    expect(copy.accepted, copy.reason).toBe(true);
    expect(copy.traceOrigin).toBe('supplied by caller');
    expect(copy.claim.caveats).toContain('trace origin not verified');
  });

  test('accepts the live release SelectorStore trace ending in a drained row and records React version and react-tla revision', async () => {
    const { reactVersion, rows } = await captureSelectorStoreRelease();
    expect(reactVersion).toBe(release.react);
    expect(rows).toEqual(selectorStoreTrace);

    const result = replaySelector({ rows, reactVersion });
    expect(result).toMatchObject({
      accepted: true,
      traceOrigin: 'supplied by caller',
      claim: {
        evidence: 'real trace replay', traceOrigin: 'supplied by caller',
        caveats: ['premises not applicable: trace replay', 'trace origin not verified'],
      },
      rows: 17,
      lastKind: 'drained',
      drainedCount: 5,
      reactVersion: release.react,
      expectedReactVersion: release.react,
      reactTlaRevision: headRevision,
      states: { generated: 18, distinct: 18 },
      status: 0,
    });
    expect(result.output).toContain('No error has been found');
    // This checks replay evidence alone, without a consumer model.
    const { claim } = consumerVerdict({ skipBoundaryAudit: true, replay: result });
    expect(claim.evidence).toBe('model + real trace replay');
    expect(claim.traceOrigin).toBe('supplied by caller');
    expect(claim.caveats).toContain('trace origin not verified');
  });

  test('rejects undrained last rows even if drainedKind is passed, plus empty/sparse/inherited/non-enumerable rows', () => {
    let called = 0;
    const spyChecker = (...args) => {
      called += 1;
      return checkModule(...args);
    };

    const empty = replaySelector({ rows: [], checkModule: spyChecker });
    expect(empty.accepted).toBe(false);
    expect(empty.reason).toMatch(/non-empty array/);
    expect(empty.reactVersion).toBe(release.react);
    expect(empty.reactTlaRevision).toBe(headRevision);

    // Legal prefix that SelectorStoreTrace.tla itself would accept without the drained-row check.
    const writePrefix = replaySelector({ rows: selectorStoreTrace.slice(0, 2), checkModule: spyChecker });
    expect(writePrefix.accepted).toBe(false);
    expect(writePrefix.lastKind).toBe('write');
    expect(writePrefix.reason).toMatch(/must end with a "drained" row/);

    // Passing drainedKind: 'write' or 'frame' must NOT let an undrained last row pass.
    const forcedWrite = replaySelector({ rows: selectorStoreTrace.slice(0, 2), drainedKind: 'write', checkModule: spyChecker });
    expect(forcedWrite.accepted).toBe(false);
    expect(forcedWrite.reason).toMatch(/must end with a "drained" row/);

    const forcedFrame = replaySelector({ rows: selectorStoreTrace.slice(0, -1), drainedKind: 'frame', checkModule: spyChecker });
    expect(forcedFrame.accepted).toBe(false);
    expect(forcedFrame.lastKind).toBe('frame');
    expect(forcedFrame.drainedCount).toBe(4);

    // Earlier drained row followed by an undrained write.
    const trailingWrite = replaySelector({ rows: selectorStoreTrace.slice(0, 5), checkModule: spyChecker });
    expect(trailingWrite.accepted).toBe(false);
    expect(trailingWrite.lastKind).toBe('write');
    expect(trailingWrite.drainedCount).toBe(1);

    // Inherited prototype kind and non-enumerable own kind must both be rejected before running TLC.
    const protoRow = Object.create({ kind: 'drained' });
    protoRow.selected = [0, 0];
    expect(replaySelector({ rows: [protoRow], checkModule: spyChecker }).accepted).toBe(false);

    const nonEnumRow = { selected: [0, 0] };
    Object.defineProperty(nonEnumRow, 'kind', { value: 'drained', enumerable: false });
    expect(replaySelector({ rows: [nonEnumRow], checkModule: spyChecker }).accepted).toBe(false);

    // Sparse array with a hole before a drained row.
    const sparse = [];
    sparse[1] = { kind: 'drained', selected: [0, 0] };
    expect(replaySelector({ rows: sparse, checkModule: spyChecker }).accepted).toBe(false);

    expect(called).toBe(0);
  });

  test('a state-rich explorer cannot replace the word binding or replay obligation', () => {
    const rows = [{kind: 'write', value: 3}, {kind: 'drained', selected: [0, 0]}];
    const explorer = {model: 'SelectorStore', config: join(library, 'SelectorStore.cfg')};
    expect(replaySelector({...explorer, rows})).toMatchObject({
      accepted: false, reason: expect.stringContaining('trace configuration'),
    });
    const config = join(makeTempDir('rtla-replay-'), 'Profile.cfg');
    const text = readFileSync(selectorConfig, 'utf8');
    for (const wrong of [
      text.replace('Word <- Witness', 'Word <- Other \\* Word <- Witness'),
      text.replace('SPECIFICATION TraceSpec', 'SPECIFICATION Spec'),
      text.replace('INVARIANT ReplaySelectors', 'INVARIANT FreshSelection (* ReplaySelectors *)'),
    ]) {
      writeFileSync(config, wrong);
      expect(replaySelector({config})).toMatchObject({accepted: false, reason: expect.stringContaining('trace configuration')});
    }
    writeFileSync(config, text.replace('Word <- Witness', 'Word <- Recorded'));
    expect(replaySelector({config, witnessName: 'Recorded'}).accepted).toBe(true);
  });

  test('a library profile cannot pad a skipped row with internal work', () => {
    const dir = makeTempDir('rtla-path-');
    const config = join(dir, 'Padded.cfg');
    writeFileSync(config, 'SPECIFICATION TraceSpec\nCONSTANT Word <- Witness\nINVARIANT Bound\nCHECK_DEADLOCK FALSE\n');
    writeFileSync(join(dir, 'Padded.tla'), [
      '---- MODULE Padded ----',
      'EXTENDS Naturals, Sequences',
      'CONSTANT Word',
      'VARIABLES cursor, position',
      'Init == cursor = 0 /\\ position = 0',
      'Next == /\\ position < Len(Word) /\\ position\' = position + 1',
      '        /\\ cursor\' = IF position = 0 THEN 0 ELSE 2',
      'TraceSpec == Init /\\ [][Next]_<<cursor, position>>',
      'Bound == cursor <= Len(Word)',
      '====',
    ].join('\n'));
    const rows = [{kind: 'frame'}, {kind: 'drained'}];
    expect(replaySelector({model: 'Padded', config, rows, libraries: [dir]})).toMatchObject({
      accepted: false, states: {distinct: 3}, reason: 'Incomplete library replay cursor path',
    });
  });

  test('the cursor witness cannot switch imported modules or drop a replay check', () => {
    const dir = makeTempDir('rtla-profile-');
    const config = join(dir, 'Counter.cfg');
    writeFileSync(config, 'SPECIFICATION TraceSpec\nCONSTANT Word <- Witness\nINVARIANT Bound\nCHECK_DEADLOCK FALSE\n');
    const setCursor = expression => writeFileSync(join(dir, 'Counter.tla'), [
      '---- MODULE Counter ----',
      'EXTENDS Naturals, Sequences',
      'CONSTANT Word',
      'VARIABLES cursor, position',
      'Init == cursor = 0 /\\ position = 0',
      "Next == position < Len(Word) /\\ position' = position + 1 /\\ cursor' = " + expression,
      'TraceSpec == Init /\\ [][Next]_<<cursor, position>>',
      'Bound == cursor <= Len(Word)',
      '====',
    ].join('\n'));
    const options = {model: 'Counter', config, rows: [{kind: 'frame'}, {kind: 'drained'}], libraries: [dir]};
    setCursor('cursor + 1');
    expect(replaySelector(options).accepted).toBe(true);
    for (const change of ['dependency', 'config']) {
      setCursor(change === 'dependency' ? '0' : 'cursor + 1');
      const statuses = [];
      const replay = replaySelector({...options, checkModule(...args) {
        if (statuses.length) {
          if (change === 'dependency') setCursor('cursor + 1');
          else writeFileSync(args[1], readFileSync(args[1], 'utf8').replace('INVARIANT Bound', ''));
        }
        const run = checkModule(...args);
        statuses.push(run.status);
        return run;
      }});
      expect(statuses).toEqual([0, 12]);
      expect(replay).toMatchObject({accepted: false, reason: expect.stringContaining('staged replay profile')});
    }
  });

  test('a batched return may show pending until the home route completes', () => {
    const rows = JSON.parse(execFileSync(process.execPath, [
      join(library, 'replay.mjs'), 'production', 'mutation', 'router', 'batched-return', 'release',
    ]));
    const options = {model: 'CacheRouterTrace', config: join(library, 'CacheRouterTrace.trace.cfg'), rows};
    const replay = replaySelector(options);
    expect(replay.accepted, replay.reason).toBe(true);
    const frames = rows.filter(row => row.kind === 'frame');
    expect(frames.map(row => row.screen.pending)).toEqual([false, true, false]);
    rows.splice(-1, 0, ...structuredClone(frames.slice(1)));
    expect(replaySelector(options)).toMatchObject({accepted: false, status: 12});
  });

  test('the router fixture must reach its drain and retain the configured replay check', () => {
    const screen = {view: 'content', route: 1, value: 11, pending: false};
    const rows = [{kind: 'frame', screen}, {kind: 'drained', screen}];
    const options = {model: 'CacheRouterTrace', config: join(library, 'CacheRouterTrace.trace.cfg'), rows};
    const replay = replaySelector(options);
    expect(replay.accepted, replay.reason).toBe(true);
    expect(replay.acceptance.status).toBe(12);
    expect(replaySelector({...options, rows: [rows[0], {kind: 'drained', screen: {...screen, value: 12}}]}).accepted).toBe(false);
    const config = join(makeTempDir('rtla-replay-'), 'Profile.cfg');
    writeFileSync(config, readFileSync(options.config, 'utf8').replace('ReplayRouter', 'LatestAtReveal'));
    expect(replaySelector({...options, config}).accepted).toBe(false);
  });

  test('rejects SelectorStore invariant violations (stale drain and stale repeated frame)', () => {
    const staleDrain = structuredClone(selectorStoreTrace);
    staleDrain.find(row => row.kind === 'drained').selected = [0, 0];
    const staleDrainResult = replaySelector({ rows: staleDrain });
    expect(staleDrainResult).toMatchObject({
      accepted: false,
      status: 12,
      reactVersion: release.react,
      reactTlaRevision: headRevision,
    });
    expect(staleDrainResult.reason).toContain('Invariant ReplaySelectors is violated');

    const staleFrame = structuredClone(selectorStoreTrace);
    const writeIndex = staleFrame.findIndex(row => row.kind === 'write');
    staleFrame.splice(writeIndex + 1, 0, structuredClone(staleFrame[0]));
    const staleFrameResult = replaySelector({ rows: staleFrame });
    expect(staleFrameResult).toMatchObject({
      accepted: false,
      status: 12,
      reactVersion: release.react,
      reactTlaRevision: headRevision,
    });
    expect(staleFrameResult.reason).toContain('Invariant ReplaySelectors is violated');
  });

  test('rejects missing, padded, or different React versions even if expectedReactVersion is passed', () => {
    let called = 0;
    const spyChecker = (...args) => {
      called += 1;
      return checkModule(...args);
    };

    const different = replaySelector({ reactVersion: '18.3.1', checkModule: spyChecker });
    expect(different).toMatchObject({
      accepted: false,
      reactVersion: '18.3.1',
      expectedReactVersion: release.react,
      reactTlaRevision: headRevision,
    });
    expect(different.reason).toContain('Unexpected React version 18.3.1');

    // Passing expectedReactVersion must NOT allow a different loaded React version to pass.
    const overrideAttempt = replaySelector({
      reactVersion: '18.3.1',
      expectedReactVersion: '18.3.1',
      checkModule: spyChecker,
    });
    expect(overrideAttempt).toMatchObject({
      accepted: false,
      reactVersion: '18.3.1',
      expectedReactVersion: release.react,
      reactTlaRevision: headRevision,
    });
    expect(overrideAttempt.reason).toContain(`expected ${release.react}`);

    const missing = replaySelector({ reactVersion: undefined, checkModule: spyChecker });
    expect(missing).toMatchObject({
      accepted: false,
      reactVersion: null,
      expectedReactVersion: release.react,
      reactTlaRevision: headRevision,
    });
    expect(missing.reason).toContain('Missing loaded React version');

    const padded = replaySelector({ reactVersion: ` ${release.react} `, checkModule: spyChecker });
    expect(padded.accepted).toBe(false);
    expect(padded.reactVersion).toBeNull();

    expect(called).toBe(0);
  });

  test('reactTlaRevision requires clean 40-hex SHA, ignores semver/short gitHead/outer git/dirty checkouts/other roots', async () => {
    expect(reactTlaRevision()).toBe(headRevision);

    // Passing root to another git checkout must not stamp that repo's HEAD.
    const otherRepo = makeTempDir('rtla-other-git-');
    await makeTempHostReplay(otherRepo, { name: 'other', private: true });
    const otherHead = initTempGitRepo(otherRepo);
    expect(otherHead).not.toBe(headRevision);
    expect(reactTlaRevision(otherRepo)).toBe(headRevision);
    const spoofedRoot = replaySelector({
      root: otherRepo,
      reactTlaRevision: otherHead,
      checkModule: () => { throw new Error('should not run'); },
    });
    expect(spoofedRoot.accepted).toBe(false);
    expect(spoofedRoot.reason).toContain('react-tla revision mismatch');

    // Dirty git checkout must return null and reject replay even with an explicit 40-hex SHA.
    const dirtyRepo = makeTempDir('rtla-dirty-git-');
    const dirtyMod = await makeTempHostReplay(dirtyRepo, { name: '@0no-co/react-tla', private: true });
    const dirtyHead = initTempGitRepo(dirtyRepo);
    expect(dirtyMod.reactTlaRevision()).toBe(dirtyHead);
    writeFileSync(join(dirtyRepo, 'untracked.txt'), 'dirty\n');
    expect(dirtyMod.reactTlaRevision()).toBeNull();
    const dirtyNoExplicit = replaySelector({ checkModule: () => { throw new Error('should not run'); } }, dirtyMod.replayLibraryTrace);
    expect(dirtyNoExplicit).toMatchObject({ accepted: false, reactTlaRevision: null });
    expect(dirtyNoExplicit.reason).toContain('uncommitted changes');
    const dirtyWithExplicit = replaySelector({
      reactTlaRevision: dirtyHead,
      checkModule: () => { throw new Error('should not run'); },
    }, dirtyMod.replayLibraryTrace);
    expect(dirtyWithExplicit).toMatchObject({ accepted: false, reactTlaRevision: null });
    expect(dirtyWithExplicit.reason).toContain('uncommitted changes');

    // Unpacked archive nested inside an outer git repo with semver version: no outer climb, no semver stamp.
    const outer = makeTempDir('rtla-outer-git-');
    mkdirSync(join(outer, '.git'));
    const semverArchive = join(outer, 'node_modules/@0no-co/react-tla');
    const semverMod = await makeTempHostReplay(semverArchive, { name: '@0no-co/react-tla', private: true, version: '1.2.3' });
    expect(semverMod.reactTlaRevision()).toBeNull();
    expect(replaySelector({ checkModule: () => { throw new Error('should not run'); } }, semverMod.replayLibraryTrace))
      .toMatchObject({ accepted: false, reactTlaRevision: null });

    // Non-40-hex explicit strings must be rejected even when detection returns null.
    for (const badRev of ['not-a-revision', 'deadbeef', '1.2.3', 'A'.repeat(40), ' ' + 'a'.repeat(40)]) {
      const rejected = replaySelector({
        reactTlaRevision: badRev,
        checkModule: () => { throw new Error('should not run'); },
      }, semverMod.replayLibraryTrace);
      expect(rejected.accepted, badRev).toBe(false);
      expect(rejected.reason).toContain('40-character lowercase hex');
    }

    // Valid explicit 40-hex archive pin passes when .git is absent and package.json has no gitHead.
    const explicitRev = 'a'.repeat(40);
    expect(replaySelector({ reactTlaRevision: explicitRev }, semverMod.replayLibraryTrace)).toMatchObject({
      accepted: true,
      reactVersion: release.react,
      reactTlaRevision: explicitRev,
      states: { generated: 18, distinct: 18 },
    });

    // Short gitHead in package.json is rejected.
    const shortHeadArchive = makeTempDir('rtla-short-githead-');
    const shortMod = await makeTempHostReplay(shortHeadArchive, { name: '@0no-co/react-tla', private: true, gitHead: 'deadbeef', version: '1.2.3' });
    expect(shortMod.reactTlaRevision()).toBeNull();

    // Valid 40-hex gitHead in package.json is accepted and mismatching explicit SHA is rejected.
    const validHead = 'c'.repeat(40);
    const gitHeadArchive = makeTempDir('rtla-valid-githead-');
    const gitHeadMod = await makeTempHostReplay(gitHeadArchive, { name: '@0no-co/react-tla', private: true, gitHead: validHead });
    expect(gitHeadMod.reactTlaRevision()).toBe(validHead);
    expect(replaySelector({}, gitHeadMod.replayLibraryTrace)).toMatchObject({
      accepted: true,
      reactTlaRevision: validHead,
    });
    const gitHeadMismatch = replaySelector({
      reactTlaRevision: 'd'.repeat(40),
      checkModule: () => { throw new Error('should not run'); },
    }, gitHeadMod.replayLibraryTrace);
    expect(gitHeadMismatch.accepted).toBe(false);
    expect(gitHeadMismatch.reason).toContain('react-tla revision mismatch');
  });

  test.skipIf(!checkout)('git archive stamps the extracted react-tla revision with HEAD', () => {
    const dir = makeTempDir('rtla-archive-');
    const archive = execFileSync('git', ['archive', 'HEAD', 'react-tla.sha'], { cwd: repoRoot });
    execFileSync('tar', ['-xf', '-'], { cwd: dir, input: archive });
    expect(readFileSync(join(dir, 'react-tla.sha'), 'utf8').trim()).toBe(headRevision);
  });

  test('uses a valid archive stamp only when neither a checkout nor a valid gitHead is available', async () => {
    const dir = makeTempDir('rtla-stamp-');
    const archive = await makeTempHostReplay(dir, { gitHead: 'deadbeef' });
    const stamp = join(dir, 'react-tla.sha');
    const revision = 'a'.repeat(40);
    for (const invalid of ['$Format:%H$', 'deadbeef', 'z'.repeat(40), ' ' + revision, revision + '0']) {
      writeFileSync(stamp, invalid + '\n');
      expect(archive.reactTlaRevision(), invalid).toBeNull();
    }
    writeFileSync(stamp, revision + '\n');
    expect(archive.reactTlaRevision()).toBe(revision);
    expect(replaySelector({}, archive.replayLibraryTrace)).toMatchObject({ accepted: true, reactTlaRevision: revision });

    const gitHead = 'b'.repeat(40);
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ gitHead }));
    expect(archive.reactTlaRevision()).toBe(gitHead);
    const head = initTempGitRepo(dir);
    expect(archive.reactTlaRevision()).toBe(head);
    writeFileSync(stamp, head + '\n');
    expect(archive.reactTlaRevision()).toBeNull();
  });

  test('rejects unanchored/malformed trailing counts, non-canonical tokens, leading-space Error:, and vacuous runs', () => {
    let seenScratch;
    const makeStub = output => (_file, _cfg, scratch) => {
      seenScratch = scratch;
      return { status: 0, output };
    };

    const drained = '18 states generated, 18 distinct states found, 0 states left on queue.';
    const badOutputs = [
      ['earlier zero then undrained', [
        'Model checking completed. No error has been found.',
        drained,
        '19 states generated, 19 distinct states found, 1 states left on queue.',
        'Finished in 00s',
      ]],
      ['earlier zero then leading-space counts', [
        'Model checking completed. No error has been found.',
        drained,
        ' ' + drained,
        'Finished in 00s',
      ]],
      ['earlier zero then Progress-prefixed counts', [
        'Model checking completed. No error has been found.',
        drained,
        'Progress(3): 19 states generated, 19 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ]],
      ['earlier zero then no-period omitted queue clause', [
        'Model checking completed. No error has been found.',
        drained,
        '18 states generated, 18 distinct states found',
        'Finished in 00s',
      ]],
      ['earlier zero then period omitted queue clause', [
        'Model checking completed. No error has been found.',
        drained,
        '18 states generated, 18 distinct states found.',
        'Finished in 00s',
      ]],
      ['earlier zero then doubled space before queue token', [
        'Model checking completed. No error has been found.',
        drained,
        '18 states generated, 18 distinct states found,  0 states left on queue.',
        'Finished in 00s',
      ]],
      ['trailing text after drained counts', [
        'Model checking completed. No error has been found.',
        drained + ' extra',
        'Finished in 00s',
      ]],
      ['non-canonical 0,000 queue token', [
        'Model checking completed. No error has been found.',
        '18 states generated, 18 distinct states found, 0,000 states left on queue.',
        'Finished in 00s',
      ]],
      ['non-canonical 00 queue token', [
        'Model checking completed. No error has been found.',
        '18 states generated, 18 distinct states found, 00 states left on queue.',
        'Finished in 00s',
      ]],
      ['comma-only queue token', [
        'Model checking completed. No error has been found.',
        '18 states generated, 18 distinct states found, , states left on queue.',
        'Finished in 00s',
      ]],
      ['leading-space Error line', [
        'Model checking completed. No error has been found.',
        ' Error: Invariant ReplaySelectors is violated.',
        drained,
        'Finished in 00s',
      ]],
      ['vacuous short run', [
        'Model checking completed. No error has been found.',
        '10 states generated, 10 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ]],
    ];

    for (const [label, lines] of badOutputs) {
      const result = replaySelector({ checkModule: makeStub(lines.join('\n')) });
      expect(result.accepted, label).toBe(false);
      expect(existsSync(seenScratch)).toBe(false);
    }

    // Valid comma-formatted counts reach the independent cursor check.
    const commaFormatted = [
      'Model checking completed. No error has been found.',
      '1,000 states generated, 1,000 distinct states found, 0 states left on queue.',
      'Finished in 00s',
    ].join('\n');
    expect(replaySelector({ checkModule: makeStub(commaFormatted) })).toMatchObject({
      accepted: false, reason: 'Incomplete library replay cursor path',
      states: { generated: 1000, distinct: 1000 },
    });
  });
});

describe('replayWordTrace consumer helper', () => {
  const suspenseContract = readFileSync(join(repoRoot, 'public/contracts/SuspenseContract.tla'), 'utf8');
  const goodRows = [
    { kind: 'settle' },
    { kind: 'reveal', view: 'content', identity: 1 },
    { kind: 'drained', view: 'content', identity: 1 },
  ];
  const tamperedRows = [
    { kind: 'reveal', view: 'content', identity: 1 },
    { kind: 'settle' },
    { kind: 'drained', view: 'content', identity: 1 },
  ];
  const revealGuard = 'Boundary!ShowContent(screen, [view |-> row.view, identity |-> row.identity], ready, 1)';
  const safetyConfig = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT RevealRequiresReady\n';
  const acceptConfig = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT NeverAccepted\n';

  function renderReveal(word, guard = revealGuard) {
    return [
      '---- MODULE RevealTrace ----',
      'EXTENDS Naturals, Sequences',
      'VARIABLES cursor, ready, screen',
      'Boundary == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- screen',
      `Word == ${word}`,
      'Init == cursor = 1 /\\ ready = FALSE /\\ screen = [view |-> "fallback", identity |-> 1]',
      'Step(row) ==',
      '  CASE row.kind = "settle" -> ready\' = TRUE /\\ UNCHANGED screen',
      `    [] row.kind = "reveal" -> ${guard} /\\ screen' = [view |-> row.view, identity |-> row.identity] /\\ UNCHANGED ready`,
      '    [] row.kind = "drained" -> ready /\\ screen = [view |-> row.view, identity |-> row.identity] /\\ UNCHANGED <<ready, screen>>',
      'Next == cursor <= Len(Word) /\\ Step(Word[cursor]) /\\ cursor\' = cursor + 1',
      'Spec == Init /\\ [][Next]_<<cursor, ready, screen>>',
      'RevealRequiresReady == screen.view = "content" => ready',
      'NeverAccepted == cursor <= Len(Word)',
      '====',
      '',
    ].join('\n');
  }

  function runWord(overrides = {}, helper = replayWordTrace) {
    return helper({
      model: 'RevealTrace',
      renderModule: word => renderReveal(word),
      safetyConfig,
      acceptConfig,
      properties: ['RevealRequiresReady'],
      faults: { RevealRequiresReady: (_word, tampered) => renderReveal(tampered, 'TRUE') },
      rows: goodRows,
      tamperedRows,
      modules: { 'SuspenseContract.tla': suspenseContract },
      checkModule,
      reactVersion: release.react,
      ...overrides,
    });
  }

  test('accepts a valid word trace, rejects tampered word, and grades through consumerVerdict', () => {
    const result = runWord();
    expect(result).toMatchObject({
      accepted: true,
      rows: 3,
      lastKind: 'drained',
      drainedCount: 1,
      reactVersion: release.react,
      loadedReactVersion: release.react,
      expectedReactVersion: release.react,
      versionMatch: true,
      reactTlaRevision: headRevision,
      states: { generated: 4, distinct: 4 },
      rejectedTampered: true,
      claim: {
        evidence: 'real trace replay',
        verdict: 'checked at bounds',
        kind: 'safety',
        states: { generated: 4, distinct: 4 },
      },
    });
    expect(result.claim.caveats).toContain('premises not applicable: trace replay');
    expect(result.claim.caveats).not.toContain('model only');
    expect(result.verdict.claim).toEqual(result.claim);
    expect(result.verdict.claim.caveats).not.toContain('boundary not audited');
    expect(result.verdict.pass).toBe(true);
    expect(result.verdict.verdict).toBe('checked at bounds');
    expect(result.verdict.witnesses).toEqual([{ property: 'NeverAccepted', status: 12, states: 4 }]);
  });

  test('a full pristine search cannot hide accepting the word before its final drain', () => {
    const early = runWord({renderModule: word => renderReveal(word).replace(
      'NeverAccepted == cursor <= Len(Word)', 'NeverAccepted == cursor < Len(Word)')});
    expect(early.states.distinct).toBe(4);
    expect(early.verdict.witnesses[0].states).toBe(3);
    expect(early.accepted).toBe(false);
    expect(early.reason).toContain('Incomplete acceptance trace');
  });

  test('internal work cannot substitute for a missing drain or a skipped cursor value', () => {
    const delayed = word => renderReveal(word)
      .replace('VARIABLES cursor', 'VARIABLES started, cursor')
      .replace('Init == cursor', 'Init == started = FALSE /\\ cursor')
      .replace('Next == cursor', 'Next == IF ~started THEN started\' = TRUE /\\ UNCHANGED <<cursor, ready, screen>> ELSE UNCHANGED started /\\ cursor')
      .replace('<<cursor, ready, screen>>\nReveal', '<<started, cursor, ready, screen>>\nReveal');
    expect(runWord({renderModule: delayed})).toMatchObject({accepted: true, states: {distinct: 5}});
    for (const renderModule of [
      word => delayed(word).replace('NeverAccepted == cursor <=', 'NeverAccepted == cursor <'),
      word => delayed(word).replace("cursor' = cursor + 1", "cursor' = IF cursor = 2 THEN 4 ELSE cursor + 1"),
    ]) {
      const rows = goodRows.with(-1, {...goodRows.at(-1), view: 'fallback'});
      const replay = runWord({rows, renderModule});
      expect(replay.verdict.witnesses[0].states).toBe(4);
      expect(replay.accepted).toBe(false);
      expect(replay.reason).toContain('Incomplete acceptance trace');
    }
  });

  test('credits an accepted word replay and fails the same claim on a rejected replay', () => {
    const replay = runWord();
    const { pristine, faults, accepted } = replay.runs;
    const options = {
      skipBoundaryAudit: true, // The replay returned runs after removing its scratch modules.
      pristine, pristineConfig: safetyConfig, properties: ['RevealRequiresReady'],
      faults, witnesses: [accepted],
    };
    const supported = consumerVerdict({ ...options, replay });
    expect(supported.pass, supported.expected).toBe(true);
    expect(supported.claim.evidence).toBe('model + real trace replay');
    expect(supported.claim.caveats).not.toContain('model only');
    expect(supported.claim.traceOrigin).toBe('supplied by caller');
    expect(supported.claim.caveats).toContain('trace origin not verified');

    replay.runs.rejected = pristine;
    const replaced = consumerVerdict({ ...options, replay });
    expect(replaced.pass).toBe(false);
    expect(replaced.expected).toContain('evidence changed');
    expect(replaced.claim.correspondence.replay).toBeNull();

    const rejected = runWord({ rows: goodRows.slice(0, 2) });
    const failed = consumerVerdict({ ...options, replay: rejected });
    expect(failed.verdict).toBe('failed');
    expect(failed.expected).toContain(rejected.reason);
    expect(failed.claim.evidence).toBe('model only');
    expect(failed.claim.caveats).toContain('model only');
  });

  test('rejects missing or non-terminal drained rows before invoking checker', () => {
    let called = 0;
    const spyChecker = (...args) => {
      called += 1;
      return checkModule(...args);
    };

    const empty = runWord({ rows: [], checkModule: spyChecker });
    expect(empty.accepted).toBe(false);
    expect(empty.reason).toMatch(/non-empty array/);

    const undrained = runWord({ rows: goodRows.slice(0, 2), checkModule: spyChecker });
    expect(undrained.accepted).toBe(false);
    expect(undrained.lastKind).toBe('reveal');
    expect(undrained.reason).toMatch(/must end with a "drained" row/);

    const forcedKind = runWord({ rows: goodRows.slice(0, 2), drainedKind: 'reveal', checkModule: spyChecker });
    expect(forcedKind.accepted).toBe(false);
    expect(forcedKind.reason).toMatch(/must end with a "drained" row/);

    const emptyTampered = runWord({ tamperedRows: [], checkModule: spyChecker });
    expect(emptyTampered.accepted).toBe(false);
    expect(emptyTampered.reason).toMatch(/Tampered trace must be a non-empty array/);

    expect(called).toBe(0);
  });

  test('a checker cannot drop a failing safety invariant from the staged word profile', () => {
    const options = {
      safetyConfig: safetyConfig + 'INVARIANT NeverAccepted\n',
      faults: { RevealRequiresReady: {
        source: (_word, tampered) => renderReveal(tampered, 'TRUE'), config: safetyConfig,
      } },
    };
    expect(runWord(options).runs.pristine.status).not.toBe(0);
    const replay = runWord({...options, checkModule(...args) {
      if (args[2].endsWith('pristine')) writeFileSync(args[1], safetyConfig);
      return checkModule(...args);
    }});
    expect(replay.runs.pristine.status).toBe(0);
    expect(replay).toMatchObject({accepted: false, reason: expect.stringContaining('profile for pristine')});
  });

  test.each(['entry', 'dependency'])('a fault run must check its staged %s', change => {
    const replay = runWord({modules: { './SuspenseContract.tla': suspenseContract }, checkModule(...args) {
      if (args[2].endsWith('fault-0')) {
        const path = change === 'entry' ? args[0] : join(args[2], 'SuspenseContract.tla');
        writeFileSync(path, readFileSync(path, 'utf8') + '\n');
      }
      return checkModule(...args);
    }});
    expect(replay.runs.faults.RevealRequiresReady.status).not.toBe(0);
    expect(replay).toMatchObject({accepted: false, reason: expect.stringContaining('profile for fault-0')});
  });

  test('the rejected word uses the same acceptance check and imported sources', () => {
    for (const change of ['config', 'dependency']) {
      const replay = runWord({checkModule(...args) {
        if (args[1].includes('tampered')) {
          if (change === 'config') writeFileSync(args[1], safetyConfig);
          else writeFileSync(join(args[2], 'SuspenseContract.tla'), suspenseContract + '\n');
        }
        return checkModule(...args);
      }});
      expect(replay.runs.rejected.status).toBe(0);
      expect(replay).toMatchObject({accepted: false, rejectedTampered: false});
    }
    const replay = runWord();
    const {pristine, faults, accepted} = replay.runs;
    const grade = rejected => consumerVerdict({
      pristine, faults, properties: ['RevealRequiresReady'], witnesses: [accepted], skipBoundaryAudit: true,
      replay: {...replay, runs: {...replay.runs, rejected}},
    });
    expect(grade(replay.runs.rejected).pass).toBe(true);
    expect(grade(pristine).pass).toBe(false);
    expect(grade({...pristine, config: safetyConfig}).pass).toBe(false);
  });

  test('fails when tampered word is accepted or when safetyConfig omits a claimed property', () => {
    // Passing goodRows as tamperedRows while keeping a valid property fault isolates tampered-word acceptance.
    const acceptedTampered = runWord({
      tamperedRows: goodRows,
      faults: {
        RevealRequiresReady: () => renderReveal(
          '<<[kind |-> "reveal", view |-> "content", identity |-> 1], [kind |-> "settle"], [kind |-> "drained", view |-> "content", identity |-> 1]>>',
          'TRUE',
        ),
      },
    });
    expect(acceptedTampered.accepted).toBe(false);
    expect(acceptedTampered.verdict.pass).toBe(true);
    expect(acceptedTampered.claim.evidence).toBe('model only');
    expect(acceptedTampered.rejectedTampered).toBe(false);
    expect(acceptedTampered.reason).toContain('Tampered trace was not rejected');

    // Dropping the claimed invariant from safetyConfig is caught by consumerVerdict's pristineConfig check.
    const omittedInvariant = runWord({
      safetyConfig: 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\n',
    });
    expect(omittedInvariant.accepted).toBe(false);
    expect(omittedInvariant.verdict.pass).toBe(false);
    expect(omittedInvariant.reason).toContain('pristine config did not declare property RevealRequiresReady');

    // Weak fault that never violates RevealRequiresReady fails consumerVerdict.
    const weakFault = runWord({
      faults: { RevealRequiresReady: word => renderReveal(word) },
    });
    expect(weakFault.accepted).toBe(false);
    expect(weakFault.reason).toContain('did not violate RevealRequiresReady');
  });

  test('reports loadedReactVersion vs expectedReactVersion and rejects mismatches even if expectedReactVersion is passed', () => {
    let called = 0;
    const spyChecker = (...args) => {
      called += 1;
      return checkModule(...args);
    };

    const different = runWord({ reactVersion: '18.3.1', checkModule: spyChecker });
    expect(different).toMatchObject({
      accepted: false,
      reactVersion: '18.3.1',
      loadedReactVersion: '18.3.1',
      expectedReactVersion: release.react,
      versionMatch: false,
      reactTlaRevision: headRevision,
    });
    expect(different.reason).toContain('Unexpected React version 18.3.1');

    const overrideAttempt = runWord({
      reactVersion: '18.3.1',
      expectedReactVersion: '18.3.1',
      checkModule: spyChecker,
    });
    expect(overrideAttempt).toMatchObject({
      accepted: false,
      loadedReactVersion: '18.3.1',
      expectedReactVersion: release.react,
      versionMatch: false,
    });
    expect(overrideAttempt.reason).toContain(`expected ${release.react}`);

    const missing = runWord({ reactVersion: undefined, checkModule: spyChecker });
    expect(missing).toMatchObject({
      accepted: false,
      loadedReactVersion: null,
      expectedReactVersion: release.react,
      versionMatch: false,
    });
    expect(missing.reason).toContain('Missing loaded React version');

    expect(called).toBe(0);
  });
});
