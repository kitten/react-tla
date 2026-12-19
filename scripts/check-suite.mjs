import { existsSync, readFileSync } from 'node:fs';
import { builtReactStampMessage, hasBuiltReactStamp } from '../harness/adapter/load-react.mjs';
import { runInherited } from '../kit/host-replay.mjs';
import { flightCases, traceCommands } from './flight/command.mjs';

const model = 'scripts/check.mjs';
const libraryProfiles = [
  'SelectorStore', 'SelectorStore.alt', 'SelectorStoreCaller',
  'CacheRouter', 'CacheRouter.alt', 'CacheRouterCaller',
];
const withOptions = (options, ...step) => ({ options, steps: [step] });
const defaults = withOptions('model', model);
const suite = (...steps) => ({ steps });
const suites = new Map([
  ['quick', withOptions('model', model, '--quick', '--jobs', '16', '--workers', '1')],
  ['gate', withOptions('report', 'kit/reporting/gate.mjs')],
  ['conformance', withOptions('report', 'kit/reporting/cli.mjs')],
  ['pairing', suite(['scripts/reference/check-pairing.mjs'])],
  ['llp-refs', suite(['scripts/reference/check-llp-refs.mjs'])],
  ['leaf-mutants', suite(['kit/controls/leaf-self-test.mjs'])],
  ['self-test', suite(['kit/controls/self-test.mjs'])],
  ['api-coverage', suite(['tree/l5/api-coverage/check.mjs'])],
  ['libraries', suite(
    [model, ...libraryProfiles.flatMap(profile => ['--only', profile])],
    ['tree/l5/library-contracts/check.mjs'],
  )],
  ['devtools-discovery', suite(['tree/addons/devtools/discovery.mjs'])],
  ['devtools-extension', suite(['tree/addons/devtools/extension.mjs'])],
  ['devtools-fusebox', suite(['tree/addons/devtools/fusebox.mjs'])],
  ['devtools-shell', suite(['tree/addons/devtools/shell.mjs'])],
  ['devtools-launcher', suite(['tree/addons/devtools/launcher.mjs'])],
  ['devtools-socket', suite(['tree/addons/devtools/socket.mjs'])],
  ['devtools-steps', suite(['tree/addons/devtools/steps.mjs'])],
  ['devtools-inline', suite(['tree/addons/devtools/inline.mjs'])],
  ['devtools-backend', suite(['tree/addons/devtools/attachments.mjs'], ['tree/addons/devtools/session.mjs'])],
  ['devtools', suite(
    [model, '--addon', 'devtools'],
    ['tree/addons/devtools/check-traces.mjs'],
    ['tree/addons/devtools/debug-labels.mjs', 'development'],
    ['tree/addons/devtools/debug-labels.mjs', 'production'],
  )],
]);
// Run each fixture in its own process, just as the individual suites do.
suites.set('devtools-all', suite(...[...suites]
  .filter(([name]) => name === 'devtools' || name.startsWith('devtools-'))
  .flatMap(([, group]) => group.steps)));
suites.set('flight-traces', suite(...[...flightCases.values()]
  .filter(entry => entry.traceTemplates || entry.replayRule)
  .flatMap(entry => traceCommands(entry).map(args => ['scripts/flight/run.mjs', ...args]))));

const accepting = kind => [...suites].filter(([, suite]) => suite.options === kind).map(([name]) => name).join(' and ');
const args = process.argv.slice(2);
const installed = process.env.REACT_TLA_BIN === '1';
if (!installed) {
  const { scripts } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const command = name => {
    const [bin, ...args] = scripts[name].split(' ');
    return ['node_modules/' + bin + '/bin/' + bin, ...args];
  };
  suites.set('style', suite(
    command('lint'), command('format:check'),
    ['scripts/acceptance/surface.mjs'],
    ['scripts/acceptance/derive.mjs'],
  ));
}
const usage = installed ? `Usage:
  react-tla check [model options]
  react-tla check quick [model options]
  react-tla explain <key>
  react-tla conformance --help

Model options include --list, --only <selector>, --addon <addon>, --quick,
--jobs <n>, --workers <n>, --timings and --timings-json <path>.
Example: react-tla check --only l0/hook-dispatch/UseReducerBailout.cfg
Build-dependent suites require the source workspace.` : `Usage:
  pnpm check [model options]
  pnpm check <suite> [suite options]
  pnpm check devtools-all   (after pnpm build react and pnpm build devtools)
  pnpm check flight-traces  (after pnpm build react and pnpm build flight)
  pnpm check explain <NNNN#bN|Module#Property|path/Module.tla#Property|Module#Operator|PublicModule|Flight-case-ID|conformance-check-ID|API|R-NNN|rulings|category|coverage|coverage/group|GNN|package>

Model options include --list, --only <selector>, --addon <addon>, --quick,
--jobs <n>, --workers <n>, --timings and --timings-json <path>.
Suites: ${[...suites.keys()].join(', ')}.
${accepting('model')} takes model options. ${accepting('report')} take report options such as
--source, --mode, --host and --per-change; conformance also accepts
--leaf <name>, --adapter <path>, --adapter-version <ver>, --projection drained and --report <path>.`;

const requiresBuiltReact = new Set(['leaf-mutants', 'self-test']);

function run() {
  if (args.length === 1 && (args[0] === '--help' || args[0] === '-h')) {
    console.log(usage);
    return 0;
  }

  const name = args[0];
  const named = name !== undefined && !name.startsWith('-');
  const selected = named ? suites.get(name) : defaults;
  const options = named ? args.slice(1) : args;
  if (!selected || (options.length && !selected.options)) {
    console.error(selected ? `${name} takes no options.` : `Unknown check suite: ${name}`);
    console.error(usage);
    return 1;
  }

  if (installed && (name === 'flight-traces' || name === 'api-coverage' || name === 'libraries' ||
      name?.startsWith('devtools')) && !hasBuiltReactStamp()) {
    console.error(name + ' requires the source checkout with prepared ' +
      (name.startsWith('devtools') ? 'DevTools' : 'React and Flight') + ' inputs. For installed models use react-tla check --list.');
    return 1;
  }
  if (named && requiresBuiltReact.has(name) &&
      (!hasBuiltReactStamp() || !existsSync(new URL('../mutants/react/make.mjs', import.meta.url)))) {
    console.error(builtReactStampMessage);
    return 1;
  }

  for (const step of selected.steps) {
    const { error, status } = runInherited({
      executable: process.execPath, argv: [...step, ...options], cwd: new URL('../', import.meta.url),
    });
    if (error) {
      console.error(error.message);
      return 1;
    }
    if (status !== 0) return status;
  }
  return 0;
}

if (args[0] === 'explain') {
  if (args.length !== 2) {
    console.error('explain takes exactly one proof key.');
    process.exitCode = 1;
  } else {
    const { proofLookup } = await import('./reference/explain.mjs');
    try {
      const lookup = await proofLookup({ workspace: true });
      const lines = lookup(args[1]);
      if (lines) console.log(lines.join('\n'));
      else {
        console.error(lookup.unknownProof(args[1]));
        process.exitCode = 1;
      }
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
} else process.exitCode = run();
