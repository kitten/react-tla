import { spawn, spawnSync } from 'node:child_process';
import { delimiter, join } from 'node:path';
import { tlaPackage } from './specs.mjs';

function splitCommand(command) {
  const parts = [];
  let word = '';
  let quote;
  let started = false;
  for (let i = 0; i < command.length; i++) {
    const character = command[i];
    if (character === quote) {
      quote = undefined;
    } else if (!quote && (character === '"' || character === "'")) {
      quote = character;
      started = true;
    } else if (character === '\\' && quote !== "'" && i + 1 < command.length) {
      word += command[++i];
      started = true;
    } else if (!quote && /\s/.test(character)) {
      if (started) parts.push(word);
      word = '';
      started = false;
    } else {
      word += character;
      started = true;
    }
  }
  if (quote) throw new Error('Unclosed quote in TLA_CHECKER');
  if (started) parts.push(word);
  return parts;
}

// Both Java and the tla-ts CLI take the library path as a JVM property
// before the main class; the tla-ts CLI also accepts the Java form.
export function checkerCommand(tla, config, workers, libraries = [], override = process.env.TLA_CHECKER?.trim()) {
  let command = override ? splitCommand(override) : [join(tlaPackage, 'dist/cli.js')];
  const script = /\.[cm]?js$/.test(command[0]);
  if (script) command = [process.execPath, ...command];
  if (libraries.length) {
    if (libraries.some((dir) => !dir || dir.includes(delimiter))) throw new Error(`Invalid module library ${libraries}`);
    if (command.some((word) => word.startsWith('-DTLA-Library='))) {
      throw new Error('TLA_CHECKER sets TLA-Library; the checker sets it per module');
    }
    const flag = `-DTLA-Library=${libraries.join(delimiter)}`;
    const main = command.findIndex((word) => word === 'tlc2.TLC' || word === '-jar');
    if (main > 0) command.splice(main, 0, flag);
    else if (script) command.push(flag, 'tlc2.TLC');
    else throw new Error('TLA_CHECKER must name tlc2.TLC or -jar to take a module library');
  }
  const [executable, ...prefix] = command;
  return { executable, args: [...prefix, '-workers', String(workers), '-config', config, tla] };
}

export function checkModule(tla, config, cwd, workers = 1, libraries = []) {
  const { executable, args } = checkerCommand(tla, config, workers, libraries);
  const result = spawnSync(executable, args, { cwd, encoding: 'utf8' });
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout + result.stderr };
}

export function checkModuleAsync(tla, config, cwd, workers = 1, libraries = []) {
  const { executable, args } = checkerCommand(tla, config, workers, libraries);
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd });
    let output = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, output }));
  });
}
