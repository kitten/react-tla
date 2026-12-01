import { readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';
import { fixtures, observation, requiredIds } from './drive.mjs';

const folder = dirname(fileURLToPath(import.meta.url));
const committed = readFileSync(new URL('./RenderObservation.tla', import.meta.url), 'utf8');
if (committed !== observation(fixtures)) {
  throw new Error('RenderObservation.tla does not match fixtures.json');
}
const ids = fixtures.map(({ id }) => id);
const missing = requiredIds.filter((id) => !ids.includes(id));
if (missing.length) throw new Error(`Missing render fixtures: ${missing.join(', ')}`);

const configs = [
  ['RenderPhase.tla', 'RenderPhase.cfg'],
  ['RenderPhaseContract.tla', 'RenderPhaseContract.cfg'],
  ['RenderPhaseRefinement.tla', 'RenderPhaseRefinement.cfg'],
  ['TraceRenderPhase.tla', 'TraceRenderPhase.cfg'],
];

for (const [tla, cfg] of configs) {
  const result = checkModule(tla, cfg, folder);
  if (result.status !== 0 || !result.output.includes('No error has been found')) {
    throw new Error(`${tla}\n${result.output}`);
  }
  const distinct = [...result.output.matchAll(/(\d+) distinct states found/g)].at(-1);
  console.log(`PASS ${tla}${distinct ? ` ${distinct[1]} distinct states` : ''}`);
}
