import assert from 'node:assert/strict';
import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { makeSuspenseTransitionsFixture } from '../../l1/suspense-transitions/drive.mjs';
import { classHost } from '../../../harness/adapter/class-host.mjs';
import { captureOutcomes } from '../../../kit/capture-outcomes.mjs';
import { modelTraceAccepted, tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { assertPinnedReactHead } from '../../../src/models/replay/check-observations.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
if (source === 'main') assertPinnedReactHead();

const locations = {
  ResourceAttempt: './',
  StoreTransitionTicket: '../../l1/suspense-transitions/',
  SuspenseTransitionBoundary: '../../l1/suspense-transitions/',
  StoreWorkBoundary: '../../l1/external-stores/',
  ExternalStoresContract: '../../l1/external-stores/',
  ResourceAttemptEnvironment: '../../../public/environments/',
  SuspenseContract: '../../../public/contracts/',
  SuspenseTransitionsContract: '../../../public/contracts/',
  ExternalStoreContract: '../../../public/contracts/',
  TransitionsContract: '../../../public/contracts/',
};
function loadModule(name) {
  const directory = locations[name];
  if (directory) return readFileSync(new URL(directory + name + '.tla', import.meta.url), 'utf8');
}
async function accepts(text, bounds = '') {
  return modelTraceAccepted(await check({
    source: text,
    config: 'INIT Init\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE\n' + bounds,
    loadModule,
  }));
}

// @ref LLP 0448#b2
async function outcomes() {
  const witnesses = [];
  for (const [i, event] of (await captureOutcomes(source, mode)).entries()) {
    assert.equal(event.rows[0].view, 'fallback');
    const observed = {
      view: event.view,
      payload: JSON.stringify(event.payload),
      report: event.boundary ? 'inner' : 'none',
      serviced: event.rows.at(-1).kind === 'drained',
    };
    const witness = result => accepts(String.raw`---- MODULE TerminalTrace ----
EXTENDS ResourceAttempt
NeverAccepted == ~(phase = "done" /\ active = First /\ outcome = ${i+1} /\ policy = "inner"
   /\ Status = ${tla(event.outcome)} /\ Payloads[outcome] = ${tla(JSON.stringify(event.expected))}
   /\ R!Terminal(active, blocked, Status, Payloads[outcome], policy, [ticket |-> active,
       view |-> ${tla(result.view)}, payload |-> ${tla(result.payload)},
       report |-> ${tla(result.report)}, serviced |-> ${tla(result.serviced)}]))
====`, 'CONSTANT Width = 1');
    assert(await witness(observed), '0448#b2 missing terminal witness ' + i);
    for (const changed of [{view: 'fallback'}, {serviced: false}, {payload: 'absent'}]) {
      assert(!await witness({...observed, ...changed}), '0448#b2 accepted ' + JSON.stringify(changed));
    }
    witnesses.push(observed);
  }
  return witnesses;
}

function build() {
  const reports = [];
  const setup = classHost({source, mode, hostMode: 'mutation', instrumentMain: false,
    onCaughtError: error => reports.push(error.message)}, error => reports.push('root:' + error.message));
  const {react: R, root, reconciler, sync, flush, scheduler, host} = setup;
  function render(element) {
    sync(() => reconciler.updateContainer(element, root, null, null));
    flush();
  }
  async function advance(run) {
    scheduler.unstable_advanceTime(1000);
    run();
    await setImmediate();
    flush();
  }
  function visible() {
    return host.container.children.filter(child => !child.hidden).map(child => child.type);
  }
  return {...setup, R, h: R.createElement, render, advance, visible, reports};
}

// @ref LLP 0448#b2
// A separate library explicitly defers every payload until the user opens a second gate.
async function heldFulfillment(expected, index) {
  const {R, h, visible, render, advance, reports} = build();
  const source = Promise.withResolvers();
  const permission = Promise.withResolvers();
  const holds = [];
  const data = source.promise.then(value => {
    holds.push(JSON.stringify(value));
    return permission.promise.then(() => value);
  });
  let displayed;
  function Child() {
    displayed = R.use(data);
    return h('content', {value: displayed});
  }
  render(h(R.Suspense, {fallback: h('fallback')}, h(Child)));
  await advance(() => source.resolve(expected));
  assert.deepEqual(visible(), ['fallback']);
  assert.deepEqual(holds, [JSON.stringify(expected)]);
  const checkpoint = {view:visible()[0], payload:holds[0], report:'held', serviced:true};
  const witness = (policy, report) => accepts(String.raw`---- MODULE HoldTrace ----
EXTENDS ResourceAttempt
NeverAccepted == ~(phase = "done" /\ outcome = ${index + 1} /\ active = First
  /\ policy = ${tla(policy)} /\ R!Terminal(active,blocked,Status,Payloads[outcome],policy,
    [ticket |-> active, view |-> ${tla(checkpoint.view)}, payload |-> ${tla(checkpoint.payload)},
     report |-> ${tla(report)}, serviced |-> TRUE]))
====`, 'CONSTANT Width = 1');
  assert(await witness('hold', checkpoint.report));
  assert(!await witness('hold', 'none'));
  assert(!await witness('inner', checkpoint.report));
  await advance(permission.resolve);
  assert.deepEqual(visible(), ['content']);
  assert.equal(displayed, expected);
  assert.deepEqual(reports, []);
  render(null);
  return checkpoint;
}

// @ref LLP 0448#b2
async function rejection(policy) {
  const {R, h, visible, render, advance, reports} = build();
  const gate = Promise.withResolvers();
  let stored, rejectionReason;
  gate.promise.catch(error => { rejectionReason = error.message; });
  const value = ['stored', 'swallowed'].includes(policy)
    ? gate.promise.catch(error => { if (policy === 'stored') stored = error.message; return new Promise(() => {}); })
    : gate.promise;
  class Handler extends R.Component {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed: true}; }
    render() {
      if (!this.state.failed) return this.props.children;
      if (this.props.broken) throw new Error('fallback failed');
      return h(this.props.label);
    }
  }
  function Child() { return h('content', {value: R.use(value)}); }
  const element = h(R.Suspense, {fallback: h('fallback')}, h(Child));
  render(policy === 'uncaught' ? element : h(Handler, {label: 'outer'},
    h(Handler, {label: 'inner', broken: policy === 'outer'}, element)));
  assert.deepEqual(visible(), ['fallback']);
  await advance(() => gate.reject(new Error('failure')));
  const screen = visible();
  const role = screen[0] ?? 'empty';
  const report = reports.length ? role === 'empty' ? 'root' : role : 'none';
  const row = {
    view: report === 'inner' || report === 'outer' ? 'error' : role,
    payload: stored ?? (reports.length ? rejectionReason : 'absent'), report,
  };
  assert.deepEqual(reports, ({outer:['fallback failed'], inner:['failure'], uncaught:['root:failure']})[policy] ?? []);
  render(null);
  return {policy, reports, ...row};
}

// @ref LLP 0448#b1
async function supersede(reset) {
  const {R, h, render, visible, advance, host} = build();
  const gates = [Promise.withResolvers(), Promise.withResolvers()];
  function Child({index}) { return h(R.use(gates[index].promise)); }
  const element = index => h(R.Suspense, {key: reset ? index : 0, fallback: h('fallback')}, h(Child, {index}));
  const commits = [];
  host.setCommitObserver(stage => { if (stage === 'publish') commits.push(visible()); });
  render(element(0));
  render(element(1));
  await advance(() => gates[1].resolve('fresh'));
  assert.deepEqual(visible(), ['fresh']);
  const before = commits.length;
  await advance(() => gates[0].resolve('old'));
  assert.deepEqual(visible(), ['fresh']);
  assert(!commits.flat().includes('old'));
  render(null);
  return {reset, before, commits};
}

// @ref LLP 0448#b4
async function suspended(kind, owner, reject) {
  const {R, h, render, host, sync, flush, advance, reports} = build();
  const gates = [Promise.withResolvers(), Promise.withResolvers()];
  const listeners = new Set();
  const active = [];
  let version = 'v0', change;
  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }
  function read() { return version; }
  class Handler extends R.Component {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed: true}; }
    render() { return this.state.failed ? h('error') : this.props.children; }
  }
  function Primary({request}) {
    const first = R.useSyncExternalStore(subscribe, read);
    const second = R.useSyncExternalStore(subscribe, read);
    if (request) {
      R.use(gates[0].promise);
      R.use(gates[1].promise);
    }
    return h('content', {request, values: [first, second]});
  }
  function App() {
    const [request, set] = R.useState(0);
    change = () => set(1);
    return h(Handler, null, h(R.Suspense, {
      key: request ? owner : 1, fallback: h('fallback'),
    }, h(Primary, {request})));
  }
  function snapshot() {
    const [node] = host.container.children.filter(child => !child.hidden);
    return {view: node?.type ?? 'empty', request: node?.props.request ?? 0, values: node?.props.values ?? []};
  }
  host.setCommitObserver(stage => { if (stage === 'publish') active.push(snapshot()); });
  render(h(App));
  const turns = [snapshot()];
  assert.equal(listeners.size, 2);
  if (kind === 'urgent') sync(change);
  else R.startTransition(change);
  flush();
  turns.push(snapshot());
  await advance(() => gates[0].resolve(1));
  turns.push(snapshot());
  version = 'v1';
  await advance(() => reject ? gates[1].reject(new Error('failure')) : gates[1].resolve(1));
  turns.push(snapshot());
  for (const callback of listeners) callback();
  flush();
  turns.push(snapshot());
  render(null);
  assert.equal(listeners.size, 0);
  assert.deepEqual(reports, reject ? ['failure'] : []);
  return {kind, owner, reject, turns, active};
}

// The source settlement, the disposition chosen by the caller and what
// the host reported are independent inputs. A stored/swallowed failure is
// an explicit library checkpoint; it does not imply a React drain.
async function policyAgrees({policy,view,payload,report}) {
  return accepts(String.raw`---- MODULE PolicyTrace ----
EXTENDS ResourceAttempt
NeverAccepted == ~(outcome = 6 /\ active = First /\ phase = "done" /\ policy = ${tla(policy)}
 /\ R!Terminal(active, blocked, "rejected", "failure", policy, [ticket |-> active,
        view |-> ${tla(view)}, payload |-> ${tla(payload)}, report |-> ${tla(report)}, serviced |-> TRUE]))
====`, 'CONSTANT Width = 1');
}

// @ref LLP 0448#b4
async function ticketAgrees({kind, owner, reject, turns, active}) {
  const trace = String.raw`---- MODULE StoreTicketTrace ----
EXTENDS StoreTransitionTicket
VARIABLE cursor
Turns == ${tla(turns)}
Commits == ${tla(active)}
Initial == [view |-> "content", request |-> 0, values |-> <<"v0","v0">>]
NoPrimary(v) == [view |-> v, request |-> 0, values |-> <<>>]
Preview == IF view = "content" THEN Initial ELSE NoPrimary(view)
Final == IF failure THEN NoPrimary("error") ELSE [view |-> view, request |-> 1, values |-> published.values]
TraceInit == Init /\ cursor = 0 /\ kind = ${tla(kind)} /\ owner = ${owner}
TraceStep ==
  /\ Next /\ cursor' = cursor + 1
  /\ CASE cursor = 0 -> Start /\ Turns[1] = Initial
       [] cursor \in {1,2} -> Read
       [] cursor = 3 -> Suspend
       [] cursor = 4 -> Settle("a", FALSE) /\ Turns[2] = Preview
       [] cursor = 5 -> Write /\ Turns[3] = Preview
       [] cursor = 6 -> Settle("b", ${tla(reject)})
       [] cursor = 7 -> Review
       [] cursor = 8 -> Discard
       [] cursor = 9 -> RetryBlocking
       [] cursor = 10 -> Seal
       [] cursor = 11 -> Publish
       [] cursor = 12 -> Refresh /\ Turns[4] = Final
       [] OTHER -> FALSE
NeverAccepted ==
  ~(cursor = 13 /\ phase = "done" /\ Len(Turns) = 5 /\ Turns[5] = Final
    /\ sealed = [ticket |-> R!Ticket("book", 1, ${owner}, 2), cut |-> 2,
                  id |-> 1, values |-> <<"v1","v1">>]
    /\ published = Batch(1, sealed.values) /\ discarded = {1} /\ failure = ${tla(reject)}
    /\ Commits = (IF owner = 1 /\ kind = "transition"
       THEN <<Initial, Final, NoPrimary("empty")>>
       ELSE <<Initial, Turns[2], Turns[3], Final, NoPrimary("empty")>>))
====`;
  const result = await check({source:trace,loadModule,
    config:'INIT TraceInit\nNEXT TraceStep\nCONSTANT MaxBlockers = 2\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE'});
  if (result.status === 'success') return false;
  checkTraceCursor(result, { rows: 13, start: 0 });
  return true;
}

// @ref LLP 0448#b3
async function overlap() {
  const {R, scheduler, reconciler, host, root, render} = build();
  const observed = [];
  const emit = (_, {op, payload}) => {
    if (op === 'view') observed.push(JSON.parse(payload));
  };
  emit.setSuspenseStep = () => {};
  const fixture = makeSuspenseTransitionsFixture({react:R, scheduler, reconciler}, host, root, emit);
  for (const op of ['mount','preview','interrupt','b']) await fixture.step({op,kind:'urgent-over-preview'});
  const [, [preview], [hidden, fallback], [final]] = observed;
  assert(preview.pending && !preview.hidden && hidden.hidden && fallback.type === 'fallback' && !final.pending);
  function frame({type, hidden, ...fields}) {
    assert.equal(type,'primary');
    return {view: hidden ? 'fallback' : 'content', ...fields};
  }
  const before = frame(preview);
  const after = frame(hidden);
  const bound = (changed, check) => accepts(String.raw`---- MODULE PreviewTrace ----
EXTENDS ResourceAttempt
Before == ${tla(before)}
After == ${tla(changed)}
NeverAccepted == ~(${check})
====`, 'CONSTANT Width = 1');
  const stronger = 'R!Fallback(active.owner, active, Before, After, "urgent", FALSE, Blockers)';
  assert(await bound(after,stronger));
  const changed = {...after,pending:false,input:3};
  assert(await bound(changed,'Init /\\ F!Allows(Before, After, "urgent", FALSE)'));
  assert(!await bound(changed,stronger));
  assert(!await bound(after,'R!Fallback(999, active, Before, After, "urgent", FALSE, Blockers)'));
  assert(!await bound(after,'R!Fallback(active.owner, active, Before, After, "urgent", TRUE, {})'));
  render(null);
  return {before, after};
}

const preview = await overlap();
const terminal = await outcomes();
const holds = [];
for (const [i, value] of [0,false,'',null,'ready'].entries()) holds.push(await heldFulfillment(value,i));
const policies = [];
for (const policy of ['inner', 'outer', 'uncaught', 'stored', 'swallowed']) policies.push(await rejection(policy));
for (const entry of policies) {
  assert(await policyAgrees(entry), '0448#b2 rejected ' + entry.policy);
  assert(!await policyAgrees({...entry, view:'content'}), '0448#b2 false success');
}
const replacements = [await supersede(false), await supersede(true)];
const groups = [];
for (const kind of ['urgent', 'transition']) {
  for (const owner of [1, 2]) {
    for (const reject of [false, true]) groups.push(await suspended(kind, owner, reject));
  }
}
for (const group of groups) {
  assert(await ticketAgrees(group), '0448#b4 rejected ' + JSON.stringify(group));
  const bad = structuredClone(group);
  bad.turns[2].view = group.turns[2].view === 'fallback' ? 'content' : 'fallback';
  assert(!await ticketAgrees(bad), '0448#b4 preview');
  assert(!await ticketAgrees({...group, active: group.active.slice(0,-1)}), '0448#b4 unmount');
  assert(!await ticketAgrees({...group, active: group.active.concat(group.active.at(-1))}), '0448#b4 extra commit');
  const stale = structuredClone(group);
  stale.turns[3].values = ['v0', 'v0'];
  assert(!await ticketAgrees(stale), '0448#b4 stale result');
}
console.log(JSON.stringify({terminal, holds, policies, replacements, groups, preview}));
