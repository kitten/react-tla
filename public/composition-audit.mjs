import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { readConfig } from '../scripts/parse-config.mjs';
import { compositionRegister } from './composition-register.mjs';
import { productBinding } from './composition-profiles.mjs';

function configuration(value) {
  if (typeof value !== 'string') return value;
  const text = value.endsWith('.cfg') && existsSync(value) ? readFileSync(value, 'utf8') : value;
  return readConfig(text);
}

// A changed entry predicate, constraint, override or omitted progress property
// changes the obligations. Extra monitors are allowed only on the exact joint
// binding, whose generated aliases are closed before the appended definitions.
export function compatibleConfig(expected, value, joint = false) {
  const parsed = configuration(value);
  if (!Array.isArray(parsed?.rest) || !(parsed.properties instanceof Map)) return false;
  const required = configuration(expected);
  const directives = cfg => cfg.rest.map(line => line.trim()).join('\n');
  if (directives(required) !== directives(parsed)) return false;
  if (joint) return true;
  return (
    required.properties.size === parsed.properties.size &&
    [...required.properties].every(([key, section]) => parsed.properties.get(key) === section)
  );
}

export function profileConfigs(file, supplied) {
  const sibling = file.replace(/\.tla$/, '.cfg');
  return [...(supplied ?? []), ...(existsSync(sibling) ? [sibling] : [])];
}

// Closed, one-line private actions, with one assignment and a complete
// equality frame per branch. No general TLA+ parsing or name-based inference.
// Unrecognized syntax, including opaque calls and mixed action guards, fails
// closed. The final, passive monitor may observe both slices.
function privateActions(text, module) {
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (
    lines.shift() !== '---- MODULE ' + module + ' ----' ||
    lines.pop() !== '====' ||
    lines.shift() !== 'EXTENDS Naturals'
  )
    return false;
  const cells = lines
    .shift()
    ?.match(/^VARIABLES (\w+),\s*(\w+),\s*(\w+)$/)
    ?.slice(1);
  if (!cells || new Set(cells).size !== 3) return false;
  const [ready, screen, visited] = cells;
  const definitions = new Map();
  for (const line of lines) {
    const match = line.match(/^([A-Za-z]\w*)\s*==\s*(.+)$/);
    if (!match || definitions.has(match[1]) || cells.includes(match[1])) return false;
    definitions.set(match[1], match[2]);
  }
  const take = name => {
    const body = definitions.get(name);
    definitions.delete(name);
    return body;
  };
  const alias = body => {
    const name = [...definitions].find(([, value]) => value === body)?.[0];
    if (name) take(name);
    return name;
  };
  const children = alias('INSTANCE ChildrenContract');
  const pane = alias('INSTANCE SuspenseContract WITH Identities <- {1}, observation <- ' + screen);
  if (!children || !pane) return false;
  const initial = take('Init')?.split(' /\\ ');
  const tuple = '<<' + cells.join(', ') + '>>';
  if (
    initial?.length !== 3 ||
    !initial.includes(visited + ' = FALSE') ||
    !initial.includes(ready + ' = FALSE') ||
    !initial.includes(screen + ' = [view |-> "fallback", identity |-> 1]') ||
    take('Spec') !== 'Init /\\ [][Next]_' + tuple
  )
    return false;
  const moves = take('Next')?.split(' \\/ ');
  if (moves?.length !== 3 || new Set(moves).size !== moves.length) return false;
  const owners = new Set();
  for (const name of moves) {
    const clauses = take(name)?.split(' /\\ ');
    if (!clauses) return false;
    const frame = clauses.pop().match(/^UNCHANGED <<(\w+),\s*(\w+)>>$/);
    const assignment = clauses.pop()?.match(/^(\w+)' = (.+)$/);
    if (!frame || !assignment || !clauses.length) return false;
    const [, cell, value] = assignment;
    if (
      !cells.includes(cell) ||
      owners.has(cell) ||
      cells.some(v => v !== cell && !frame.slice(1).includes(v))
    )
      return false;
    owners.add(cell);
    const leaf = children + '!Only(' + children + '!Leaf("element", 9, "k"))';
    const expected =
      cell === visited ? leaf : cell === ready ? 'TRUE' : '[view |-> "content", identity |-> 1]';
    // Resolve a nullary pure helper only at the exact assignment site.
    if (value !== expected && take(value) !== expected) return false;
    const guard = cell === screen ? ready : '~' + cell;
    if (!clauses.includes(guard) || clauses.some(clause => clause !== 'TRUE' && clause !== guard))
      return false;
  }
  const safe = take('Safe');
  const monitor = take('NeverRevealed');
  return (
    !definitions.size &&
    safe ===
      screen +
        '.view = "content" => ' +
        pane +
        '!ShowContent(' +
        screen +
        ', ' +
        screen +
        ', ' +
        ready +
        ', 1)' &&
    (!monitor || monitor === '~' + visited + ' \\/ ' + screen + '.view # "content"')
  );
}

function blockers(interfaces) {
  const descriptions = [];
  const pairs = [...compositionRegister().values()];
  for (const [index, a] of interfaces.entries()) {
    for (const b of interfaces.slice(index + 1)) {
      const pair = pairs.find(
        row => (row.left === a && row.right === b) || (row.left === b && row.right === a),
      );
      if (!pair) {
        descriptions.push(a + ' / ' + b + ' require separate owners, histories and enabled moves.');
        continue;
      }
      descriptions.push(
        'pair:' +
          pair.id +
          ' (LLP ' +
          pair.owner +
          ') ' +
          pair.reason +
          ' ' +
          pair.dependencies.join(' / ') +
          (pair.companions.length ? ' Also check ' + pair.companions.join(', ') : ''),
      );
    }
  }
  return [...new Set(descriptions)].join(' ');
}

export function compositionBlocker(files, interfaces, declared, supplied, missingPremises) {
  if (files.length === 1) {
    const [file] = files;
    const source = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    const module = basename(file, '.tla');
    const product = module === 'Composition' && productBinding(source);
    const privatePair = !product && privateActions(source, module);
    if (product || privatePair) {
      const shadowed = [...interfaces, 'Naturals', 'Integers', 'Sequences', 'FiniteSets'].find(
        name => existsSync(join(dirname(file), name + '.tla')),
      );
      if (shadowed) return 'Local dependency may replace ' + shadowed + '.';
      const absent = (product?.premises ?? []).filter(id => !declared.has(id));
      if (absent.length || missingPremises.length) {
        return (
          'Missing composition premises ' +
          [...new Set([...absent, ...missingPremises.map(p => p.id)])].join(', ')
        );
      }
      const configs = profileConfigs(file, supplied);
      const expected =
        product?.config ?? 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n';
      if (configs.length && configs.every(config => compatibleConfig(expected, config))) return;
      return 'Supply the matching configuration including each safety observation and any progress obligations.';
    }
  }
  return 'Unverified actions, input ownership or frames. ' + blockers(interfaces);
}
