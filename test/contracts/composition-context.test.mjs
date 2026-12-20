import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';
import controls from '../../tree/l2/composition-context/compositionContext.mutants.mjs';
import { checkModule } from '../../src/checker/checker.mjs';
import { modelVerdict, mutantVerdict, stateCounts } from '../../src/checker/check-report.mjs';
import { moduleIndex, moduleLibraries, read, readConfig } from '../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../tree', import.meta.url));
const dir = join(tree, 'l2/composition-context');
const model = join(dir, 'CompositionContext.tla');
const libraries = moduleLibraries(tree, moduleIndex(tree), model);
const profiles = [
  ['CompositionContext.cfg', 897, 585],
  ['CompositionContext.alt.cfg', 75161, 45065],
];
const primary = profiles[0][0];

test.each(profiles)('%s exhausts the context composition', (profile, generated, distinct) => {
  const result = checkModule(model, join(dir, profile), dir, 1, libraries);
  expect(modelVerdict(result).pass, result.output).toBe(true);
  expect(stateCounts(result.output)).toEqual({ generated, distinct });
  expect(result.output).toContain('0 states left on queue');
}, 15_000);

function withMutation({ find, replace, config = primary }, run) {
  const source = read(model);
  expect(source.split(find)).toHaveLength(2);
  const { rest, properties } = readConfig(read(join(dir, config)));
  return withScratch('composition-context-', home => {
    const mutant = join(home, 'CompositionContext.tla');
    const cfg = join(home, config);
    writeFileSync(mutant, source.replace(find, () => replace));
    run((property) => {
      const section = properties.get(property);
      expect(section).toBeDefined();
      writeFileSync(cfg, [...rest, `${section} ${property}`, ''].join('\n'));
      return { section, result: checkModule(mutant, cfg, home, 1, libraries) };
    });
  });
}

test.each(controls)('rejects a reachable fault when asked to $name', control => {
  withMutation(control, check => {
    const { property } = control;
    const { section, result } = check(property);
    expect(mutantVerdict(result, property, section).pass, result.output).toBe(true);
    expect(result.output).toMatch(/^State 2:/m);
  });
});

const rootAgreementControls = controls.filter(({ property }) => property === 'RootReads');
test.each(rootAgreementControls)('the standalone root relation can $name', control => {
  withMutation(control, check => {
    const { result } = check('RootProtocol');
    expect(modelVerdict(result).pass, result.output).toBe(true);
  });
});
