import { existsSync } from 'node:fs';
import { builtReactStampMessage, hasBuiltReactStamp } from '../../harness/adapter/load-react.mjs';
import { runInherited } from '../../kit/host-replay.mjs';
import { isEntry } from '../../kit/entry.mjs';

const model = 'src/cli/model-check.mjs';
const libraryProfiles = [
  'SelectorStore',
  'SelectorStore.alt',
  'SelectorStoreCaller',
  'CacheRouter',
  'CacheRouter.alt',
  'CacheRouterCaller',
];
const withOptions = (options, ...step) => ({ options, steps: [step] });
const defaults = withOptions('model', model);
const suite = (...steps) => ({ steps });
const sharedSuites = new Map([
  ['quick', withOptions('model', model, '--quick', '--jobs', '16', '--workers', '1')],
  ['gate', withOptions('report', 'kit/reporting/gate.mjs')],
  ['conformance', withOptions('report', 'kit/reporting/cli.mjs')],
  ['pairing', suite(['src/reference/verification/check-pairing.mjs'])],
  ['llp-refs', suite(['src/reference/verification/check-llp-refs.mjs'])],
  ['leaf-mutants', suite(['kit/controls/leaf-self-test.mjs'])],
  ['self-test', suite(['kit/controls/self-test.mjs'])],
  ['api-coverage', suite(['tree/l5/api-coverage/check.mjs'])],
  [
    'libraries',
    suite(
      [model, ...libraryProfiles.flatMap(profile => ['--only', profile])],
      ['tree/l5/library-contracts/check.mjs'],
    ),
  ],
  ['devtools-discovery', suite(['tree/addons/devtools/discovery.mjs'])],
  ['devtools-extension', suite(['tree/addons/devtools/extension.mjs'])],
  ['devtools-fusebox', suite(['tree/addons/devtools/fusebox.mjs'])],
  ['devtools-shell', suite(['tree/addons/devtools/shell.mjs'])],
  ['devtools-launcher', suite(['tree/addons/devtools/launcher.mjs'])],
  ['devtools-socket', suite(['tree/addons/devtools/socket.mjs'])],
  ['devtools-steps', suite(['tree/addons/devtools/steps.mjs'])],
  ['devtools-inline', suite(['tree/addons/devtools/inline.mjs'])],
  [
    'devtools-backend',
    suite(['tree/addons/devtools/attachments.mjs'], ['tree/addons/devtools/session.mjs']),
  ],
  [
    'devtools',
    suite(
      [model, '--addon', 'devtools'],
      ['tree/addons/devtools/check-traces.mjs'],
      ['tree/addons/devtools/debug-labels.mjs', 'development'],
      ['tree/addons/devtools/debug-labels.mjs', 'production'],
    ),
  ],
]);
// Run each fixture in its own process, just as the individual sharedSuites do.
sharedSuites.set(
  'devtools-all',
  suite(
    ...[...sharedSuites]
      .filter(([name]) => name === 'devtools' || name.startsWith('devtools-'))
      .flatMap(([, group]) => group.steps),
  ),
);
const installedUsage = `Usage:
  react-tla check [model options]
  react-tla check quick [model options]
  react-tla explain <key>
  react-tla conformance --help

Model options include --list, --only <selector>, --addon <addon>, --quick,
--jobs <n>, --workers <n>, --timings and --timings-json <path>.
Example: react-tla check --only l0/hook-dispatch/UseReducerBailout.cfg
Build-dependent suites require the source workspace.`;

const requiresBuiltReact = new Set(['leaf-mutants', 'self-test']);

export function runCheck(args, checkout) {
  const installed = !checkout;
  const suites = new Map(sharedSuites);
  const usage = checkout ? checkout(suites, suite) : installedUsage;
  if (installed && args[0] === 'flight-traces') {
    console.error(
      'flight-traces requires the source checkout with prepared React and Flight inputs. For installed models use react-tla check --list.',
    );
    return 1;
  }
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

  if (
    installed &&
    (name === 'api-coverage' || name === 'libraries' || name?.startsWith('devtools')) &&
    !hasBuiltReactStamp()
  ) {
    console.error(
      name +
        ' requires the source checkout with prepared ' +
        (name.startsWith('devtools') ? 'DevTools' : 'React and Flight') +
        ' inputs. For installed models use react-tla check --list.',
    );
    return 1;
  }
  if (
    named &&
    requiresBuiltReact.has(name) &&
    (!hasBuiltReactStamp() || !existsSync(new URL('../../mutants/react/make.mjs', import.meta.url)))
  ) {
    console.error(builtReactStampMessage);
    return 1;
  }

  for (const step of selected.steps) {
    const { error, status } = runInherited({
      executable: process.execPath,
      argv: [...step, ...options],
      cwd: new URL('../../', import.meta.url),
    });
    if (error) {
      console.error(error.message);
      return 1;
    }
    if (status !== 0) return status;
  }
  return 0;
}

if (isEntry(import.meta.url)) process.exitCode = runCheck(process.argv.slice(2));
