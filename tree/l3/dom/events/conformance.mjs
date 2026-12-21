import {fileURLToPath} from 'node:url';
import { observeText } from '../../../../kit/host-replay.mjs';

const suites = [
  ['listeners', 'listener-conformance.mjs'],
  ['plugins', 'plugin-conformance.mjs'],
  ['dispatch', 'dispatch-conformance.mjs'],
  ['priority', 'priority-conformance.mjs'],
  ['hydration', 'hydration-events-conformance.mjs'],
];

export const fixtures = Object.freeze(suites.map(([name]) => name));

export async function gradeDOMEvents(variant) {
  const {source, mode, hostMode} = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(suites.map(async ([name, file]) => {
    const row = {id: `dom-events/${name}/${source}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant};
    try {
      const stdout = await observeText(
        fileURLToPath(new URL(file, import.meta.url)), [source, mode], mode, { timeout: 20000 });
      return {...row, status: 'PASS', observed: stdout.trim()};
    } catch (error) {
      return {...row, status: 'FAIL', finding: error.stderr?.trim() || error.message};
    }
  }));
}
