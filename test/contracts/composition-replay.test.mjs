import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import { captureReleaseTrace } from '../../kit/release-capture.mjs';
import { mutantVerdict, stateCounts } from '../../src/checker/check-report.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries, read, readConfig } from '../../src/checker/specs.mjs';
import hiddenMutants from '../../tree/l2/composition-replay/hidden-batch.mutants.mjs';
import replayMutants from '../../tree/l2/composition-replay/replay-batch.mutants.mjs';

const tree = fileURLToPath(new URL('../../tree', import.meta.url));
const folder = join(tree, 'l2/composition-replay');
const index = moduleIndex(tree);

const profiles = [
  { name: 'ReplayBatchComposition', suffix: '', states: 312 },
  { name: 'ReplayBatchComposition', suffix: '.alt', states: 3744 },
  { name: 'HiddenBatchComposition', suffix: '', states: 20 },
  { name: 'HiddenBatchComposition', suffix: '.alt', states: 60 },
].map(profile => ({
  ...profile,
  file: join(folder, profile.name + '.tla'),
  config: join(folder, profile.name + profile.suffix + '.cfg'),
  label: profile.name + profile.suffix,
}));

function check(profile, edit = source => source, properties) {
  const moduleName = profile.name + '.tla';
  const configName = profile.label + '.cfg';
  const libraries = moduleLibraries(tree, index, profile.file);
  return withScratch('composition-replay-', dir => {
    writeFileSync(join(dir, moduleName), edit(read(profile.file)));
    const cfg = read(profile.config);
    const directives = properties ? [...readConfig(cfg).rest, ...properties, ''].join('\n') : cfg;
    writeFileSync(join(dir, configName), directives);
    return checkModule(moduleName, configName, dir, 1, libraries);
  });
}

function expectExhausted(run, profile) {
  expect(run.status, run.output).toBe(0);
  expect(run.output).toContain('No error has been found');
  expect(stateCounts(run.output)).toEqual({ generated: profile.states, distinct: profile.states });
  expect(run.output).toContain('0 states left on queue.');
}

test.each(profiles)('$label exhausts and services all histories', profile => {
  expectExhausted(check(profile), profile);
});

function matchProperty(run, property, kind = 'INVARIANT') {
  expect(run.status, run.output).toBe(kind === 'PROPERTY' ? 13 : 12);
  expect(mutantVerdict(run, property, kind).pass, run.output).toBe(true);
}

test.each([...hiddenMutants, ...replayMutants])('$name violates $property', mutant => {
  const config = mutant.config ?? mutant.file.replace(/\.tla$/, '.cfg');
  const profile = profiles.find(entry => join(folder, config) === entry.config);
  const { properties } = readConfig(read(profile.config));
  const kind = properties.get(mutant.property);
  expect(kind).toBeDefined();
  const edit = source => {
    expect(source.split(mutant.find)).toHaveLength(2);
    return source.replace(mutant.find, () => mutant.replace);
  };
  const safety = kind === 'PROPERTY'
    ? [...properties].filter(([, section]) => section === 'INVARIANT').map(([name]) => 'INVARIANT ' + name)
    : [];
  if (kind === 'PROPERTY') expectExhausted(check(profile, edit, safety), profile);
  const run = check(profile, edit, [...safety, kind + ' ' + mutant.property]);
  matchProperty(run, mutant.property, kind);
  if (mutant.waitAt) {
    expect(run.output).toContain(`pc |-> "${mutant.waitAt}"`);
    expect(run.output).toMatch(/\bStuttering\b/i);
  }
});

const witnesses = [
  ...profiles.filter(profile => profile.name === 'ReplayBatchComposition').flatMap(profile => [
    {
      profile, label: 'layout replay dispatch reaches the retained reducer',
      condition: 's.pc = "done" /\\ s.path = "dispatch" /\\ Validating /\\ s.update # <<>> /\\ ' +
        's.receipt.callback.site = "layout" /\\ s.admitted = s.input /\\ Len(s.publications) = 2',
    },
    {
      profile, label: 'passive replay write is sampled before any update publishes',
      condition: 's.pc = "admit" /\\ s.path = "write" /\\ s.writer.site = "passive" /\\ ' +
        's.sampled = Head(s.input) /\\ Len(s.publications) = 1',
    },
    {
      profile, label: 'ordinary passive setup still dispatches with validation disabled',
      condition: 's.pc = "done" /\\ s.path = "ordinary" /\\ ~s.dev /\\ s.strict /\\ ' +
        's.receipt.callback.site = "passive" /\\ s.admitted = s.input',
    },
    {
      profile, label: 'a development root without Strict Mode performs no replay dispatch',
      condition: 's.pc = "done" /\\ s.path = "dispatch" /\\ s.dev /\\ ~s.strict /\\ ' +
        's.receipt = NoReceipt /\\ Len(s.publications) = 1',
    },
  ]),
  ...profiles.filter(profile => profile.name === 'HiddenBatchComposition').flatMap(profile => [
    {
      profile, label: 'a cleanup batch runs for the hidden inner owner before reveal',
      condition: 'h.pc = "reveal" /\\ h.boundary = Depth /\\ h.modes[Depth] = "hidden" /\\ ~h.shown /\\ ' +
        'h.receipt.callback.site = "passive" /\\ h.admitted = h.input /\\ Len(h.publications) = 1 /\\ ' +
        'Len(h.entries) = 1 /\\ h.entries[1].owner = h.publications[1].owner',
    },
    {
      profile, label: 'a cleanup batch reaches the same owner on an inner boundary reveal',
      condition: 'h.pc = "done" /\\ h.boundary = Depth /\\ h.receipt.callback.site = "layout" /\\ ' +
        'h.admitted = h.input /\\ h.publications[2].owner = h.publications[1].owner',
    },
  ]),
];

test.each(witnesses)('$profile.label reaches $label', ({ profile, condition }) => {
  const run = check(profile, source => source.replace(/^====$/m, `Absent == ~(${condition})\n====`),
    ['INVARIANT Absent']);
  matchProperty(run, 'Absent');
});

test.each(['dispatch', 'write'])('release replay can %s between two host publications', path => {
  for (const [mode, strict] of [['development', true], ['development', false], ['production', true]]) {
    const validates = mode === 'development' && strict;
    const follow = path === 'dispatch' ? 3 : 2;
    const renders = [];
    const writes = [];
    const subscribers = new Set();
    let snapshot = 0;
    let tearingDown = false;
    const subscribe = notify => {
      subscribers.add(notify);
      return () => subscribers.delete(notify);
    };
    const capture = captureReleaseTrace({
      mode, strict,
      component(React) {
        const [local, dispatch] = React.useReducer((value, action) => value + action, 0);
        const external = React.useSyncExternalStore(subscribe, () => snapshot);
        const value = path === 'dispatch' ? local : external;
        renders.push(value);
        React.useLayoutEffect(() => () => {
          if (tearingDown || path !== 'dispatch') return;
          for (const action of [1, 2]) {
            writes.push(['layout', action]);
            dispatch(action);
          }
        }, []);
        React.useEffect(() => () => {
          if (tearingDown || path !== 'write') return;
          writes.push(['passive', follow, subscribers.size]);
          snapshot = follow;
          for (const notify of subscribers) notify();
        }, []);
        return React.createElement('row', null, String(value));
      },
      read() { return { renders, writes }; },
      observe(event) {
        if (event.kind === 'teardown') tearingDown = true;
      },
    });
    const label = `${mode} strict=${strict}`;
    const frames = capture.rows.filter(row => row.kind === 'frame');
    expect(frames.map(row => row.text), label).toEqual(validates ? ['0', String(follow)] : ['0']);
    expect(frames[0].writes, label).toEqual([]);
    expect(frames[0].renders, label).toEqual(validates ? [0, 0] : [0]);
    if (validates) {
      expect(frames[1].renders, label).toEqual([0, 0, follow, follow]);
      expect(frames[1].writes, label).toEqual(path === 'dispatch'
        ? [['layout', 1], ['layout', 2]]
        : [['passive', follow, 0]]);
    }
    expect(subscribers.size, label).toBe(0);
  }
});
