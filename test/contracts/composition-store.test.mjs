import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import hydrationMutants from '../../tree/l0/external-store/hydration-ownership.mutants.mjs';
import storeMutants from '../../tree/l2/composition-store/store-composition.mutants.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { modelVerdict, mutantVerdict, stateCounts } from '../../src/checker/check-report.mjs';
import { moduleIndex, moduleLibraries, read, readConfig } from '../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../tree', import.meta.url));
const modules = moduleIndex(tree);
const store = join(tree, 'l2/composition-store');
const hydration = join(tree, 'l0/external-store');

function check(tla, cfg, cwd) {
  return checkModule(tla, cfg, cwd, 1, moduleLibraries(tree, modules, tla));
}

const profiles = [
  [store, 'StoreCut', 'StoreCut.cfg', 158, 114],
  [store, 'StoreCut', 'StoreCut.alt.cfg', 1000, 652],
  [store, 'StoreReplay', 'StoreReplay.cfg', 11, 11],
  [store, 'StoreReplay', 'StoreReplay.alt.cfg', 17, 17],
  [hydration, 'HydrationOwnership', 'HydrationOwnership.cfg', 22, 22],
  [hydration, 'HydrationOwnership', 'HydrationOwnership.alt.cfg', 15, 15],
].map(([folder, model, cfg, generated, distinct]) => ({ folder, model, cfg, generated, distinct }));

test.each(profiles)('$cfg exhausts', ({ folder, model, cfg, generated, distinct }) => {
  withScratch('store-profile-', cwd => {
    const result = check(join(folder, model + '.tla'), join(folder, cfg), cwd);
    expect(modelVerdict(result).pass, result.output).toBe(true);
    expect(stateCounts(result.output)).toEqual({ generated, distinct });
    expect(result.output).toMatch(/0 states left on queue\.$/m);
  });
});

const hydrationControls = new Set([
  'ownership-trust-local-counter',
  'ownership-skip-refresh',
  'ownership-commit-aborted-reader',
  'ownership-keep-client-after-unmount',
]);

function checkAltered(folder, control, usingProperty = control.property) {
  const original = read(join(folder, control.file));
  expect(original.split(control.find), control.name).toHaveLength(2);
  const cfgFile = control.config ?? control.file.replace(/\.tla$/, '.cfg');
  const { properties, rest } = readConfig(read(join(folder, cfgFile)));
  const section = properties.get(usingProperty);
  expect(section, usingProperty).toBeDefined();
  const result = withScratch('store-control-', cwd => {
    const tla = join(cwd, control.file);
    const cfg = join(cwd, 'Control.cfg');
    writeFileSync(tla, original.replace(control.find, () => control.replace));
    writeFileSync(cfg, [...rest, section + ' ' + usingProperty, ''].join('\n'));
    return check(tla, cfg, cwd);
  });
  return { result, section };
}

const controls = [
  ...storeMutants.map(control => ({ folder: store, ...control })),
  ...hydrationMutants.filter(control => hydrationControls.has(control.name))
    .map(control => ({ folder: hydration, ...control })),
];

test.each(controls)('$name exposes $property', control => {
  const { result, section } = checkAltered(control.folder, control);
  expect(mutantVerdict(result, control.property, section).pass, result.output).toBe(true);
  if (['replay-skip-mount-publication', 'cut-stop-after-submit'].includes(control.name)) {
    expect(result.output).toContain(`Invariant ${control.property} is violated by the initial state:`);
  } else {
    expect(stateCounts(result.output).distinct).toBeGreaterThan(1);
  }
});

const stillCoherent = [
  ['offer-singleton-to-root', 'BatchOnMutation'],
  ['offer-three-to-root', 'BatchOnMutation'],
  ['trust-review-at-seal', 'BatchOnMutation'],
];

test.each(stillCoherent)('%s still satisfies %s', (name, property) => {
  const { result } = checkAltered(store, storeMutants.find(control => control.name === name), property);
  expect(modelVerdict(result).pass, result.output).toBe(true);
});

test('a coherent stale replay passes the public batch rule but fails the sampled publication rule', () => {
  const control = storeMutants.find(c => c.name === 'replay-stale-coherent-pair');
  const { result, section } = checkAltered(store, control, 'ReplayPublications');
  expect(mutantVerdict(result, 'ReplayPublications', section).pass, result.output).toBe(true);

  const source = read(join(store, control.file)).replace(control.find, () => control.replace);
  const weak = withScratch('store-coherence-', cwd => {
    const tla = join(cwd, control.file);
    const cfg = join(cwd, 'Coherence.cfg');
    const { rest } = readConfig(read(join(store, control.config ?? 'StoreReplay.cfg')));
    writeFileSync(tla, source.replace(/^=+$/m,
      "CoherenceOnly == [][O!Publish(batch') \\/ UNCHANGED batch]_vars\n$&"));
    writeFileSync(cfg, [...rest, 'PROPERTY CoherenceOnly', ''].join('\n'));
    return check(tla, cfg, cwd);
  });
  expect(modelVerdict(weak).pass, weak.output).toBe(true);
});
