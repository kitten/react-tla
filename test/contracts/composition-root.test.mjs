import { writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import controls from '../../tree/l2/composition-root/RootComposition.mutants.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries, read, readConfig as parseConfig } from '../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../tree', import.meta.url));
const model = join(tree, 'l2/composition-root/RootComposition.tla');
const source = read(model);
const libraries = moduleLibraries(tree, moduleIndex(tree), model);
const profiles = [
  { suffix: '', generated: 1095, distinct: 500 },
  { suffix: '.alt', generated: 5902, distinct: 2419 },
];
const config = (suffix) => read(model.replace(/\.tla$/, `${suffix}.cfg`));

function run(tla, cfg, mutation) {
  return withScratch('root-composition-', dir => {
    const file = join(dir, 'RootComposition.tla');
    const configFile = join(dir, 'RootComposition.cfg');
    writeFileSync(file, tla);
    writeFileSync(configFile, cfg);
    if (mutation) {
      const target = resolve(dirname(model), mutation.file);
      const input = target === model ? tla : read(target);
      writeFileSync(join(dir, basename(target)), replaceOnce(input, mutation.find, mutation.replace));
    }
    return checkModule(file, configFile, dir, 1, libraries);
  });
}

function selectCheck(suffix, directive) {
  return config(suffix).replace(/^(INVARIANTS|PROPERTIES) .+\n/gm, '') + directive + '\n';
}

function replaceOnce(text, original, replacement) {
  expect(text.split(original)).toHaveLength(2);
  return text.replace(original, replacement);
}

test.each(profiles)('root composition exhausts ($suffix)', ({ suffix, generated, distinct }) => {
  const result = run(source, config(suffix));
  expect(result.status, result.output).toBe(0);
  expect(result.output).toContain('No error has been found');
  expect(result.output).toContain(
    `${generated} states generated, ${distinct} distinct states found, 0 states left on queue.`,
  );
});

const witnesses = [
  ['both', 'partial deferred pause', String.raw`walkPhase = "paused" /\ begun = 1`],
  ['both', 'partial unwind while a previous frame remains visible',
    String.raw`walkPhase = "unwound" /\ attempt \in rejected /\ visible.id = 1`],
  ['both', 'discarded completed offer for a still-unpublished frame',
    String.raw`walkPhase = "finished" /\ recorded \in rejected /\ proposal.id > visible.id
                /\ ready = B!Empty /\ active = B!Empty`],
  ['both', 'another attempt attaches and paints after abandonment',
    String.raw`rejected = {1} /\ visible.id = 1 /\ attached # {}
                /\ owners = <<2>> /\ layoutOwner = 2 /\ paintOwner = 2`],
  ['both', 'paint while passive work remains due', String.raw`painted = 1 /\ Window = "passive"`],
  ['both', 'a valid mount awaits attachment', String.raw`visible.id = 1 /\ RefWindow = "await-layout"
                /\ VisibleNames = {<<1, 1>>} /\ attached = {}`],
  ['both', 'a changed-dependency publication emits layout cleanup',
    String.raw`visible.id = 2 /\ Window = "layout" /\ passive
                /\ callbacks = <<W!Event(1, 1, "layout-clean")>>`],
  ['', 'detach before attaching a replacement',
    String.raw`Window = "layout" /\ visible.id = 2 /\ attached = {}
                /\ VisibleNames = {<<2, 1>>} /\ retired = {<<1, 1>>}`],
  ['.alt', 'retain the same attachment through an equal-dependency commit',
    String.raw`visible.id = 2 /\ layouts = 2 /\ ~passive /\ callbacks = <<>>
                /\ attached = {<<1, 1>>}`],
  ['.alt', 'remove a name by the final publication',
    String.raw`layouts = 3 /\ painted = 3 /\ attached = {} /\ retired = {<<1, 1>>}`],
];

for (const [scope, name, predicate] of witnesses) {
  for (const { suffix } of profiles.filter(profile => scope === 'both' || scope === profile.suffix)) {
    test(`reachable: ${name} (RootComposition${suffix})`, () => {
      const witnessed = replaceOnce(source, '\n====\n',
        `\n\\* @ref LLP 0462#b5\nNoWitness == ~(${predicate})\n====\n`);
      const result = run(witnessed, selectCheck(suffix, 'INVARIANT NoWitness'));
      expect(result.status, result.output).toBe(12);
      expect(result.output).toContain('Invariant NoWitness is violated');
      expect(result.output).toContain('State 2:');
    });
  }
}

test.each(profiles)('finish is reachable after a later submission ($suffix)', ({ suffix }) => {
  const probe = String.raw`
\* @ref LLP 0462#b5
NoLateFinish ==
  [][~(ready = B!Empty /\ ready' # B!Empty
        /\ Cardinality(proposal.applied) < Len(requests)
        /\ Cardinality(Positions(Env!FrameFor(DOMAIN requests, StoreValue))) = span)]_vars
====
`;
  const witnessed = replaceOnce(source, '\n====\n', probe);
  const latestCutAtStart = {
    file: 'RootComposition.tla',
    find: String.raw`IN /\ P!Start("deferred", Cardinality(Positions(candidate)))`,
    replace: String.raw`IN /\ cut = Len(requests)
          /\ P!Start("deferred", Cardinality(Positions(candidate)))`,
  };
  const result = run(witnessed, selectCheck(suffix, 'PROPERTY NoLateFinish'), latestCutAtStart);
  expect(result.status, result.output).toBe(13);
  expect(result.output).toMatch(/Action property .+ is violated|Temporal property NoLateFinish was violated/);
  expect(result.output).toMatch(/State \d+: <FinishStep/);
});

const profileSuffix = (cfg) => cfg === 'RootComposition.cfg' ? '' : '.alt';

test.each(controls)('rejects: $name', (control) => {
  const suffix = profileSuffix(control.config);
  const { property } = control;
  const invariant = parseConfig(config(suffix)).properties.get(property) === 'INVARIANT';
  const check = `${invariant ? 'INVARIANT' : 'PROPERTY'} ${property}`;
  const result = run(source, selectCheck(suffix, check), control);
  expect(result.status, result.output).toBe(invariant ? 12 : 13);
  if (invariant) {
    expect(result.output).toContain(`Invariant ${property} is violated`);
  } else {
    // The config selects exactly one property. Safety can fail immediately on an edge.
    expect(result.output).toMatch(new RegExp(
      `Action property .+ is violated|Temporal property ${property} was violated`,
    ));
  }
  expect(result.output).toContain('State 2:');
});

test.each(controls.filter(control => control.alsoSatisfies))('still satisfies weaker checks: $name', (control) => {
  const suffix = profileSuffix(control.config);
  const { properties } = parseConfig(config(suffix));
  const selected = control.alsoSatisfies.map(property => `${properties.get(property)} ${property}`).join('\n');
  const result = run(source, selectCheck(suffix, selected), control);
  expect(result.status, result.output).toBe(0);
  expect(result.output).toContain('No error has been found');
});
