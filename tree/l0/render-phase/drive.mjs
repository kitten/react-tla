import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export const requiredIds = [
  'happy-path',
  'yield-then-resume',
  'yield-then-restart',
  'unwind-before-complete',
];

const fields = ['op', 'flag', 'className', 'size', 'phase', 'begun', 'done', 'recorded', 'renderClass', 'attempt'];

const blank = {
  op: 'begin',
  flag: false,
  className: 'none',
  size: 1,
  phase: 'idle',
  begun: 0,
  done: 0,
  recorded: 0,
  renderClass: 'none',
  attempt: 0,
};

function tla(value) {
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  throw new Error(`Unexpected fixture value: ${value}`);
}

export function normalize(step) {
  const record = { ...blank, ...step };
  return Object.fromEntries(fields.map((name) => [name, record[name]]));
}

export function traceSteps(list = fixtures) {
  const steps = [];
  for (const [index, fixture] of list.entries()) {
    if (index > 0) steps.push({ op: 'reset' });
    for (const step of fixture.steps) steps.push(step);
  }
  return steps.map(normalize);
}

function record(step) {
  return `[${fields.map((name) => `${name} |-> ${tla(step[name])}`).join(', ')}]`;
}

export function observation(list = fixtures) {
  const steps = traceSteps(list);
  return [
    '---- MODULE RenderObservation ----',
    'EXTENDS Sequences',
    `Steps == <<${steps.map(record).join(',\n  ')}>>`,
    'Goal == Len(Steps)',
    '====',
    '',
  ].join('\n');
}
