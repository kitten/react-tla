import {fileURLToPath} from 'node:url';
import { observeText } from '../../../../kit/host-replay.mjs';

const suites = [
  ['listeners', 'listener-conformance.mjs', '21 registrations and duplicate control'],
  ['plugins', 'plugin-conformance.mjs', '7 plugin deliveries and reversed extraction control'],
  ['dispatch', 'dispatch-conformance.mjs', '15 dispatch traces and reversed portal control'],
  ['priority', 'priority-conformance.mjs', 'four priority and flush traces and early-flush control'],
  ['hydration', 'hydration-events-conformance.mjs', 'four hydration traces and stale replay control'],
];

export const fixtures = Object.freeze(suites.map(([name]) => name));

export function matchesDOMEventReceipt(name, {source, mode, observed}) {
  const suite = suites.find(([id]) => id === name);
  return !!suite && observed === `PASS ${source}/${mode}: ${suite[2]}`;
}

export async function gradeDOMEvents(variant) {
  const {source, mode, hostMode} = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(suites.map(async ([name, file]) => {
    const row = {id: `dom-events/${name}/${source}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant};
    try {
      const stdout = await observeText(
        fileURLToPath(new URL(file, import.meta.url)), [source, mode], mode, { timeout: 20000 });
      const observed = stdout.trim();
      if (!matchesDOMEventReceipt(name, {source, mode, observed})) {
        return {...row, status: 'FAIL', observed, finding: 'Missing or incorrect DOM event suite result'};
      }
      return {...row, status: 'PASS', observed};
    } catch (error) {
      return {...row, status: 'FAIL', finding: error.stderr?.trim() || error.message};
    }
  }));
}
