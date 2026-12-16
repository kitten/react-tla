import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('..', import.meta.url));
const schema = JSON.parse(execFileSync('pnpm', ['exec', '2g', 'typegen', '--project', 'trace/tsconfig.json', '--format', 'json'], {
  cwd,
  encoding: 'utf8',
}));
const types = new Map([['number', 'Int'], ['boolean', 'BOOLEAN'], ['string', 'STRING']]);
const records = schema.filter(({ category }) => ['host', 'react'].includes(category)).map((entry) => {
  const { key, category, name, fields, optionalFields } = entry;
  if (optionalFields.length || fields.seq !== 'number') throw new Error(`Invalid trace record: ${key}`);
  const operator = [category, ...name.split('-')].map((word) => word[0].toUpperCase() + word.slice(1)).join('');
  const payload = Object.entries(fields).map(([field, type]) => {
    if (!types.has(type)) throw new Error(`Unsupported field type: ${key}.${field}: ${type}`);
    return `${field}: ${field === 'seq' ? 'Nat' : types.get(type)}`;
  });
  return {
    operator,
    definition: `${operator} == [event: {${JSON.stringify(key)}}, ${payload.join(', ')}]`,
  };
});

const output = new URL('generated/', import.meta.url);
mkdirSync(output, { recursive: true });
writeFileSync(new URL('TraceTypes.tla', output), [
  '---- MODULE TraceTypes ----',
  'EXTENDS Integers',
  ...records.map(({ definition }) => definition),
  `TraceEvent == ${records.map(({ operator }) => operator).join(' \\cup ')}`,
  '====',
  '',
].join('\n'));

writeFileSync(new URL('TraceTypes.json', output), JSON.stringify(
  Object.fromEntries(schema.filter(({ category }) => category === 'host' || category === 'react')
    .map(({ key, fields }) => [key, fields])),
));
