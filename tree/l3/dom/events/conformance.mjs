import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

const run = promisify(execFile);
const suites = [
  ['listeners', 'listener-conformance.mjs'],
  ['plugins', 'plugin-conformance.mjs'],
  ['dispatch', 'dispatch-conformance.mjs'],
  ['priority', 'priority-conformance.mjs'],
  ['hydration', 'hydration-events-conformance.mjs'],
];

export async function gradeDOMEvents(variant) {
  const {source, mode, hostMode} = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(suites.map(async ([name, file]) => {
    const row = {id: `dom-events/${name}/${source}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant};
    try {
      const {stdout} = await run(process.execPath,
        [fileURLToPath(new URL(file, import.meta.url)), source, mode],
        {env: {...process.env, NODE_ENV: mode}, timeout: 20000});
      return {...row, status: 'PASS', observed: stdout.trim()};
    } catch (error) {
      return {...row, status: 'FAIL', finding: error.stderr?.trim() || error.message};
    }
  }));
}
