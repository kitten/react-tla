import { parseModule } from 'tla-ts';
import { combinedInput } from '../integration-obligations.mjs';
import { requireSeam } from './integration-seam-graph.mjs';

const entries = record => Object.entries(record ?? {});
export function bool(value) {
  requireSeam(typeof value === 'boolean', 'expected predicate');
  return value;
}
function integer(value) {
  // Everystate reports overflow before JavaScript loses integer precision.
  requireSeam(
    Number.isInteger(value) && value >= -2147483648 && value <= 2147483647,
    'integer range',
  );
  return value;
}
// Observations are booleans, integers or canonical encodings of finite
// sets. Delegate incompatible kinds to the checker for its exact diagnostic.
export function equal(a, b) {
  requireSeam(typeof a === typeof b, 'incompatible comparison');
  return a === b;
}
const ops = {
  '=': equal,
  '#': (a, b) => !equal(a, b),
  '~': a => !bool(a),
  '=>': (a, b) => !bool(a) || bool(b),
  '+': (a, b) => integer(integer(a) + integer(b)),
  '<=': (a, b) => integer(a) <= integer(b),
  '>': (a, b) => integer(a) > integer(b),
};

const builtins = new Set([
  ...Object.keys(ops),
  'Len',
  'Cardinality',
  'DOMAIN',
  '\\in',
  '\\notin',
  '\\subseteq',
  '\\cup',
  '\\cap',
  '..',
  '<',
  '>=',
  '-',
]);

// Local expressions stay in TLA+. Only scalar observations and a small
// language of caller connectives are interpreted outside the checker.
export function compileSeam(product, bindings) {
  const { request: q } = product.evidence;
  const root = parseModule(product.modules[product.root]);
  const combined = combinedInput(product);
  requireSeam(combined && !product.claims.some(c => c.assumedBy.length), 'sensitive premise');
  requireSeam(!entries(q.properties).length, 'joint temporal formula');
  requireSeam(
    !JSON.stringify(q).includes('Seam') && !Object.hasOwn(product.modules, 'SeamGraph'),
    'reserved name',
  );
  const parts = Array.from(bindings, ([id, binding], index) => ({
    id,
    index,
    binding,
    tests: [],
    actions: new Map(),
    initial: 'TRUE',
  }));
  const locals = Object.keys(q.state ?? {});
  const names = new Map();
  function register(name, symbol) {
    names.set(name, names.has(name) ? null : symbol);
  }
  for (const part of parts) {
    const { state, names: qualified, operators } = part.binding;
    for (const name of qualified.values()) register(name, { part, variable: state.includes(name) });
    for (const [name, arity] of operators) register(part.id + '!' + name, { part, arity });
  }
  for (const name of locals) register(name, { part: null, variable: true });

  // Attribute reads to exact declarations. An operator may close over
  // additional state of its own instance even if it has no arguments.
  function reads(root, generating = false) {
    const owners = new Set(),
      primes = [];
    let before = false;
    function reference(name, arity, primed = false) {
      const symbol = names.get(name);
      requireSeam(symbol && (symbol.arity ?? 0) === arity, 'unresolved reference ' + name);
      owners.add(symbol.part);
      if (primed) requireSeam(symbol.variable && symbol.part, 'unsupported prime');
      else if (symbol.variable || symbol.arity !== undefined) before = true;
    }
    function visit(node) {
      switch (node.kind) {
        case 'Number':
        case 'String':
          return;
        case 'Identifier':
          if (node.name !== 'TRUE' && node.name !== 'FALSE') reference(node.name, 0);
          return;
        case 'Prime':
          requireSeam(node.expression.kind === 'Identifier', 'compound prime');
          reference(node.expression.name, 0, true);
          primes.push(node);
          return;
        case 'Apply':
          if (!builtins.has(node.operator) || names.has(node.operator))
            reference(node.operator, node.args.length);
          node.args.forEach(visit);
          return;
        case 'And':
        case 'Or':
          // Everystate can enumerate each arm when generating states.
          // Check before a whole local predicate becomes an ALIAS observation.
          requireSeam(!generating || node.kind !== 'Or', 'disjunctive generator');
          node.operands.forEach(visit);
          return;
        case 'FunctionApplication':
          visit(node.function);
          node.args.forEach(visit);
          return;
        case 'FieldAccess':
          visit(node.record);
          return;
        case 'If':
          visit(node.condition);
          visit(node.consequent);
          visit(node.alternative);
          return;
        case 'Tuple':
        case 'SetEnumeration':
          node.elements.forEach(visit);
          return;
        default:
          requireSeam(false, 'unsupported scope or expression ' + node.kind);
      }
    }
    visit(root);
    return { ids: [...owners], primes, before };
  }
  function syntax(text) {
    requireSeam(!/[\r\n]|\\\*|\(\*/.test(text), 'multiline expression or comment');
    const line = 'Value == (' + text + ')';
    const unit = parseModule('---- MODULE SeamTerm ----\n' + line + '\n====');
    function span(node) {
      const r = node.location.range;
      requireSeam(r?.start.line === 2 && r.end.line === 2, 'expression range');
      return [r.start.column - 1, r.end.column];
    }
    // Preserve the caller's TLA+ for local evaluation. Replace only AST
    // Prime nodes with the corresponding variable in a target observation.
    function read(node, primes = []) {
      let [start, end] = span(node),
        term = '';
      for (const prime of primes) {
        const [a, b] = span(prime);
        requireSeam(a >= start && b <= end, 'overlapping expressions');
        term += line.slice(start, a) + prime.expression.name;
        start = b;
      }
      return term + line.slice(start, end);
    }
    return { body: unit.definitions[0].body, read };
  }
  const owners = text => reads(syntax(text).body).ids;
  function expression(text, context = 'state') {
    const { body, read } = syntax(text);
    function compile(node) {
      const { ids, primes, before } = reads(node, context === 'generator');
      if (ids.length === 1 && ids[0]) {
        const part = ids[0];
        const after = primes.length > 0;
        requireSeam(!after || (context === 'action' && !before), 'mixed before and after');
        const probe = read(node, primes);
        if (!part.tests.includes(probe)) part.tests.push(probe);
        const slot = part.tests.indexOf(probe);
        const get = (s, t) => (after ? t : s).at[part.index].values[slot];
        return Object.assign(get, { part, slot, after });
      }
      if (node.kind === 'Identifier') {
        if (node.name === 'TRUE' || node.name === 'FALSE') return () => node.name === 'TRUE';
        requireSeam(locals.includes(node.name), 'unresolved name');
        return s => s.vars[node.name];
      }
      if (node.kind === 'Number') return () => integer(node.value);
      if (node.kind === 'And' || node.kind === 'Or') {
        const args = node.operands.map(compile);
        return (s, t) =>
          node.kind === 'And' ? args.every(f => bool(f(s, t))) : args.some(f => bool(f(s, t)));
      }
      requireSeam(node.kind === 'Apply', 'unsupported caller ' + node.kind);
      const op = node.operator;
      if (op === '\\in' || op === '\\notin') {
        const x = compile(node.args[0]),
          set = node.args[1];
        if (set.kind === 'SetEnumeration') {
          const options = set.elements.map(compile);
          return (s, t) => {
            const value = x(s, t);
            // Check the entire enumeration, even after a matching member.
            const matches = options.map(f => equal(f(s, t), value));
            return matches.includes(true) === (op === '\\in');
          };
        }
        if (set.operator === '..') {
          const [lo, hi] = set.args.map(compile);
          return (s, t) => {
            const value = integer(x(s, t));
            const start = integer(lo(s, t)),
              end = integer(hi(s, t));
            return (start <= value && value <= end) === (op === '\\in');
          };
        }
      }
      requireSeam(Object.hasOwn(ops, op), 'unsupported caller ' + op);
      const args = node.args.map(compile);
      return (s, t) => ops[op](...args.map(f => f(s, t)));
    }
    return compile(body);
  }
  const formulas = (map, context) => entries(map).map(([k, v]) => [k, expression(v, context)]);
  const steps = entries(q.steps).map(([name, s], index) => {
    const action = 'SeamMove' + index;
    const active = entries(s.advance).map(([id, filter]) => {
      const part = parts.find(p => p.id === id);
      requireSeam(
        filter === true || owners(filter).every(p => p === part),
        'cross-participant advance',
      );
      part.actions.set(action, filter === true ? 'TRUE' : filter);
      return part;
    });
    const joins = [];
    if (s.where) {
      const ids = owners(s.where);
      if (ids.length === 1 && active.includes(ids[0])) {
        const { actions } = ids[0];
        actions.set(action, '(' + actions.get(action) + ') /\\ (' + s.where + ')');
      } else {
        const { body, read } = syntax(s.where);
        for (const node of body.kind === 'And' ? body.operands : [body]) {
          requireSeam(node.kind === 'Apply' && node.operator === '=', 'nonlocal relation');
          const [a, b] = node.args.map(x => expression(read(x), 'action'));
          requireSeam(
            a.after &&
              b.after &&
              active.includes(a.part) &&
              active.includes(b.part) &&
              a.part !== b.part,
            'nonlocal key',
          );
          joins.push([a, b]);
        }
      }
    }
    return {
      name,
      action,
      active,
      joins,
      fair: s.fair,
      when: expression(s.when ?? 'TRUE', 'generator'),
      enabled: s.enabledWhen && expression(s.enabledWhen),
      set: formulas(s.set),
      branches: formulas(s.branches, 'action'),
      bindings: formulas(s.bindings, 'action'),
    };
  });
  if (q.initial) {
    const ids = owners(q.initial);
    if (ids.length === 1 && ids[0]) ids[0].initial = q.initial;
  }
  const state = Object.fromEntries(
    entries(q.state).map(([k, v]) => {
      const { body } = syntax(v);
      requireSeam(
        body.kind === 'Number' ||
          (body.kind === 'Identifier' && ['TRUE', 'FALSE'].includes(body.name)),
        'caller initialization',
      );
      return [k, expression(v)()];
    }),
  );
  const handoffs = entries(q.handoffs).map(([id, h]) => ({
    id,
    pending: expression(h.pending),
    response: expression(h.response),
    release: expression(h.terminal ?? 'FALSE'),
    service: h.service,
    progress: h.progress !== false,
  }));
  return {
    combined,
    variables: root.variables.map(v => v.name),
    parts,
    steps,
    state,
    handoffs,
    initial: expression(q.initial ?? 'TRUE', 'generator'),
    terminal: expression(q.terminal ?? 'FALSE', 'generator'),
    covers: formulas(q.covers),
    invariants: formulas(q.invariants),
    budgets: formulas(q.budgetStops),
    histories: entries(q.sameHistory),
  };
}
