import { readFileSync } from 'node:fs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { replaySegments } from './drive.mjs';

export const schedulerBound = 4;
export const schedulerAlphabet = Object.freeze(['schedule', 'advance', 'yield', 'yield-now', 'cancel']);

const slots = ['t2', 't1', 't3', 't4'];

function validateWord(word) {
  if (!Array.isArray(word) || word.length > schedulerBound ||
      word.some((symbol) => !schedulerAlphabet.includes(symbol))) {
    throw new Error('Not a bounded scheduler word');
  }
}

export function schedulerGrammar(word) {
  validateWord(word);
  const cancel = word.indexOf('cancel');
  const schedule = word.indexOf('schedule');
  return cancel < 0 || (schedule >= 0 && schedule < cancel);
}

export function schedulerWord(word) {
  if (!schedulerGrammar(word)) throw new Error('Cannot replay a scheduler word that cancels before schedule');
  let count = 0;
  const steps = word.map((symbol) => {
    if (symbol === 'schedule') {
      return { op: symbol, id: slots[count++], priority: 'user-blocking', collect: true };
    }
    if (symbol === 'advance') return { op: symbol, by: 250, collect: true };
    if (symbol === 'cancel') return { op: symbol, id: slots[count - 1], collect: true };
    return { op: symbol, collect: true };
  });
  return { id: 'generated', steps: [...steps, { op: 'flush', collect: true }] };
}

const load = (name) => readFileSync(new URL(`./${name}.tla`, import.meta.url), 'utf8');
const modules = new Map(['SchedulerGenerated', 'SchedulerContract', 'GeneratedSchedulerInput']
  .map((name) => [name, load(name)]));
const tuple = (values) => `<<${values.map((value) =>
  Array.isArray(value) ? tuple(value) : JSON.stringify(value)).join(', ')}>>`;
const observation = (body) => `---- MODULE GeneratedWords ----\n${body}\n====\n`;

function runCheck(source, generatedWords, config) {
  return check({
    source, config, workers: 1,
    loadModule: (name) => name === 'GeneratedWords' ? generatedWords : modules.get(name),
  });
}

function checkerError(result) {
  return new Error(`Scheduler word check: ${result.status} ${result.failure?.message ?? result.violation?.name ?? ''}`);
}

const invalidChecks = new Map();

export async function verifySchedulerDisabledWords(words) {
  if (!words.length) return;
  words.forEach(validateWord);
  const key = JSON.stringify(words);
  if (!invalidChecks.has(key)) {
    invalidChecks.set(key, runCheck(modules.get('GeneratedSchedulerInput'),
      observation(`Words == {${words.map(tuple).join(',\n')}}`),
      'INIT InputInit\nNEXT InputNext\nCHECK_DEADLOCK FALSE\nINVARIANT NoInvalidWordCompletes\n')
      .then((result) => {
        if (result.status !== 'success') throw checkerError(result);
      }).catch((error) => {
        invalidChecks.delete(key);
        throw error;
      }));
  }
  await invalidChecks.get(key);
}

const replayModel = `---- MODULE SchedulerWordLogs ----
EXTENDS SchedulerGenerated, GeneratedWords
VARIABLE caseIndex
LogInit == QueueInit /\\ caseIndex \\in 1..Len(Cases) /\\ word = Cases[caseIndex].word
LogNext == QueueNext /\\ UNCHANGED caseIndex
LogsMatch == ~Done \\/ logs = Cases[caseIndex].observed
====
`;

// Batch the passing path. On a counterexample retain the model's log and
// remove just that row so all remaining observations are still checked.
export async function checkSchedulerObservations(rows) {
  let unchecked = rows.map(({ sequence, observed }) => ({ sequence, observed }));
  const failures = new Map();
  unchecked.forEach(({ sequence, observed }) => {
    if (!schedulerGrammar(sequence) || !Array.isArray(observed) ||
        observed.length !== sequence.length + 1 || observed.some((segment) =>
          !Array.isArray(segment) || segment.some((id) => !slots.includes(id)))) {
      throw new Error('Invalid scheduler word observation');
    }
  });
  while (unchecked.length) {
    const cases = unchecked.map(({ sequence, observed }) =>
      `[word |-> ${tuple(sequence)}, observed |-> ${tuple(observed)}]`).join(',\n');
    const result = await runCheck(replayModel, observation(`Cases == <<${cases}>>`),
      'INIT LogInit\nNEXT LogNext\nINVARIANT LogsMatch\n');
    if (result.status === 'success') break;
    const state = result.violation?.trace.at(-1)?.state;
    const index = state?.caseIndex - 1;
    if (result.status !== 'invariant-violation' || result.violation?.name !== 'LogsMatch' ||
        !Number.isInteger(index) || !unchecked[index]) {
      throw checkerError(result);
    }
    const [{ sequence, observed }] = unchecked.splice(index, 1);
    failures.set(sequence.join('/'), { sequence, observed, expected: state.logs.range.map((segment) => segment.range) });
  }
  return failures;
}

export async function gradeSchedulerWords(words, scheduler) {
  const rejected = words.filter((word) => !schedulerGrammar(word));
  await verifySchedulerDisabledWords(rejected);
  const rows = [];
  const failures = new Map();
  for (const sequence of words) {
    if (!schedulerGrammar(sequence)) continue;
    try {
      rows.push({ sequence, observed: replaySegments(schedulerWord(sequence), scheduler) });
    } catch (error) {
      failures.set(sequence.join('/'), { sequence, finding: error.message });
    }
  }
  for (const [key, failure] of await checkSchedulerObservations(rows)) failures.set(key, failure);
  return { ran: rows.length, invalid: rejected.length, invalidChecked: rejected.length, failures };
}
