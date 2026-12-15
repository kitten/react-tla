import { parseArgs } from 'node:util';

import { modelEngine, runInherited } from '../kit/host-replay.mjs';
import { flightCases, flightCommand } from './flight/command.mjs';

const helpModes = [...new Set([...flightCases.values()].flatMap(entry => entry.modes ?? []))];
const help = `Usage:
  pnpm flight --list
  pnpm flight --describe <case>
  pnpm flight <case> [--mode ${helpModes.join('|')}] [-- <case arguments>]

Use --describe to see the case's inputs, expected outcomes, and artifact requirements.
Pass case arguments after -- in the order shown by --describe.
For cases with a legacy TLC jar, set REACT_TLA_ENGINE=legacy and pass the jar
before the report directory.`;

function argument(spec) {
  if (Array.isArray(spec)) {
    const choices = spec.filter(Boolean).join('|');
    const optional = spec[0] === '';
    return { optional, label: optional ? `[${choices}]` : `(${choices})`,
      matches: value => value !== '' && spec.includes(value) };
  }
  const optional = spec.startsWith('?');
  return { optional, label: optional ? `[<${spec.slice(1)}>]` : `<${spec}>`,
    matches: value => Boolean(value) && !value.startsWith('-')
      && (!spec.endsWith(':integer') || /^[1-9]\d*$/.test(value)) };
}

function fits(args, form, rest) {
  if (!form.length) return !args.length || (rest && args.every(rest.matches));
  const [first, ...remaining] = form;
  return (first.matches(args[0]) && fits(args.slice(1), remaining, rest))
    || (first.optional && fits(args, remaining, rest));
}

function validateArgs(entry, args) {
  const forms = (entry.forms ?? [entry.args]).map(form => form.map(argument));
  if (entry.jar) {
    const engine = modelEngine(process.env.REACT_TLA_ENGINE, () => 'REACT_TLA_ENGINE must be legacy or everystate');
    const jar = argument(engine === 'legacy' ? 'tlc-jar' : '?tlc-jar');
    for (const form of forms) form.unshift(jar);
  }
  const rest = entry.rest && argument(entry.rest);
  const flags = new Map(Object.entries(entry.flags ?? {}).map(([flag, param]) =>
    [flag, param === true ? null : argument(param)]));
  const [first, second] = forms[0];
  if (flags.size && !first.matches(args[0])) {
    throw new Error(`"${entry.id}" requires ${first.label} before its flags`);
  }
  if (entry.id === 'record-return' && args[1] && !args[1].startsWith('-') && !second.matches(args[1])) {
    throw new Error('Select record or text before passing record-return case labels');
  }

  const positionals = [];
  const seen = new Set();
  for (let i = 0; i < args.length; i++) {
    const value = args[i];
    if (!flags.has(value)) positionals.push(value);
    else {
      if (seen.has(value)) throw new Error(`Duplicate case flag ${value}`);
      seen.add(value);
      const param = flags.get(value);
      if (param && !param.matches(args[++i])) throw new Error(`${value} requires ${param.label}`);
    }
  }
  if (!forms.some(form => fits(positionals, form, rest))) {
    const usage = forms.map(form => form.map(arg => arg.label).join(' ')).join(' or ');
    const options = [...flags].map(([flag, param]) => param ? `[${flag} ${param.label}]` : `[${flag}]`);
    const expected = [usage, ...options].filter(Boolean).join(' ') || 'no arguments';
    throw new Error(`Invalid arguments for "${entry.id}". Expected ${expected}${rest ? ` [${rest.label} ...]` : ''}.`);
  }
}

function run(argv) {
  if (!argv.length || (argv.length === 1 && argv[0] === '--help')) {
    console.log(help);
    return argv.length ? 0 : 2;
  }
  if (argv.length === 1 && argv[0] === '--list') {
    console.log([...flightCases.keys()].join('\n'));
    return 0;
  }

  const describing = argv[0] === '--describe';
  const [id, ...options] = describing ? argv.slice(1) : argv;
  const entry = flightCases.get(id);
  if (!entry) throw new Error(`Unknown Flight case ${JSON.stringify(id ?? '')}. Use --list to see case IDs.`);
  if (describing) {
    if (options.length) throw new Error('--describe takes exactly one case ID');
    console.log(JSON.stringify(entry, null, 2));
    return 0;
  }

  const separator = options.indexOf('--');
  const caseArgs = separator < 0 ? [] : options.slice(separator + 1);
  const { values } = parseArgs({
    args: separator < 0 ? options : options.slice(0, separator),
    options: { mode: { type: 'string', multiple: true } },
  });
  const modes = values.mode ?? [];
  if (modes.length > 1) throw new Error('Pass --mode once');
  let [mode] = modes;
  if (entry.mode === 'external') {
    if (!mode && entry.modes.length === 1) [mode] = entry.modes;
    if (!entry.modes.includes(mode)) throw new Error(`"${id}" requires --mode ${entry.modes.join('|')}`);
  } else if (mode !== undefined) {
    throw new Error(`"${id}" does not take --mode`);
  }
  validateArgs(entry, caseArgs);
  if (entry.id === 'object-stream-delivery') {
    const development = caseArgs.includes('--development') || caseArgs.includes('--development-timing');
    if (development !== (mode === 'development')) {
      throw new Error('Development requires --development or --development-timing, and production takes neither');
    }
  }
  if (entry.id === 'object-stream-empty-text' && caseArgs.includes('--timing') && mode !== 'development') {
    throw new Error('--timing requires development mode');
  }
  if (entry.id === 'native-constructor-completion' && caseArgs[0] === 'pin' && mode !== 'production') {
    throw new Error('The pinned native-constructor case requires production mode');
  }

  const { status, error } = runInherited(flightCommand(entry, caseArgs, { mode }), { unknownSignal: 0 });
  if (error) throw error;
  return status;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(`Flight runner: ${error.message}`);
  process.exitCode = 2;
}
