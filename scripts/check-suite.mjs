import { runInherited } from '../kit/host-replay.mjs';

const model = 'scripts/check.mjs';
const libraryProfiles = [
  'SelectorStore', 'SelectorStore.alt', 'SelectorStoreCaller',
  'CacheRouter', 'CacheRouter.alt', 'CacheRouterCaller',
];
const withOptions = (...step) => ({ steps: [step], acceptsOptions: true });
const suite = (...steps) => ({ steps });
const suites = new Map([
  ['quick', withOptions(model, '--quick', '--jobs', '16', '--workers', '1')],
  ['gate', withOptions('kit/gate.mjs')],
  ['conformance', withOptions('kit/cli.mjs')],
  ['pairing', suite(['scripts/check-pairing.mjs'])],
  ['llp-refs', suite(['scripts/check-llp-refs.mjs'])],
  ['leaf-mutants', suite(['kit/leaf-self-test.mjs'])],
  ['self-test', suite(['kit/self-test.mjs'])],
  ['api-coverage', suite(['tree/l5/api-coverage/check.mjs'])],
  ['libraries', suite(
    [model, ...libraryProfiles.flatMap(profile => ['--only', profile])],
    ['tree/l5/library-contracts/check.mjs'],
  )],
  ['devtools', suite(
    [model, '--addon', 'devtools'],
    ['tree/addons/devtools/check-traces.mjs'],
  )],
]);
const args = process.argv.slice(2);
const usage = `Usage:
  pnpm check [model options]
  pnpm check <suite> [suite options]
  pnpm check explain <NNNN#bN|Module#Property|path/Module.tla#Property|Flight-case-ID>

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

  const [name, ...options] = args;
  if (name === undefined || name.startsWith('-')) return runNode([model, ...args]);

  const selected = suites.get(name);
  if (!selected || (options.length && !selected.acceptsOptions)) {
    console.error(selected ? `${name} takes no options.` : `Unknown check suite: ${name}`);
    console.error(usage);
    return 1;
  }

  for (const step of selected.steps) {
    const status = runNode([...step, ...options]);
    if (status !== 0) return status;
  }
  return 0;
}

function runNode(argv) {
  const { error, status } = runInherited(process.execPath, argv, { cwd: new URL('../', import.meta.url) });
  if (error) {
    console.error(error.message);
    return 1;
  }
  return status;
}

if (args[0] === 'explain') {
  const { proofLookup } = await import('./explain.mjs');
  const lines = args.length === 2 && (await proofLookup())(args[1]);
  if (lines) console.log(lines.join('\n'));
  else {
    console.error(args.length === 2 ? `Unknown proof: ${args[1]}` : 'explain takes exactly one proof key.');
    process.exitCode = 1;
  }
} else process.exitCode = run();
