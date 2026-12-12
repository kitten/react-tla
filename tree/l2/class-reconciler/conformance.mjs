import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {observeQueue} from '../../l0/class-queue/conformance.mjs';
import {observeLifecycle, observePure} from '../../l1/class-lifecycle/conformance.mjs';

const run = promisify(execFile);
const suites = {
  'queue-and-composition': observeQueue,
  lifecycle: observeLifecycle,
  'pure-comparison': observePure,
};

export async function gradeClassComponents(variant) {
  const {source, mode, hostMode} = variant;
  return Promise.all(Object.keys(suites).map(async name => {
    const row = {id: `class-components/${name}/${source}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant};
    try {
      const {stdout} = await run(process.execPath,
        [fileURLToPath(import.meta.url), name, source, mode, hostMode],
        {env: {...process.env, NODE_ENV: mode}, timeout: 20000});
      return {...row, status: 'PASS', observed: JSON.parse(stdout)};
    } catch (error) {
      return {...row, status: 'FAIL', finding: error.stderr?.trim() || error.message};
    }
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [name, source, mode, hostMode] = process.argv.slice(2);
  if (!Object.hasOwn(suites, name) || process.env.NODE_ENV !== mode ||
      !['main', 'release'].includes(source) || !['development', 'production'].includes(mode) ||
      !['mutation', 'persistence'].includes(hostMode)) throw Error('Invalid class fixture command');
  console.log(JSON.stringify(await suites[name]({source, mode, hostMode})));
}
