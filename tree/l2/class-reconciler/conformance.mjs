import { isEntry } from '../../../kit/entry.mjs';
import {fileURLToPath} from 'node:url';
import {observeQueue} from '../../l0/class-queue/conformance.mjs';
import {observeLifecycle, observePure} from '../../l1/class-lifecycle/conformance.mjs';
import { observeJson } from '../../../kit/host-replay.mjs';

const suites = {
  'queue-and-composition': observeQueue,
  lifecycle: observeLifecycle,
  'pure-comparison': observePure,
};

export const fixtures = Object.freeze(Object.keys(suites));

export async function gradeClassComponents(variant) {
  const {source, mode, hostMode} = variant;
  return Promise.all(Object.keys(suites).map(async name => {
    const row = {id: `class-components/${name}/${source}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant};
    try {
      const observed = await observeJson(fileURLToPath(import.meta.url), [name, source, mode, hostMode], mode, { timeout: 20000 });
      return {...row, status: 'PASS', observed};
    } catch (error) {
      return {...row, status: 'FAIL', finding: error.stderr?.trim() || error.message};
    }
  }));
}

if (isEntry(import.meta.url)) {
  const [name, source, mode, hostMode] = process.argv.slice(2);
  if (!Object.hasOwn(suites, name) || process.env.NODE_ENV !== mode ||
      !['main', 'release'].includes(source) || !['development', 'production'].includes(mode) ||
      !['mutation', 'persistence'].includes(hostMode)) throw Error('Invalid class fixture command');
  console.log(JSON.stringify(await suites[name]({source, mode, hostMode})));
}
