import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import { makeHost } from '../harness/host.mjs';
import { loadReact, release } from '../harness/load-react.mjs';
import { checkModule } from '../scripts/checker.mjs';
import { moduleIndex, moduleLibraries } from '../scripts/specs.mjs';
import { library, tree } from '../tree/l5/library-contracts/public-contracts.mjs';
import { reactTlaRevision, replayLibraryTrace } from './host-replay.mjs';

const repoRoot = fileURLToPath(new URL('../', import.meta.url));
const headRevision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repoRoot, encoding: 'utf8' }).trim();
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

function replaySelector(overrides = {}) {
  return replayLibraryTrace({
    model: 'SelectorStoreTrace',
    config: selectorConfig,
    rows: selectorStoreTrace,
    checkModule,
    libraries: resolveLibraries,
    reactVersion: release.react,
    ...overrides,
  });
}

describe('items 5.1 and 5.2: library replay helper', () => {
  test('accepts the live release SelectorStore trace ending in a drained row and records React version and react-tla revision', async () => {
    const { reactVersion, rows } = await captureSelectorStoreRelease();
    expect(reactVersion).toBe(release.react);
    expect(rows).toEqual(selectorStoreTrace);

    const result = replaySelector({ rows, reactVersion });
    expect(result).toMatchObject({
      accepted: true,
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
  });

  test('item 5.1: rejects empty traces, undrained prefixes, and traces with trailing events after an earlier drain', () => {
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

    // Legal prefix that SelectorStoreTrace.tla itself would accept without item 5.1.
    const writePrefix = replaySelector({ rows: selectorStoreTrace.slice(0, 2), checkModule: spyChecker });
    expect(writePrefix.accepted).toBe(false);
    expect(writePrefix.lastKind).toBe('write');
    expect(writePrefix.reason).toMatch(/must end with a "drained" row/);

    // Ends in frame without the final drained checkpoint.
    const framePrefix = replaySelector({ rows: selectorStoreTrace.slice(0, -1), checkModule: spyChecker });
    expect(framePrefix.accepted).toBe(false);
    expect(framePrefix.lastKind).toBe('frame');
    expect(framePrefix.drainedCount).toBe(4);

    // Earlier drained row followed by an undrained write.
    const trailingWrite = replaySelector({ rows: selectorStoreTrace.slice(0, 5), checkModule: spyChecker });
    expect(trailingWrite.accepted).toBe(false);
    expect(trailingWrite.lastKind).toBe('write');
    expect(trailingWrite.drainedCount).toBe(1);

    // Inherited prototype kind must not satisfy the drained-row check.
    const protoRow = Object.create({ kind: 'drained' });
    protoRow.selected = [0, 0];
    const inherited = replaySelector({ rows: [protoRow], checkModule: spyChecker });
    expect(inherited.accepted).toBe(false);
    expect(inherited.reason).toMatch(/Invalid observation row/);

    expect(called).toBe(0);
  });

  test('item 5.1: rejects SelectorStore invariant violations (stale drain and stale repeated frame)', () => {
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

  test('item 5.2 & Q84: records version and revision, and never lets a missing or different React version pass', () => {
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

    const wrongExplicit = replaySelector({
      reactVersion: '19.3.0-experimental-other',
      expectedReactVersion: '19.3.0-experimental-bd1b10d82',
      checkModule: spyChecker,
    });
    expect(wrongExplicit.accepted).toBe(false);
    expect(wrongExplicit.reactVersion).toBe('19.3.0-experimental-other');
    expect(wrongExplicit.expectedReactVersion).toBe('19.3.0-experimental-bd1b10d82');

    expect(called).toBe(0);
  });

  test('item 5.2: resolves react-tla revision from git checkout and does not climb outside an unpacked archive', () => {
    expect(reactTlaRevision()).toBe(headRevision);

    // Simulate an unpacked archive nested inside a git repo (no own .git, no package version).
    const outer = makeTempDir('rtla-outer-git-');
    mkdirSync(join(outer, '.git'));
    const archive = join(outer, 'node_modules/react-tla');
    mkdirSync(archive, { recursive: true });
    writeFileSync(join(archive, 'package.json'), '{"name":"react-tla","private":true}\n');
    expect(reactTlaRevision(archive)).toBeNull();

    // Without an explicit revision, an unpacked archive without .git or version must not pass.
    const missingRev = replaySelector({ root: archive, checkModule: () => { throw new Error('should not run'); } });
    expect(missingRev).toMatchObject({ accepted: false, reactTlaRevision: null });
    expect(missingRev.reason).toContain('Missing react-tla revision');

    // Supplying the archive pin lets the replay pass and records that revision.
    const explicitRev = 'a'.repeat(40);
    const archivedPass = replaySelector({ root: archive, reactTlaRevision: explicitRev });
    expect(archivedPass).toMatchObject({
      accepted: true,
      reactVersion: release.react,
      reactTlaRevision: explicitRev,
      states: { generated: 18, distinct: 18 },
    });

    // Inside a git checkout, a mismatched explicit revision is rejected.
    const spoofed = replaySelector({
      reactTlaRevision: 'b'.repeat(40),
      checkModule: () => { throw new Error('should not run'); },
    });
    expect(spoofed.accepted).toBe(false);
    expect(spoofed.reason).toContain('react-tla revision mismatch');
  });

  test('rejects undrained, non-canonical, or vacuous checker outputs and cleans scratch directories', () => {
    let seenScratch;
    const makeStub = output => (_file, _cfg, scratch) => {
      seenScratch = scratch;
      return { status: 0, output };
    };

    const earlierZeroThenUndrained = [
      'Model checking completed. No error has been found.',
      '18 states generated, 18 distinct states found, 0 states left on queue.',
      '19 states generated, 19 distinct states found, 1 states left on queue.',
      'Finished in 00s',
    ].join('\n');
    expect(replaySelector({ checkModule: makeStub(earlierZeroThenUndrained) }).accepted).toBe(false);
    expect(existsSync(seenScratch)).toBe(false);

    const nonCanonicalQueue = [
      'Model checking completed. No error has been found.',
      '18 states generated, 18 distinct states found, 0,000 states left on queue.',
      'Finished in 00s',
    ].join('\n');
    expect(replaySelector({ checkModule: makeStub(nonCanonicalQueue) }).accepted).toBe(false);

    const tooFewStates = [
      'Model checking completed. No error has been found.',
      '10 states generated, 10 distinct states found, 0 states left on queue.',
      'Finished in 00s',
    ].join('\n');
    const shortResult = replaySelector({ checkModule: makeStub(tooFewStates) });
    expect(shortResult.accepted).toBe(false);
    expect(shortResult.reason).toContain('Incomplete trace replay: 10 distinct states for 17 rows');
  });
});
