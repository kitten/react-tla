import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { classHost } from '../../../harness/adapter/class-host.mjs';
import { modelTraceAccepted, observeJson, tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main','release'].includes(source));
assert.equal(process.env.NODE_ENV, mode);
const locations = {
  LifetimeHistory: './',
  LifetimeEnvironment: '../../../public/environments/',
  ChildReconcileContract: '../../l0/child-reconcile/',
  SuspenseContract: '../../../public/contracts/',
};
function loadModule(name) {
  const dir = locations[name];
  if (dir) return readFileSync(new URL(dir + name + '.tla', import.meta.url), 'utf8');
}

async function validates(condition) {
  const result = await check({
    source: String.raw`---- MODULE ObservedHistory ----
EXTENDS Naturals, Sequences
VARIABLE cursor
H == INSTANCE LifetimeEnvironment
Init == cursor = 0
Next == FALSE /\ UNCHANGED cursor
NeverAccepted == ~(Init /\ ${condition})
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule,
  });
  if (!modelTraceAccepted(result)) return false;
  checkTraceCursor(result, {rows: 0, start: 0});
  return true;
}

const key = value => ({present: value !== undefined, value: value ?? ''});
const child = (name, token, kind = 'direct') => ({key:key(name), kind, token});
const list = (children, parent = 1, single = false, target = 'root') => ({parent, target, single, children});

// @ref LLP 0452#b1
function literalKeys() {
  const {react: R, host, root, reconciler, sync, flush} =
    classHost({source, mode, hostMode:'mutation', instrumentMain:false});
  let serial = 0;
  function Leaf() {
    const [token] = R.useState(() => ++serial);
    return R.createElement('item', {token});
  }
  function show(tree) {
    sync(() => reconciler.updateContainer(tree, root, null, null));
    flush();
  }
  const words = [undefined, '-', '', undefined, '', '', '-'].map(value => {
    show(R.createElement(Leaf, {key:value}));
    return list([child(value, host.container.children[0].props.token)], 1, true);
  });
  show(null);
  return words;
}

// @ref LLP 0452#b2
function fromLegacy({groups:[group], tokens}) {
  const {owner, kind, key, target, single, children} = group;
  const parent = JSON.stringify([owner, kind === 'plain' ? 'root' : kind, key]);
  let next = 0;
  return list(children.map(item => item
    ? child(item.key === '-' ? undefined : item.key, tokens[next++], item.kind)
    : child(undefined, 0, 'hole')), parent, single, target);
}

// @ref LLP 0452#b3
function boundaries(frames) {
  const retired = [];
  let before = {key:key(), owner:0, latest:0, pending:0, screen:{view:'empty',identity:0}};
  return frames.map(({kind, key:name, origin, token, view}, i) => {
    const wake = kind === 'wake';
    const step = i+1;
    const after = {
      key: wake ? before.key : key(name),
      owner: wake || before.key.value === name ? before.owner : step,
      latest: wake ? before.latest : step,
      pending: wake ? (origin === before.pending ? 0 : before.pending) : kind === 'ready' ? 0 : step,
      screen: {view, identity:token},
    };
    const test = `H!Boundary(${tla(before)},${tla(after)},{${retired.join(',')}},${tla(kind)},${origin ?? step})`;
    if (before.owner !== after.owner && before.screen.identity) retired.push(before.screen.identity);
    before = after;
    return test;
  }).join(' /\\ ');
}

// @ref LLP 0452#b4
async function library(indexKeys) {
  const errors = [];
  const {react: R, host, root, reconciler, scheduler, sync, flush} = classHost({
    source, mode, hostMode:'mutation', instrumentMain:false, moveOnAppend:true,
    onCaughtError: error => errors.push(error.message),
  });
  const h = R.createElement;
  let next = 0;
  const cache = new Map();
  const gates = {body:Promise.withResolvers(), citations:Promise.withResolvers()};
  function Edition({name}) {
    return h(name, {edition: R.use(gates[name].promise)});
  }
  function resource(name) {
    return h(R.Suspense, {fallback:h(name, {edition:0})}, h(Edition, {name}));
  }
  function Row({id}) {
    const [token] = R.useState(() => ++next);
    const [text] = R.useState(() => cache.get(id) ?? '');
    return h('row', {id, token, text});
  }
  function Wizard({dirty}) {
    const [text] = R.useState(dirty ? 'edit' : '');
    return h('wizard', {text});
  }
  function Rows({ids, failed}) {
    if (failed) throw new Error('list failure');
    return ids.map((id, i) => h(Row, {id, key:indexKeys ? i : id}));
  }
  class Handler extends R.Component {
    state = {failed: false};
    static getDerivedStateFromError() { return {failed:true}; }
    render() { return this.state.failed ? h('error') : this.props.children; }
  }
  function Shell({i, ids}) {
    const [shell] = R.useState(() => ++next);
    return h('shell', {shell}, resource('body'), resource('citations'), h(Wizard, {key: i === 3 ? '' : '-', dirty: i === 1}),
      h(Handler, {key:i === 7 ? 'new' : 'old'},
        h(R.Activity, {mode:i === 2 ? 'hidden' : 'visible'}, h(Rows, {ids, failed:i === 6}))));
  }
  function render(tree) {
    sync(() => reconciler.updateContainer(tree, root, null, null));
    flush();
  }
  const mounts = new Map();
  const app = [];
  for (let i=1; i<=7; i++) {
    scheduler.unstable_advanceTime(1000);
    const ids = i === 2 ? ['', '-'] : i === 3 ? ['', 'c'] : ['-', ''];
    if (i === 4 || i === 5) {
      gates[i === 4 ? 'body' : 'citations'].resolve(2);
      await new Promise(resolve => setImmediate(resolve));
    }
    render(h(Shell, {i, ids}));
    if (i === 1) cache.set('-', 'saved');
    const [shell] = host.container.children;
    const [article, notes, wizard, ...rows] = shell.children;
    const body = article.props.edition, citations = notes.props.edition;
    const printed = body === 2 && citations === 2 && i !== 2 && i !== 6;
    if (i === 6) assert.equal(rows[0].type, 'error');
    const items = rows.filter(x => x.type === 'row');
    assert.deepEqual(items.map(item => item.props.id), i === 6 ? [] : ids);
    const children = items.map(({props, hidden}) => {
      assert.equal(Boolean(hidden), i === 2);
      if (!mounts.has(props.token)) mounts.set(props.token, mounts.size + 1);
      if (!indexKeys && i >= 4 && props.id === '-') assert.equal(props.text, 'saved');
      return child(props.id, mounts.get(props.token));
    });
    app.push({frame:list(children, i === 7 ? 2 : 1), shell:shell.props.shell,
      body, citations, printed, draft:wizard.props.text, visible:!items[0]?.hidden, error:rows[0].type === 'error',
      cache:cache.get('-')});
  }
  render(null);
  assert.deepEqual(errors, ['list failure']);
  return app;
}

async function acceptsLibrary(app) {
  const result = await check({
    source: String.raw`---- MODULE LibraryHistory ----
EXTENDS LifetimeHistory
Word == ${tla(app)}
Read == LET row == Word[step] IN
        /\ rows[Len(rows)] = row.frame
        /\ body = row.body /\ citations = row.citations /\ printed = row.printed
        /\ draft = row.draft /\ shell = row.shell
        /\ visible = row.visible /\ error = row.error /\ cache = row.cache
Observe == /\ step < Len(Word) /\ Next /\ Read'
NeverAccepted == ~(Len(Word) = End /\ step = End /\ printed /\ LibraryPolicy /\ RetirementHistory)
====`,
    config:'INIT Init\nNEXT Observe\nCONSTANT End = 7\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule,
  });
  if (!modelTraceAccepted(result)) return false;
  checkTraceCursor(result, {rows: app.length, start: 0, cursor: 'step'});
  return true;
}

const ordinary = {literal:literalKeys()};
const traces = await observeJson(fileURLToPath(new URL('./observe-lifetime.mjs',import.meta.url)),[source,mode],mode);
let boundaryCount = 0;
for (const [name,frames] of Object.entries(traces)) {
  if (name.startsWith('suspense-')) {
    assert(await validates(boundaries(frames)), '0452#b3 ' + name);
    const wrong = structuredClone(frames);
    wrong.at(-1).token = 0;
    assert(!await validates(boundaries(wrong)), '0452#b3 corrupted ' + name);
    boundaryCount++;
  } else if (frames.every(f => f.groups.length === 1 && !f.duplicate)) {
    ordinary[name] = frames.map(fromLegacy);
  }
}
for (const [name,frames] of Object.entries(ordinary)) {
  assert(await validates('H!History(' + tla(frames) + ')'), '0452#b2 ' + name);
  const invalid = structuredClone(frames);
  invalid.at(-1).children.find(c => c.kind !== 'hole').token = 0;
  assert(!await validates('H!History(' + tla(invalid) + ')'), '0452#b2 corrupt ' + name);
}
const app = await library(false);

assert(await acceptsLibrary(app),'0452#b4 application witness');
assert(!await acceptsLibrary(await library(true)),'0452#b4 index drift');
assert(!await acceptsLibrary(app.slice(0,-1)),'0452#b4 truncated word');
assert(!await acceptsLibrary(app.concat(app.at(-1))),'0452#b4 extra turn');
for (const edit of [x => x[3].printed = true, x => x[3].draft = 'edit', x => x[3].cache = '', x => x[6].error = true]) {
  const bad = structuredClone(app);
  edit(bad);
  assert(!await acceptsLibrary(bad),'0452#b4 corrupted history');
}
console.log(JSON.stringify({ordinary:Object.keys(ordinary), boundaryCount, app}));
