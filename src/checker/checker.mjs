import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, delimiter, isAbsolute, join, resolve, sep } from 'node:path';
import {checkedFiles, libraryPaths, rememberRun} from './evidence.mjs';
import { moduleImports, everystatePackage } from './specs.mjs';

// The native binary supplies the text diagnostics read by the verdict API.
function everystateBinary() {
  const file = join(everystatePackage, 'native', `${process.platform}-${process.arch}`,
    process.platform === 'win32' ? 'everystate.exe' : 'everystate');
  return existsSync(file) ? file : fileURLToPath(new URL('../models/engine/wasm-cli.mjs', import.meta.url));
}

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

// A custom binary or wrapper receives the same arguments as native everystate.
export function checkerCommand(tla, config, workers, libraries = [], override = process.env.TLA_CHECKER?.trim()) {
  const command = override ? splitCommand(override) : [everystateBinary()];
  if (!command[0] || /^(?:java|tlc|tla|tla-ts)(?:\.exe)?$/i.test(basename(command[0])) ||
      command.includes('tlc2.TLC') || command.includes('-jar')) {
    throw new Error('TLA_CHECKER must name an everystate binary or wrapper');
  }
  if (/\.[cm]?js$/.test(command[0])) command.unshift(process.execPath);
  if (libraries.length) {
    if (libraries.some((dir) => !dir || dir.includes(delimiter))) throw new Error(`Invalid module library ${libraries}`);
    if (command.some((word) => word.startsWith('-DTLA-Library='))) {
      throw new Error('TLA_CHECKER sets TLA-Library; the checker sets it per module');
    }
    command.push(`-DTLA-Library=${libraries.join(delimiter)}`);
  }
  const [executable, ...prefix] = command;
  return { executable, args: [...prefix, '-workers', String(workers), '-config', config, tla] };
}

function interrupted(signal, output) {
  return new Error(`Checker terminated by ${signal}\n${output}`);
}

function inputGuard(tla, config, cwd, libraries) {
  function snapshot() {
    const identities = [];
    const files = checkedFiles(tla, config, cwd, libraries, moduleImports, (path, encoding) => {
      const {dev, ino, ctimeNs, mtimeNs} = statSync(path, {bigint: true});
      identities.push([path, dev, ino, ctimeNs, mtimeNs]);
      return readFileSync(path, encoding);
    });
    return {files, identities};
  }
  const initial = snapshot();
  return result => {
    if (!isDeepStrictEqual(initial, snapshot())) {
      throw new Error(`Checker inputs changed during execution of ${tla} with ${config}\n${result.output}`);
    }
    return rememberRun(result, initial.files);
  };
}

// Resolve through the last parent traversal before normalizing a path.
// A directory link followed by ".." refers to the target's parent.
function physicalParents(path, cwd) {
  const parts = path.split(process.platform === 'win32' ? /[\\/]/ : '/');
  const last = parts.lastIndexOf('..');
  if (last < 0) return path;
  const parent = parts.slice(0, last + 1).join(sep);
  const absolute = isAbsolute(parent) ? parent : (cwd ?? process.cwd()) + sep + parent;
  return join(realpathSync.native(absolute), ...parts.slice(last + 1));
}

// Resolve native everystate's shorthand once. The WASM driver and both
// snapshots must receive exactly the paths passed to the checker.
function prepare(tla, config, cwd, workers, libraries) {
  if (cwd) cwd = physicalParents(cwd);
  tla = physicalParents(tla, cwd);
  config = physicalParents(config, cwd);
  if (!tla.endsWith('.tla')) tla += '.tla';
  if (!config.endsWith('.cfg') && !existsSync(resolve(cwd ?? '.', config))) config += '.cfg';
  const command = checkerCommand(tla, config, workers, libraries);
  const prefix = '-DTLA-Library=';
  command.args = command.args.map((arg, i) => {
    if (i >= command.args.length - 2 || !arg.startsWith(prefix)) return arg;
    return prefix + arg.slice(prefix.length).split(delimiter).map(dir => physicalParents(dir, cwd)).join(delimiter);
  });
  // TLA_CHECKER may supply the library flags when the caller supplies none.
  const paths = libraryPaths(command.args.slice(0, -2));
  return {...command, record: inputGuard(tla, config, cwd, paths)};
}

export function checkModule(tla, config, cwd, workers = 1, libraries = []) {
  const { executable, args, record } = prepare(tla, config, cwd, workers, libraries);
  const result = spawnSync(executable, args, { cwd, encoding: 'utf8' });
  if (result.error) throw result.error;
  const output = result.stdout + result.stderr;
  if (result.signal) throw interrupted(result.signal, output);
  return record({ status: result.status, output });
}

export function checkModuleAsync(tla, config, cwd, workers = 1, libraries = []) {
  const { executable, args, record } = prepare(tla, config, cwd, workers, libraries);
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
      else resolve({ status, output });
    });
  }).then(record);
}
