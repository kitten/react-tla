import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const modules = Object.fromEntries(Object.entries({
  ClassLifecycle: 'ClassLifecycle.tla',
  ClassCommit: 'ClassCommit.tla',
  ClassPayload: '../../l0/class-queue/ClassPayload.tla',
  ClassShallow: 'ClassShallow.tla',
  ClassComparison: 'ClassComparison.tla',
  RenderCommitContract: '../../../public/contracts/RenderCommitContract.tla',
  ReconcilerContract: '../../../public/contracts/ReconcilerContract.tla',
}).map(([name, file]) => [name, read(file)]));

const literal = value => Array.isArray(value) ? `<<${value.map(literal).join(', ')}>>` :
  typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);
const logLiteral = events => `<<${events.map(([kind, values]) => `Event(${literal(kind)}, ${literal(values)})`).join(', ')}>>`;

async function accepts(parent, source, config, validate) {
  const result = await check({
    source: `---- MODULE ClassReplay ----\nEXTENDS ${parent}\n${source}\n====`,
    config, loadModule: name => modules[name],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') {
    validate(result);
    return true;
  }
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

function setup(variant, {derived = false, legacy = false, requestInRender = false, watchContext = false} = {}) {
  const {react, reconciler, host, root, sync, flush} = classHost(variant);
  const {createElement: h, Component} = react;
  const report = [];
  const record = (kind, ...values) => report.push([kind, values]);
  const screen = () => host.container.children[0]?.props.value ?? [];
  let veto = false, instance, renderEnqueued = false, callsToDecision = 0;
  let previous, pendingSnapshot;
  const updates = [];
  const inputs = (props, state) => [props.step, state.x, state.y];
  const remember = subject => {previous = inputs(subject.props, subject.state);};
  const theme = react.createContext(0);
  class Subject extends Component {
    constructor(props) {
      super(props);
      this.state = {x: 0, y: 0};
      record('constructor', props.step);
    }
    shouldComponentUpdate() {callsToDecision++; return !veto;}
    componentDidMount() {
      remember(this);
      record('did-mount', ...screen());
    }
    componentDidUpdate(props, state, snapshot) {
      updates.push({received: inputs(props, state), previous, snapshot, pendingSnapshot});
      pendingSnapshot = undefined;
      remember(this);
      record('did-update', ...(snapshot ?? []), ...screen());
    }
    componentWillUnmount() {record('will-unmount', ...screen());}
    render() {
      const {x, y} = this.state;
      record('render', x, y);
      if (requestInRender && !renderEnqueued) {
        renderEnqueued = true;
        this.setState({x: 4}, callback);
      }
      return h('class-value', {value: [x, y]});
    }
  }
  if (watchContext) Subject.contextType = theme;
  if (derived) Subject.getDerivedStateFromProps = props => ({y: props.step});
  if (legacy) {
    Subject.prototype.UNSAFE_componentWillMount = () => record('will-mount');
    Subject.prototype.UNSAFE_componentWillReceiveProps = props => record('will-receive', props.step);
    Subject.prototype.UNSAFE_componentWillUpdate = (_props, state) => record('will-update', state.x, state.y);
  }
  if (!legacy || derived) {
    Subject.prototype.getSnapshotBeforeUpdate = (props, state) => {
      const snap = [props.step, state.x, state.y, ...screen()];
      record('snapshot', ...snap);
      pendingSnapshot = snap;
      return snap;
    };
  }
  const callback = function () {
    assert.equal(this, instance);
    record('callback', this.state.x, this.state.y);
  };
  const ref = value => {instance = value;};
  const render = (step, context = 0, child = h(Subject, {step, ref})) => reconciler.updateContainer(
    watchContext ? h(theme.Provider, {value: context}, child) : child, root, null, null,
  );
  host.setCommitObserver(stage => {
    if (stage === 'publish') record('publish', ...screen());
  });
  const consume = run => {
    sync(run);
    flush();
    for (const update of updates.splice(0)) {
      assert.deepEqual(update.received, update.previous, 'Expected prior props and state in componentDidUpdate');
      assert.equal(update.snapshot, update.pendingSnapshot, 'Expected the original snapshot in componentDidUpdate');
    }
    // A veto publishes instance state without calling componentDidUpdate.
    if (instance) remember(instance);
    return report.splice(0);
  };
  const command = (op, props, kind, arg, policy = 'allow', context = false, hasCallback = false, follow = 'none') =>
    `Offer(Command(${[op, props, kind, arg, policy, derived, legacy, context, hasCallback, follow]
      .map(literal).join(', ')}))`;
  const submit = (arg, cb = callback) => instance.setState({x: arg}, cb);
  return {consume, render, submit, command, callback, instance: () => instance, screen,
    veto: () => {veto = true;}, decisions: () => callsToDecision};
}

async function replayLifecycle(steps) {
  const actions = steps.flatMap(([offer, observed]) =>
    [offer, 'Seal', 'Mutate', 'Layout',
      `UNCHANGED vars /\\ trace = ${logLiteral(observed)}`]);
  const source = `VARIABLE pos
ReplayInit == Init /\\ pos = 0
ReplayNext ==
  /\\ pos < ${actions.length}
  /\\ CASE
${actions.map((action, index) => `     ${index ? '[]' : '  '} pos = ${index} -> (${action})`).join('\n')}
  /\\ UNCHANGED remaining
  /\\ pos' = pos + 1
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars, pos>>
NeverAccepted == pos < ${actions.length}`;
  const config = 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Cases = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE';
  return accepts('ClassLifecycle', source, config, result =>
    checkTraceCursor(result, {cursor: 'pos', start: 0, rows: actions.length}));
}

function splitLater(events) {
  const first = events.findIndex(([kind]) => kind === 'render');
  const next = events.findIndex(([kind], index) => index > first && kind === 'render');
  assert.ok(first >= 0 && next > first, 'Expected two attempts');
  return [events.slice(0, next), events.slice(next)];
}

export async function observeLifecycle(variant) {
  const cases = [];
  const modern = setup(variant, {derived: true});
  const mount = [modern.command('mount', 1, 'noop', 0), modern.consume(() => modern.render(1))];
  const props = [modern.command('props', 2, 'append', 0, 'allow', false, true),
    modern.consume(() => {
      modern.render(2);
      modern.instance().setState((state, props) => ({x: 10 * state.x + props.step}), modern.callback);
    })];
  modern.veto();
  const bailout = [modern.command('update', 2, 'merge', 1, 'deny', false, true),
    modern.consume(() => modern.submit(1))];
  assert.equal(modern.instance().state.x, 1);
  assert.deepEqual(modern.screen(), [2, 2]);
  const beforeForce = modern.decisions();
  const force = [modern.command('update', 2, 'force', 0, 'deny', false, true),
    modern.consume(() => modern.instance().forceUpdate(modern.callback))];
  assert.equal(modern.decisions(), beforeForce);
  const unmount = [modern.command('unmount', 0, 'noop', 0),
    modern.consume(() => modern.render(0, 0, null))];
  cases.push(['derived-bailout-force-snapshot', [mount, props, bailout, force, unmount]]);

  const legacy = setup(variant, {legacy: true});
  cases.push(['legacy-order', [
    [legacy.command('mount', 1, 'noop', 0), legacy.consume(() => legacy.render(1))],
    [legacy.command('props', 2, 'noop', 0), legacy.consume(() => legacy.render(2))],
  ]]);

  const guarded = setup(variant, {derived: true, legacy: true});
  const guardedLog = [];
  const originalError = console.error;
  let guardedMount;
  try {
    console.error = message => guardedLog.push(String(message));
    guardedMount = guarded.consume(() => guarded.render(1));
  } finally {
    console.error = originalError;
  }
  if (variant.mode === 'development') assert.ok(guardedLog.every(message => /Unsafe legacy lifecycles/.test(message)));
  else assert.deepEqual(guardedLog, []);
  cases.push(['new-lifecycles-suppress-legacy', [
    [guarded.command('mount', 1, 'noop', 0), guardedMount],
  ]]);

  const context = setup(variant, {derived: true, watchContext: true});
  const contextMount = [context.command('mount', 1, 'noop', 0), context.consume(() => context.render(1))];
  context.veto();
  const contextUpdate = [context.command('props', 1, 'noop', 0, 'deny', true),
    context.consume(() => context.render(1, 1))];
  cases.push(['context-despite-veto', [contextMount, contextUpdate]]);

  const chained = setup(variant, {derived: true});
  const chainedMount = [chained.command('mount', 1, 'noop', 0), chained.consume(() => chained.render(1))];
  const [first, second] = splitLater(chained.consume(() => chained.submit(1, function () {
    chained.callback.call(this);
    chained.submit(4);
  })));
  cases.push(['callback-queues-later-publication', [
    chainedMount,
    [chained.command('update', 1, 'merge', 1, 'allow', false, true, 'callback'), first],
    ['Follow', second],
  ]]);

  const duringRender = setup(variant, {requestInRender: true});
  const diagnostics = [];
  const error = console.error;
  let renderEvents;
  try {
    console.error = message => diagnostics.push(String(message));
    renderEvents = splitLater(duringRender.consume(() => duringRender.render(1)));
  } finally {
    console.error = error;
  }
  if (variant.mode === 'development') {
    assert.equal(diagnostics.length, 1);
    assert.match(diagnostics[0], /Cannot update during an existing state transition/);
  } else assert.deepEqual(diagnostics, []);
  cases.push(['render-queues-later-publication', [
    [duringRender.command('mount', 1, 'noop', 0, 'allow', false, false, 'render'), renderEvents[0]],
    ['Follow', renderEvents[1]],
  ]]);

  for (const [name, steps] of cases) assert.ok(await replayLifecycle(steps), `${name}: class lifecycle trace rejected`);
  const faulty = cases[0][1].map(([offer, log], index) =>
    [offer, index === 1 ? log.map(([kind, values]) => [kind, kind === 'snapshot' ? [...values, 0] : values]) : log]);
  assert.equal(await replayLifecycle(faulty), false, 'wrong snapshot accepted');
  return cases.map(([name, steps]) => ({name, observations: steps.map(([, log]) => log)}));
}

const shared = {x: 1};
const pureCases = [
  ['equal', {x: 1, y: 2}, {y: 2, x: 1}],
  ['nan', {x: NaN}, {x: NaN}],
  ['zeros', {x: +0}, {x: -0}],
  ['shared', {x: shared}, {x: shared}],
  ['copied', {x: {y: 1}}, {x: {y: 1}}],
  ['missing', {x: undefined}, {y: undefined}],
  ['extra', {x: 1}, {x: 1, y: 2}],
  ['changed', {x: 1}, {x: 2}],
];

async function checkPure(profile, same) {
  return accepts('ClassShallow', `ReplayNext == /\\ tested = "none"
  /\\ Compare(${literal(profile)}) /\\ decision' = ${literal(same)} /\\ UNCHANGED remaining
ReplaySpec == Init /\\ [][ReplayNext]_<<remaining,tested,decision>>
NeverAccepted == tested = "none"`,
  'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Profiles = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
  result => assert.deepEqual(result.violation.trace.map(({state}) => state.tested), ['none', profile],
    'Incomplete acceptance trace: unexpected replay phases'));
}

export async function observePure(variant) {
  const observations = [];
  for (const [profile, before, after] of pureCases) {
    const {react, reconciler, root, flush} = classHost(variant);
    let renders = 0;
    let instance;
    const ref = value => {instance = value;};
    class Subject extends react.PureComponent {
      state = before;
      render() {renders++; return null;}
    }
    const render = props => {
      reconciler.updateContainer(react.createElement(Subject, {...props, ref}), root, null, null);
      flush();
    };
    render(before);
    assert.equal(renders, 1);
    render(after);
    assert.ok(renders === 1 || renders === 2);
    assert.ok(await checkPure(profile, renders === 1), `${profile}: PureComponent trace rejected`);
    const propsRendered = renders === 2;
    const beforeState = renders;
    instance.updater.enqueueReplaceState(instance, after, null);
    flush();
    assert.ok(renders === beforeState || renders === beforeState + 1);
    assert.ok(await checkPure(profile, renders === beforeState), `${profile}: PureComponent state trace rejected`);
    observations.push({profile, propsRendered, stateRendered: renders !== beforeState});
  }
  assert.equal(await checkPure('copied', true), false, 'structural object equality was accepted');
  return observations;
}
