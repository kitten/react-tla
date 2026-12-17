import assert from 'node:assert/strict';
import {load} from './packages.mjs';

const R = load('react'), I = load('react-is');
const context = R.createContext(null), sym = name => Symbol.for('react.' + name);
const view = sym('view_transition');
const cases = {
  host: 'div', fn: function Page() {}, ContextProvider: context, ContextConsumer: context.Consumer,
  Memo: R.memo(() => null), ForwardRef: R.forwardRef((p, ref) => null),
  Lazy: R.lazy(() => assert.fail('initialized')), Fragment: R.Fragment, StrictMode: R.StrictMode,
  Profiler: R.Profiler, Suspense: R.Suspense, SuspenseList: sym('suspense_list'), view,
  reference: {$$typeof: sym('client.reference')}, module: {getModuleId: 0},
  activity: sym('activity'), scope: sym('scope'), hidden: sym('legacy_hidden'),
  tracing: sym('tracing_marker'), record: {}, nil: null, number: 1,
  element: R.createElement('i'), portal: load('react-dom').createPortal(null, {nodeType: 1}),
};
const kinds = ['ContextProvider', 'ContextConsumer', 'Memo', 'ForwardRef', 'Lazy',
  'Fragment', 'StrictMode', 'Profiler', 'Suspense', 'SuspenseList', 'Portal'];
const names = new Map([...kinds, 'Element'].map(k => [I[k], k]));
names.set(view, 'view');
names.set(undefined, 'none');
function inspect(value) {
  const kind = names.get(I.typeOf(value));
  assert(kind);
  const matches = kinds.filter(name => I['is' + name](value));
  assert(matches.length <= 1);
  return [kind, I.isElement(value), matches[0] ?? 'none'];
}
const traces = [];
for (const [input, value] of Object.entries(cases)) {
  const valid = I.isValidElementType(value);
  const trace = [{state: {input, step: 0}}, {state: {step: 1, valid, category: inspect(value)}}];
  if (valid) trace.push({state: {step: 2, category: inspect(R.createElement(value))}});
  traces.push(trace);
}
process.stdout.write(JSON.stringify({TypePredicates: traces}));
