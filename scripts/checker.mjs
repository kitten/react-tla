import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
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

export function checkModule(tla, config, cwd) {
  const override = process.env.TLA_CHECKER?.trim();
  let command = override ? splitCommand(override) : [join(tlaPackage, 'dist/cli.js')];
  if (/\.[cm]?js$/.test(command[0])) command = [process.execPath, ...command];
  const [executable, ...prefix] = command;
  const result = spawnSync(executable, [...prefix, '-workers', '1', '-config', config, tla], {
    cwd,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  return { status: result.status, output: result.stdout + result.stderr };
}
