import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {modelTraceAccepted, tlaHostTuple as tla} from '../../../kit/host-replay.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

export const row = (label, key = '-', kind = 'direct') => ({label, key, kind});
export const group = (kind, children, key = '-', target = '-', hidden = false) => ({
  kind, key, target, hidden, single: !Array.isArray(children), children: [children].flat(),
});
export const portalSteps = [['left', 'a'], ['left', 'a'], ['right', 'a'], ['right', 'b']]
  .map(([target, key]) => [group('portal', row('a'), key, target)]);

const modules = {};
function loadModule(name) {
  if (!['LifetimeMatch', 'ChildLifetime', 'ChildLifetimeSuspense',
    'ActivityContract', 'SuspenseContract', 'SuspenseTransitionsContract'].includes(name)) return;
  const prefix = name.endsWith('Contract') ? '../../../public/contracts/' : './';
  return modules[name] ??= readFileSync(new URL(prefix + name + '.tla', import.meta.url), 'utf8');
}

const tuple = values => '<<' + values.join(', ') + '>>';
function describe({owner, kind, key, target, single, hidden, children}) {
  const slots = children.map(item => !item ? 'Hole' : `Row(${tla(item.key)}, ${tla(item.kind)})`);
  const description = 'Group(' + [...[kind, key, target, single, hidden].map(tla), tuple(slots)].join(', ') + ')';
  return owner ? `Within(${tla(owner)}, ${description})` : description;
}

function offer(frame) {
  if (frame.groups) {
    const {groups, tokens, duplicate, warned, dev} = frame;
    return 'Replay(' + [tuple(groups.map(describe)), ...[tokens, duplicate, warned, dev].map(tla)].join(', ') + ')';
  }
  const {kind, key, origin, view, token} = frame;
  const args = origin ? [kind, key, origin, view, token] : [kind, key, view, token];
  return (origin ? 'ReplayAt(' : 'Replay(') + args.map(tla).join(', ') + ')';
}

async function accepts(frames) {
  const children = Boolean(frames[0].groups);
  const steps = frames.map((frame, i) => `  \\/ /\\ cursor = ${i} /\\ ${offer(frame)} /\\ cursor' = ${i + 1}`);
  const result = await check({
    source: `---- MODULE LifetimeReplay ----
EXTENDS ${children ? 'ChildLifetime' : 'ChildLifetimeSuspense'}
VARIABLE cursor
ReplayInit == Init /\\ cursor = 0
ReplayNext ==
${steps.join('\n')}
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars, cursor>>
NeverAccepted == cursor < ${frames.length}
====`,
    config: `SPECIFICATION ReplaySpec
CONSTANTS MaxSteps = 0 ${children ? 'Cases' : 'Keys'} = {}
INVARIANT NeverAccepted
CHECK_DEADLOCK FALSE`,
    loadModule,
  });
  if (!modelTraceAccepted(result)) return false;
  checkTraceCursor(result, {rows: frames.length, start: 0});
  return true;
}

function* corruptions(frames) {
  const seen = new Set();
  for (const [i, frame] of frames.entries()) {
    const before = frames.slice(0, i);
    if (frame.duplicate) {
      yield [...before, {...frame, warned: !frame.warned}];
      continue;
    }
    if (!frame.tokens) {
      yield [...before, {...frame, view: frame.view === 'content' ? 'fallback' : 'content'}];
    }
    const tokens = frame.tokens ?? [frame.token];
    if (seen.size || tokens[0] === 0) {
      const [first, ...rest] = tokens;
      const old = [...seen].find(id => !tokens.includes(id));
      const fresh = Math.max(...seen, ...tokens) + 1;
      const wrong = seen.has(first) || first === 0 ? fresh : old;
      if (wrong !== undefined) {
        yield [...before, frame.tokens ? {...frame, tokens: [wrong, ...rest]} : {...frame, token: wrong}];
      }
    }
    for (const token of tokens) if (token > 0) seen.add(token);
  }
}

function rule(frames) {
  if (!frames[0].groups) return '0442#b8';
  if (frames[0].duplicate) return '0442#b7';
  const groups = frames.flatMap(frame => frame.groups);
  const wrapped = groups.find(g => g.kind !== 'root');
  if (wrapped) {
    switch (wrapped.kind) {
      case 'portal': return '0442#b6';
      case 'activity': return '0442#b5';
      case 'parent': case 'otherParent': return '0442#b3';
      default: return '0442#b4';
    }
  }
  const typeChange = groups.some(g => g.children.some(item => item && item.kind !== 'direct'));
  return typeChange ? '0442#b2' : '0442#b1';
}

export async function checkLifetimes(traces) {
  for (const [name, frames] of Object.entries(traces)) {
    const proof = rule(frames);
    assert.ok(await accepts(frames), `${proof} rejected ${name}: ${JSON.stringify(frames)}`);
    for (const altered of corruptions(frames)) {
      assert.ok(!await accepts(altered), `${proof} accepted a corrupted ${name} at step ${altered.length}`);
    }
  }
}
