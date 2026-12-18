import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, delimiter, join } from 'node:path';
import {checkedFiles, rememberRun} from './evidence.mjs';
import { readConfig, moduleImports, engine, everystatePackage, legacyPackage } from './specs.mjs';

// The native everystate binary. Its WebAssembly fallback prints JSON, not
// TLC output, so a platform without a binary needs REACT_TLA_ENGINE=legacy.
function everystateBinary() {
  const file = join(everystatePackage, 'native', `${process.platform}-${process.arch}`,
    process.platform === 'win32' ? 'everystate.exe' : 'everystate');
  if (!existsSync(file)) throw new Error(`No everystate binary for ${process.platform}-${process.arch}; set REACT_TLA_ENGINE=legacy`);
  return file;
}
const isEverystate = (file) => /^everystate(?:\.exe)?$/.test(basename(file));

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

// Java and the tla-ts CLI take the library path as a JVM property before the
// main class; the tla-ts CLI also accepts the Java form. everystate takes the
// same property as an option. Without TLA_CHECKER, model checks run on
// everystate, or on tla-ts 0.0.10 with REACT_TLA_ENGINE=legacy.
export function checkerCommand(tla, config, workers, libraries = [], override = process.env.TLA_CHECKER?.trim()) {
  let command;
  if (override) command = splitCommand(override);
  else if (engine === 'legacy') command = [join(legacyPackage, 'dist/cli.js')];
  else command = [everystateBinary()];
  const native = isEverystate(command[0]);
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
    else if (native) command.push(flag);
    else if (script) command.push(flag, 'tlc2.TLC');
    else throw new Error('TLA_CHECKER must name tlc2.TLC, -jar or everystate to take a module library');
  }
  const [executable, ...prefix] = command;
  return { executable, args: [...prefix, '-workers', String(workers), '-config', config, tla] };
}

function interrupted(signal, output) {
  return new Error(`Checker terminated by ${signal}\n${output}`);
}

export function checkModule(tla, config, cwd, workers = 1, libraries = []) {
  const { executable, args } = checkerCommand(tla, config, workers, libraries);
  const files = checkedFiles(tla, config, cwd, libraries, moduleImports, readConfig);
  const result = spawnSync(executable, args, { cwd, encoding: 'utf8' });
  if (result.error) throw result.error;
  const output = result.stdout + result.stderr;
  if (result.signal) throw interrupted(result.signal, output);
  return rememberRun({ status: result.status, output }, files);
}

export function checkModuleAsync(tla, config, cwd, workers = 1, libraries = []) {
  const { executable, args } = checkerCommand(tla, config, workers, libraries);
  const files = checkedFiles(tla, config, cwd, libraries, moduleImports, readConfig);
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, { cwd });
    let output = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', reject);
    child.on('close', (status, signal) => {
      if (signal) reject(interrupted(signal, output));
      else resolve(rememberRun({ status, output }, files));
    });
  });
}
