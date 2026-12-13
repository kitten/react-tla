import { spawnSync } from 'node:child_process';
import { constants } from 'node:os';

const model = 'scripts/check.mjs';
const libraryProfiles = [
  'SelectorStore', 'SelectorStore.alt', 'SelectorStoreCaller',
  'CacheRouter', 'CacheRouter.alt', 'CacheRouterCaller',
];
const suites = new Map([
  ['quick', [[model, '--quick', '--jobs', '16', '--workers', '1']]],
  ['gate', [['kit/gate.mjs']]],
  ['conformance', [['kit/cli.mjs']]],
  ['pairing', [['scripts/check-pairing.mjs']]],
  ['llp-refs', [['scripts/check-llp-refs.mjs']]],
  ['leaf-mutants', [['kit/leaf-self-test.mjs']]],
  ['self-test', [['kit/self-test.mjs']]],
  ['api-coverage', [['tree/l5/api-coverage/check.mjs']]],
  ['libraries', [
    [model, ...libraryProfiles.flatMap(profile => ['--only', profile])],
    ['tree/l5/library-contracts/check.mjs'],
  ]],
  ['devtools', [
    [model, '--addon', 'devtools'],
    ['tree/addons/devtools/check-traces.mjs'],
  ]],
]);
const acceptsOptions = new Set(['quick', 'gate', 'conformance']);
const args = process.argv.slice(2);
const usage = `Usage:
  pnpm check [model options]
  pnpm check <suite> [suite options]

Model options include --list, --only <selector>, --addon <addon>, --quick,
--jobs <n>, --workers <n>, --timings and --timings-json <path>.
Suites: ${[...suites.keys()].join(', ')}.
quick takes model options. gate and conformance take report options such as
--source, --mode, --host and --per-change.`;

function run() {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage);
    return 0;
  }

  if (args.length === 0 || args[0].startsWith('-')) {
    return runNode([model, ...args]);
  }

  const [name, ...options] = args;
  const steps = suites.get(name);
  if (!steps || (options.length && !acceptsOptions.has(name))) {
    console.error(steps ? `${name} takes no options.` : `Unknown check suite: ${name}`);
    console.error(usage);
    return 1;
  }

  for (const step of steps) {
    const status = runNode([...step, ...options]);
    if (status !== 0) return status;
  }
  return 0;
}

function runNode(argv) {
  const { error, status, signal } = spawnSync(process.execPath, argv, {
    cwd: new URL('../', import.meta.url),
    stdio: 'inherit',
  });
  if (error) {
    console.error(error.message);
    return 1;
  }
  return status ?? (128 + constants.signals[signal]);
}

process.exitCode = run();
