import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, expect, test } from 'vitest';
import { withScratch } from '../../../kit/host-replay.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { mutantVerdict } from '../../../src/checker/check-report.mjs';
import { moduleIndex, moduleLibraries, readConfig } from '../../../src/checker/specs.mjs';
import queueSearchMutants from '../../../tree/l1/concurrent-updates/queueSearch.mutants.mjs';
import cohortMutants from '../../../tree/l2/composition-cohort/composition-cohort.mutants.mjs';
import queueCompositionMutants from '../../../tree/l2/composition-queue/queueComposition.mutants.mjs';
import { loadPinnedSelector } from './pinned-selector.mjs';

const root = fileURLToPath(new URL('../../..', import.meta.url));
const tree = join(root, 'tree');
const queue = join(tree, 'l1/concurrent-updates');
const policy = join(queue, 'JointLanePolicy.tla');
const index = moduleIndex(tree);
const read = path => readFileSync(path, 'utf8');

let react;
beforeAll(() => { react = loadPinnedSelector(root); });

const bits = [2, 256, 512];
const masks = [0, 2, 256, 258, 512, 514, 768, 770];
const set = (mask, names, lanes) => '{' + names.filter((_, i) => mask & lanes[i]).map(x => JSON.stringify(x)).join(', ') + '}';
const regular = ['sync', 'first', 'second'];
const wrapped = ['sync', 'second', 'first'];
const allocationPairs = Array.from({ length: 10 }, (_, position) => {
  const firstDispatch = 256 << position;
  const secondDispatch = 256 << ((position + 1) % 10);
  return position === 9
    ? { names: wrapped, lanes: [2, secondDispatch, firstDispatch] }
    : { names: regular, lanes: [2, firstDispatch, secondDispatch] };
});

function rows() {
  const cases = [];
  for (const pending of masks) {
    for (const wip of [0, ...bits.filter(bit => pending & bit)]) {
      for (const entangled of [0, pending & 768]) {
        cases.push({ pending, wip, entangled });
      }
    }
  }
  cases.push(
    { pending: 768, suspended: 256, pinged: 256 },
    { pending: 768, suspended: 768, pinged: 512 },
    { pending: 768, suspended: 768, warm: 256 },
    { pending: 768, suspended: 768, warm: 256, commit: true },
    { pending: 768, suspended: 256, wip: 256 },
    { pending: 768, suspended: 768, warm: 768, wip: 256 },
    { pending: 768, wip: 768, entangled: 768 },
  );
  return cases.flatMap(input => allocationPairs.map(({ names, lanes }) => {
    const { pending, wip = 0, suspended = 0, pinged = 0, warm = 0, commit = false, entangled = 0 } = input;
    const toReactLanes = mask => bits.reduce((mapped, bit, i) => mask & bit ? mapped | lanes[i] : mapped, 0);
    const fiberRoot = {
      pendingLanes: toReactLanes(pending), suspendedLanes: toReactLanes(suspended),
      pingedLanes: toReactLanes(pinged), warmLanes: toReactLanes(warm),
      entangledLanes: 0, entanglements: Array(31).fill(0),
    };
    if (entangled) react.markRootEntangled(fiberRoot, toReactLanes(entangled));
    const task = react.getNextLanes(fiberRoot, toReactLanes(wip), commit);
    const render = react.getEntangledLanes(fiberRoot, task);
    expect((task | render) & ~toReactLanes(770)).toBe(0);
    const fields = [pending, suspended, pinged, warm, wip, entangled].map(mask => set(mask, names, bits));
    fields.push(set(task, names, lanes), set(render, names, lanes));
    return `<<${fields.join(', ')}, ${commit ? 'TRUE' : 'FALSE'}, ${JSON.stringify(names[1])}, ${JSON.stringify(names[2])}>>`;
  }));
}

const mutations = [
  ['rank the union of fresh and pinged', 'IF fresh # {} THEN fresh', 'IF fresh # {} THEN fresh \\cup retry'],
  ['discard the in-progress task', 'IF candidate # {} /\\ retain THEN wip ELSE candidate', 'candidate'],
  ['omit entanglement expansion', 'THEN selection \\cup entangled ELSE selection', 'THEN selection ELSE selection'],
  ['reverse transition priority', '[] lane = first -> 256', '[] lane = first -> 1024'],
];

test.each([['pinned policy'], ...mutations])('compiled React selector checks %s', (_label, target, mutant) => {
  withScratch('joint-lane-oracle-', scratch => {
    const tla = join(scratch, 'Oracle.tla');
    const cfg = join(scratch, 'Oracle.cfg');
    const source = read(policy);
    if (target) expect(source.split(target)).toHaveLength(2);
    writeFileSync(join(scratch, basename(policy)), target ? source.replace(target, mutant) : source);
    writeFileSync(tla, String.raw`---- MODULE Oracle ----
EXTENDS JointLanePolicy
VARIABLE row
Init == row \in {
  ${[...new Set(rows())].join(',\n  ')}
}
Next == UNCHANGED row
MatchesReact ==
  LET selection == NextSelection(row[1], row[2], row[3], row[4], row[5], row[9], row[10], row[11])
  IN /\ selection = row[7]
     /\ Expand(selection, row[6]) = row[8]
====
`);
    writeFileSync(cfg, 'INIT Init\nNEXT Next\nINVARIANT MatchesReact\nCHECK_DEADLOCK FALSE\n');
    const result = checkModule(tla, cfg, scratch);
    expect(result.status, result.output).toBe(target ? 12 : 0);
    expect(result.output).toContain(target ? 'Invariant MatchesReact is violated' : 'No error has been found');
  });
}, 30_000);

const joint = [
  [join(queue, 'QueueSearch.tla'), 'PinnedLaneTurns', [[1036, 1036], [1084, 1084], [1084, 1084]]],
  [join(tree, 'l2/composition-queue/QueueComposition.tla'), 'JointPinnedLaneTurns', [[3640, 3160], [4056, 3448], [4056, 3448]]],
  [join(tree, 'l2/composition-cohort/CompositionCohort.tla'), 'PinnedLaneTurns', [[500, 303], [581, 349], [581, 349]]],
  [join(tree, 'l2/composition-work/CompositionWork.tla'), 'PinnedLaneTurns', [[6742, 4463], [171413, 106532], [175731, 109143]]],
];

const profiles = [
  ['', false],
  ['.alt', false],
  ['.alt', true],
];

for (const [tla, property, counts] of joint) {
  const model = basename(tla, '.tla');
  const libraries = moduleLibraries(tree, index, tla);
  test.each(profiles.map((p, i) => [...p, counts[i]]))(`${model}%s uses pinned lane choices (wrap=%s)`, (suffix, wrapped, [generated, distinct]) => {
    withScratch('joint-lane-profile-', scratch => {
      const cfg = join(scratch, 'Pinned.cfg');
      const configuration = read(join(dirname(tla), model + suffix + '.cfg'));
      // State counts cannot distinguish the two rank orders for these callers.
      const paused = model === 'CompositionCohort'
        ? ['phase', 'slot.root', wrapped ? 'd2' : 'd1']
        : ['work.stage', 'work.class', wrapped ? 'linked' : 'd'];
      const withPause = suffix === '.alt' && model !== 'CompositionWork';
      const staged = join(scratch, basename(tla));
      if (withPause) {
        const closure = [];
        moduleLibraries(tree, index, tla, closure);
        for (const file of closure) writeFileSync(join(scratch, basename(file)), read(file));
        const [phase, leader, expected] = paused;
        writeFileSync(staged, read(tla).replace(/^====/m,
          `CorrectLeader == ${phase} = "paused" => ${leader} = "${expected}"\n` +
          `NoPause == ${phase} # "paused"\n====`));
      }
      writeFileSync(cfg, configuration + `\nPROPERTY ${property}\n` +
        (withPause ? 'INVARIANT CorrectLeader\n' : '') +
        (wrapped ? 'CONSTANT FirstLane <- WrappedFirstLane\n' : ''));
      const result = withPause ? checkModule(staged, cfg, scratch) : checkModule(tla, cfg, scratch, 1, libraries);
      expect(result.status, result.output).toBe(0);
      expect(result.output).toContain('No error has been found');
      expect(result.output).toContain(`${generated} states generated, ${distinct} distinct states found, 0 states left on queue`);
      if (withPause) {
        writeFileSync(cfg, read(cfg) + 'INVARIANT NoPause\n');
        const witness = checkModule(staged, cfg, scratch);
        expect(mutantVerdict(witness, 'NoPause', 'INVARIANT').pass, witness.output).toBe(true);
      }
    });
  }, 120_000);
}

const envelopes = [
  [joint[2][0], 'LanePick <- EnvelopePick', 1210, 724],
  [joint[3][0], 'Leaders <- EnvelopeLeaders', 203906, 124017],
];

test.each(envelopes)('retains the original caller envelope in %s', (tla, binding, generated, distinct) => {
  const libraries = moduleLibraries(tree, index, tla);
  withScratch('joint-lane-envelope-', scratch => {
    const cfg = join(scratch, 'Envelope.cfg');
    const model = basename(tla, '.tla');
    writeFileSync(cfg, read(join(dirname(tla), model + '.alt.cfg')) +
      `\nCONSTANT ${binding}\n`);
    const result = checkModule(tla, cfg, scratch, 1, libraries);
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain(`${generated} states generated, ${distinct} distinct states found, 0 states left on queue`);
  });
}, 120_000);

const jointControls = [
  [joint[0][0], queueSearchMutants.find(m => m.name === 'let the preempted ticket publish before the sync cut')],
  [joint[1][0], queueCompositionMutants.find(m => m.name === 'link deferred work to sync')],
  [joint[2][0], cohortMutants.find(m => m.name === 'drop the second deferred class from the capture')],
];

test.each(jointControls)('rejects changed lane behavior in %s', (tla, mutant) => {
  const { config, property, file, find, replace } = mutant;
  const target = join(dirname(tla), file);
  const closure = [];
  moduleLibraries(tree, index, tla, closure);
  withScratch('joint-lane-control-', scratch => {
    const source = read(target);
    expect(source.split(find)).toHaveLength(2);
    for (const dependency of closure) {
      writeFileSync(join(scratch, basename(dependency)),
        dependency === target ? source.replace(find, replace) : read(dependency));
    }
    const cfg = join(scratch, config);
    const { rest, properties } = readConfig(read(join(dirname(tla), config)));
    const section = properties.get(property);
    expect(section).toBeDefined();
    writeFileSync(cfg, [...rest, `${section} ${property}`, ''].join('\n'));
    const result = checkModule(join(scratch, basename(tla)), cfg, scratch);
    expect(mutantVerdict(result, property, section).pass, result.output).toBe(true);
  });
}, 30_000);
