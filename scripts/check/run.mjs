import { readFileSync } from 'node:fs';
import { runCheck } from '../../src/cli/check.mjs';
import { flightCases, traceCommands } from '../../src/flight/command.mjs';

function checkout(suites, suite) {
  suites.set('leaf-mutants', suite(['kit/controls/leaf-self-test.mjs']));
  suites.set('self-test', suite(['kit/controls/self-test.mjs']));
  suites.set('flight-traces', suite(...[...flightCases.values()]
    .filter(entry => entry.traceTemplates || entry.replayRule)
    .flatMap(entry => traceCommands(entry).map(args => ['conformance/flight/run.mjs', ...args]))));
  const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  const command = name => {
    const [bin, ...args] = scripts[name].split(' ');
    return ['node_modules/' + bin + '/bin/' + bin, ...args];
  };
  suites.set('style', suite(
    command('lint'), command('format:check'),
    ['scripts/check/acceptance/surface.mjs'],
    ['scripts/check/acceptance/derive.mjs'],
  ));
  const accepting = kind => [...suites].filter(([, suite]) => suite.options === kind).map(([name]) => name).join(' and ');
  return `Usage:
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
}

const args = process.argv.slice(2);
if (args[0] === 'explain') {
  if (args.length !== 2) {
    console.error('explain takes exactly one proof key.');
    process.exitCode = 1;
  } else {
    const { proofLookup } = await import('../../src/reference/lookup/explain.mjs');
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
} else process.exitCode = runCheck(args, checkout);
