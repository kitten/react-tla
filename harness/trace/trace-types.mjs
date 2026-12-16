import { existsSync, readFileSync } from 'node:fs';

const eventsPath = new URL('./events.d.ts', import.meta.url);
const generatedTlaPath = new URL('./generated/TraceTypes.tla', import.meta.url);
const generatedJsonPath = new URL('./generated/TraceTypes.json', import.meta.url);

const tlaTypeMap = new Map([
  ['number', 'Int'],
  ['boolean', 'BOOLEAN'],
  ['string', 'STRING'],
]);

function parseEventsDts(source) {
  const blockMatch = /interface\s+EventRegistry\s*\{([\s\S]*?)\n\s*\}/.exec(source);
  if (!blockMatch) throw new Error('Missing EventRegistry interface in harness/trace/events.d.ts');
  const entries = [];
  for (const line of blockMatch[1].split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = /^'([^']+)':\s*\{([^}]*)\};?$/.exec(trimmed);
    if (!match) throw new Error(`Unsupported EventRegistry entry: ${trimmed}`);
    const [, key, rawFields] = match;
    const colon = key.indexOf(':');
    if (colon <= 0) throw new Error(`Invalid trace event key: ${key}`);
    const category = key.slice(0, colon);
    const name = key.slice(colon + 1);
    const fields = {};
    for (const part of rawFields.split(';').map(s => s.trim()).filter(Boolean)) {
      const fieldMatch = /^([A-Za-z_]\w*)\s*:\s*(number|boolean|string)$/.exec(part);
      if (!fieldMatch) throw new Error(`Unsupported field declaration in ${key}: ${part}`);
      fields[fieldMatch[1]] = fieldMatch[2];
    }
    if (fields.seq !== 'number') throw new Error(`Invalid trace record: ${key}`);
    entries.push({ key, category, name, fields });
  }
  entries.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return entries;
}

export function deriveTraceTypes(source = readFileSync(eventsPath, 'utf8')) {
  const schema = parseEventsDts(source).filter(({ category }) => category === 'host' || category === 'react');
  const records = schema.map(({ key, category, name, fields }) => {
    const operator = [category, ...name.split('-')].map(word => word[0].toUpperCase() + word.slice(1)).join('');
    const payload = Object.entries(fields).map(([field, type]) => {
      if (!tlaTypeMap.has(type)) throw new Error(`Unsupported field type: ${key}.${field}: ${type}`);
      return `${field}: ${field === 'seq' ? 'Nat' : tlaTypeMap.get(type)}`;
    });
    return {
      operator,
      definition: `${operator} == [event: {${JSON.stringify(key)}}, ${payload.join(', ')}]`,
    };
  });
  const tla = [
    '---- MODULE TraceTypes ----',
    'EXTENDS Integers',
    ...records.map(({ definition }) => definition),
    `TraceEvent == ${records.map(({ operator }) => operator).join(' \\cup ')}`,
    '====',
    '',
  ].join('\n');
  const json = Object.fromEntries(schema.map(({ key, fields }) => [key, fields]));
  return { tla, json };
}

export function loadTraceTypes() {
  if (existsSync(generatedTlaPath) && existsSync(generatedJsonPath)) {
    return {
      tla: readFileSync(generatedTlaPath, 'utf8'),
      json: JSON.parse(readFileSync(generatedJsonPath, 'utf8')),
    };
  }
  return deriveTraceTypes();
}
