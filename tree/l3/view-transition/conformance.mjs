import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {check} from '../../../src/models/engine/model-check.mjs';
import {observeTextSync} from '../../../kit/host-replay.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const modules = {
  ViewTransitionCommit: read('ViewTransitionCommit.tla'),
  RenderCommitContract: read('../../../public/contracts/RenderCommitContract.tla'),
};
const literal = values => `<<${values.map(value => JSON.stringify(value)).join(', ')}>>`;

async function accepts({syncInvoked, captured, phases, gesture}, supportsGesture) {
  if (captured.length !== 2 || phases.length !== 2) return false;
  const cases = [
    ['sync', 'sync', [], {before: '', after: '', types: []}, 'none'],
    ['sync', '', [], {before: '', after: '', types: []}, 'none'],
    ['transition', 'next', ['forward', 'forward', 'selected'], captured[0], phases[0]],
    ['transition', '', [], captured[1], phases[1]],
  ];
  const actions = cases.flatMap(([kind, value, types, frame, phase]) => [
    `Setup(${JSON.stringify(kind)}, ${JSON.stringify(value)}) /\\ UNCHANGED remaining`,
    ...types.map(type => `Add(${JSON.stringify(type)})`), 'Seal', 'Mutate', 'Finish',
    `UNCHANGED vars /\\ callback = ${JSON.stringify(phase)}
      /\\ capture.before = ${JSON.stringify(frame.before)}
      /\\ capture.after = ${JSON.stringify(frame.after)}
      /\\ capture.types = ${literal(frame.types)}
      /\\ ${kind === 'sync' && syncInvoked !== 0 ? 'FALSE' : 'TRUE'}`,
  ]);
  if (gesture.supported) {
    actions.push(`GestureNoWork(FALSE) /\\ gesture' = "${gesture.rejected ? 'reject' : 'noop'}"`);
    actions.push(`GestureNoWork(TRUE) /\\ gesture' = "${gesture.calls === 1 && gesture.newCaptures === 0 ? 'noop' : 'reject'}"`);
  } else actions.push('GestureNoWork(TRUE) /\\ gesture\' = "missing"');
  const result = await check({
    source: `---- MODULE ViewReplay ----
EXTENDS ViewTransitionCommit
VARIABLE pos
ReplayInit == Init /\\ pos = 0
ReplayNext ==
  /\\ pos < ${actions.length} /\\ pos' = pos + 1
  /\\ CASE ${actions.map((action, i) => `pos = ${i} -> (${action})`).join('\n          [] ')}
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars,pos>>
NeverAccepted == pos < ${actions.length}
====`,
    config: `SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Types = {} Work = {} GestureSupport = ${supportsGesture ? 'TRUE' : 'FALSE'}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE`,
    loadModule: name => modules[name],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    checkTraceCursor(result, {cursor: 'pos', start: 0, rows: actions.length});
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeViewTransition({source, mode}) {
  const observation = JSON.parse(observeTextSync(
    fileURLToPath(new URL('observe.mjs', import.meta.url)), [source], mode, 12000));
  assert.ok(await accepts(observation, source === 'main'), 'ViewTransition trace rejected');
  const [first, second] = observation.captured;
  const bad = {...observation, captured: [{...first, types: ['forward', 'forward', 'selected']}, second]};
  assert.equal(await accepts(bad, source === 'main'), false);
  return [observation];
}
