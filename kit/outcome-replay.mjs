import {readFileSync} from 'node:fs';
import {check} from '../scripts/model/model-check.mjs';
import {tlaTraceValue} from './host-replay.mjs';

const paths = {
  StoreBoundaryEnvironment: '../public/environments/StoreBoundaryEnvironment.tla',
  ErrorBoundariesContract: '../tree/l0/error-boundaries/ErrorBoundariesContract.tla',
  ...Object.fromEntries(['Suspense', 'ExternalStore', 'StrictMode', 'Transitions'].map(name =>
    [name + 'Contract', '../public/contracts/' + name + 'Contract.tla'])),
};

function token(value) {
  if (value === null || ['string', 'boolean'].includes(typeof value) ||
      (Number.isSafeInteger(value) && !Object.is(value, -0))) return JSON.stringify(value);
  throw new TypeError('Expected null, a string, a boolean or a safe integer payload');
}

// @ref LLP 0446#b1
export async function replaySuspenseOutcomes(observations) {
  if (!Array.isArray(observations) || !observations.length) throw new TypeError('Supply a settled observation');
  const word = observations.map(({outcome, expected, view, payload, boundary}) => {
    if (!['fulfilled', 'rejected'].includes(outcome) || typeof view !== 'string' ||
        typeof boundary !== 'boolean') throw new TypeError('Expected a fulfilled or rejected observation with view and boundary');
    return {outcome, expected: token(expected), view, payload: token(payload), boundary};
  });
  const result = await check({
    source: `---- MODULE OutcomeReplay ----
EXTENDS Naturals, Sequences
E == INSTANCE StoreBoundaryEnvironment
Word == ${tlaTraceValue(word)}
VARIABLE i
Init == i = 1
Next == i < Len(Word) /\\ i' = i + 1
OutcomeAgrees == LET row == Word[i] IN
  E!Settled(row.outcome, row.expected, row.view, row.payload, row.boundary)
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT OutcomeAgrees\nCHECK_DEADLOCK FALSE',
    loadModule: name => Object.hasOwn(paths, name) ? readFileSync(new URL(paths[name], import.meta.url), 'utf8') : undefined,
  });
  const rule = '0446#b1';
  if (result.status === 'success') return {pass: true, rule, checked: word.length};
  if (result.status === 'invariant-violation' && result.violation.name === 'OutcomeAgrees') {
    const index = result.violation.trace.length - 1;
    return {pass: false, rule, index, finding: `OutcomeAgrees failed on ${word[index].outcome} at row ${index + 1}`};
  }
  throw new Error(result.failure?.message ?? result.status);
}
