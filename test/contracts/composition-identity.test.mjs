import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import faults from '../../tree/l2/composition-identity/identity.mutants.mjs';
import { mutantVerdict, stateCounts } from '../../src/checker/check-report.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries, read, readConfig } from '../../src/checker/specs.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const tree = join(root, 'tree');
const folder = join(tree, 'l2/composition-identity');
const model = 'CompositionIdentity.tla';
const primary = 'CompositionIdentity.cfg';
const alternate = 'CompositionIdentity.alt.cfg';
const tla = join(folder, model);
const original = read(tla);
const libraries = moduleLibraries(tree, moduleIndex(tree), tla);

test.each([
  [primary, 1975, 1051],
  [alternate, 3942, 2095],
])('%s exhausts all states', (config, generated, distinct) => {
  const result = checkModule(tla, join(folder, config), root, 1, libraries);
  expect(result.status, result.output).toBe(0);
  expect(result.output).toContain('No error has been found');
  expect(stateCounts(result.output)).toEqual({ generated, distinct });
  expect(result.output).toContain('0 states left on queue');
});

test.each(faults)('$name', ({ name, config = primary, property, find, replace }) => {
  expect(original.split(find), name).toHaveLength(2);
  const { rest, properties } = readConfig(read(join(folder, config)));
  const section = properties.get(property);
  expect(section).toBeDefined();

  withScratch('react-tla-composition-identity-', scratch => {
    const changed = join(scratch, model);
    const cfg = join(scratch, config);
    writeFileSync(changed, original.replace(find, () => replace));
    writeFileSync(cfg, [...rest, `${section} ${property}`, ''].join('\n'));
    const result = checkModule(changed, cfg, scratch, 1, libraries);
    expect(mutantVerdict(result, property, section).pass, result.output).toBe(true);
  });
});
