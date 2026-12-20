import { isEntry } from '../../kit/entry.mjs';
import {readFileSync, writeFileSync} from 'node:fs';
import {contracts, environments} from '../../src/contracts/public-contracts.mjs';

export function consumerTable() {
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url)));
  const byFile = new Map(Object.entries(pkg.exports).filter(([name]) => /^\.\/(contracts|environments)\//.test(name))
    .map(([name, path]) => [path.split('/').at(-1), pkg.name + name.slice(1)]));
  return Object.entries({...contracts, ...environments}).map(([module, [, ops]]) => {
    const path = byFile.get(module + '.tla');
    if (!path) throw new Error('Missing export for ' + module);
    return '| `' + path + '` | `' + module + '` | `' + ops.join('`, `') + '` |';
  }).join('\n');
}
if (isEntry(import.meta.url)) {
  const file = new URL('../../skills/react-tla/SKILL.md', import.meta.url);
  const text = readFileSync(file,'utf8');
  const start = text.indexOf('| `@0no-co/react-tla/contracts/');
  const end = text.indexOf('\n\n',start);
  if (start === -1 || end === -1) throw new Error('Missing consumer table');
  writeFileSync(file, text.slice(0,start) + consumerTable() + text.slice(end));
}
