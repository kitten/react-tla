import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { constants } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const root = fileURLToPath(new URL('../', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('./flight-cases.json', import.meta.url), 'utf8'));
const cases = new Map(manifest.cases.map((entry) => [entry.id, entry]));
const help = `Usage:
  pnpm flight --list
  pnpm flight --describe <case>
  pnpm flight <case> [--mode development|production] [-- <case arguments>]

Use --describe to see the case's inputs, expected outcomes, and artifact requirements.
Arguments after -- retain the legacy launcher's spelling and order.
For cases with a legacy TLC jar, set REACT_TLA_ENGINE=legacy and pass the jar
before the report directory.`;

function argumentMatches(value, spec) {
  if (Array.isArray(spec)) return value !== '' && spec.includes(value);
  if (!value || value.startsWith('-')) return false;
  return !spec.endsWith(':integer') || /^[1-9]\d*$/.test(value);
}

function optional(spec) {
  return Array.isArray(spec) ? spec[0] === '' : spec.startsWith('?');
}

function fits(args, form, rest) {
  if (!form.length) return !args.length || Boolean(rest && args.every((value) => argumentMatches(value, rest)));
  const [spec, ...remainingForm] = form;
  const [value, ...remainingArgs] = args;
  return (value !== undefined && argumentMatches(value, spec) && fits(remainingArgs, remainingForm, rest))
    || (optional(spec) && fits(args, remainingForm, rest));
}

function formatArgument(spec) {
  if (Array.isArray(spec)) {
    const choices = spec.filter(Boolean).join('|');
    return optional(spec) ? `[${choices}]` : `(${choices})`;
  }
  return optional(spec) ? `[<${spec.slice(1)}>]` : `<${spec}>`;
}

function validateArgs(entry, args) {
  let forms = entry.forms ?? [entry.args];
  if (entry.jar) {
    const engine = process.env.REACT_TLA_ENGINE || 'everystate';
    if (!['everystate', 'legacy'].includes(engine)) {
      throw new Error('REACT_TLA_ENGINE must be legacy or everystate');
    }
    forms = forms.map((form) => [engine === 'legacy' ? 'tlc-jar' : '?tlc-jar', ...form]);
  }
  if (entry.flags && !argumentMatches(args[0], entry.args[0])) {
    throw new Error(`"${entry.id}" requires ${formatArgument(entry.args[0])} before its flags`);
  }
  if (entry.id === 'record-return' && args[1] && !args[1].startsWith('-')
      && !entry.args[1].includes(args[1])) {
    throw new Error('Select record or text before passing record-return case labels');
  }

  const positionals = [];
  const seenFlags = new Set();
  for (let i = 0; i < args.length; i++) {
    const value = args[i];
    if (!Object.hasOwn(entry.flags ?? {}, value)) {
      positionals.push(value);
      continue;
    }
    if (seenFlags.has(value)) throw new Error(`Duplicate case flag ${value}`);
    seenFlags.add(value);
    const parameter = entry.flags[value];
    if (parameter !== true && !argumentMatches(args[++i], parameter)) {
      throw new Error(`${value} requires ${formatArgument(parameter)}`);
    }
  }

  if (!forms.some((form) => fits(positionals, form, entry.rest))) {
    const usage = forms.map((form) => form.map(formatArgument).join(' ')).join(' or ');
    const flags = Object.entries(entry.flags ?? {}).map(([flag, parameter]) =>
      parameter === true ? `[${flag}]` : `[${flag} ${formatArgument(parameter)}]`);
    const expected = [usage, ...flags].filter(Boolean).join(' ') || 'no arguments';
    throw new Error(`Invalid arguments for "${entry.id}". Expected ${expected}${entry.rest ? ` [<${entry.rest}> ...]` : ''}.`);
  }
}

function run(argv) {
  if (!argv.length || (argv.length === 1 && argv[0] === '--help')) {
    console.log(help);
    return argv.length ? 0 : 2;
  }
  if (argv.length === 1 && argv[0] === '--list') {
    console.log([...cases.keys()].join('\n'));
    return 0;
  }

  const describing = argv[0] === '--describe';
  const [id, ...options] = describing ? argv.slice(1) : argv;
  const entry = cases.get(id);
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

  const script = `scripts/${entry.script}`;
  const isShell = entry.script.endsWith('.sh');
  const nodeArgs = caseArgs[0] === 'release' && entry.releaseNodeArgs ? entry.releaseNodeArgs : entry.nodeArgs ?? [];
  const { status, signal, error } = spawnSync(
    isShell ? 'sh' : process.execPath,
    [...(isShell ? [] : nodeArgs), script, ...caseArgs],
    { cwd: root, env: mode ? { ...process.env, NODE_ENV: mode } : process.env, stdio: 'inherit' },
  );
  if (error) throw error;
  return status ?? 128 + (constants.signals[signal] ?? 0);
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(`Flight runner: ${error.message}`);
  process.exitCode = 2;
}
