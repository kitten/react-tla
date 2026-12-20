import { parseModule } from 'tla-ts';
import { combinedInput } from '../../public/integration-obligations.mjs';
import { requireSeam } from './seam-graph.mjs';

const entries = record => Object.entries(record ?? {});
export function bool(value) {
  requireSeam(typeof value === 'boolean', 'expected predicate');
  return value;
}
function integer(value) {
  requireSeam(Number.isSafeInteger(value), 'expected safe integer');
  return value;
}
const ops = {
  '=': (a, b) => a === b,
  '#': (a, b) => a !== b,
  '~': a => !bool(a),
  '=>': (a, b) => !bool(a) || bool(b),
  '+': (a, b) => integer(integer(a) + integer(b)),
  '<=': (a, b) => integer(a) <= integer(b),
  '>': (a, b) => integer(a) > integer(b),
};

// Local expressions stay in TLA+. Only scalar observations and a small
// language of caller connectives are interpreted outside the checker.
export function compileSeam(product) {
  const { request: q } = product.evidence;
  requireSeam(
    combinedInput(product) && !product.claims.some(c => c.assumedBy.length),
    'sensitive premise',
  );
  requireSeam(!entries(q.properties).length, 'joint temporal formula');
  requireSeam(
    !JSON.stringify(q).includes('Seam') && !Object.hasOwn(product.modules, 'SeamGraph'),
    'reserved name',
  );
  const root = parseModule(product.modules[product.root]);
  const parts = Object.keys(q.models).map((id, index) => ({
    id,
    index,
    variables: root.variables.map(v => v.name).filter(x => x.startsWith(id + '_')),
    tests: [],
    actions: new Map(),
    initial: 'TRUE',
  }));
  const locals = Object.keys(q.state ?? {});
  function owners(text) {
    const tokens = text.match(/[A-Za-z]\w*!?/g) ?? [];
    const found = parts.filter(p => tokens.some(t => t === p.id + '!' || t.startsWith(p.id + '_')));
    if (tokens.some(t => locals.includes(t))) found.push(null);
    return found;
  }
  function syntax(text) {
    requireSeam(!/[\r\n]|\\\*|\(\*/.test(text), 'multiline expression or comment');
    const line = 'Value == (' + text + ')';
    const unit = parseModule('---- MODULE SeamTerm ----\n' + line + '\n====');
    const read = node => {
      const r = node.location.range;
      requireSeam(r?.start.line === 2 && r.end.line === 2, 'expression range');
      return line.slice(r.start.column - 1, r.end.column);
    };
    return { body: unit.definitions[0].body, read };
  }
  function expression(text, action = false) {
    const { body, read } = syntax(text);
    function compile(node) {
      const term = read(node);
      const ids = owners(term);
      if (ids.length === 1 && ids[0]) {
        const part = ids[0];
        let probe = term;
        const after = term.includes("'");
        if (after) {
          requireSeam(action && !/!|"|\bUNCHANGED\b/.test(term), 'mixed action expression');
          const stripped = term.replace(/\b([A-Za-z]\w*)'/g, (_, v) => {
            requireSeam(part.variables.includes(v), 'unsupported prime');
            return '';
          });
          requireSeam(
            !stripped.includes("'") &&
              !part.variables.some(v => stripped.match(/\w+/g)?.includes(v)),
            'mixed before and after',
          );
          probe = term.replaceAll("'", '');
        }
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
      if (op === '\\in') {
        const x = compile(node.args[0]),
          set = node.args[1];
        if (set.kind === 'SetEnumeration') {
          const options = set.elements.map(compile);
          return (s, t) => options.some(f => f(s, t) === x(s, t));
        }
        if (set.operator === '..') {
          const [lo, hi] = set.args.map(compile);
          return (s, t) => integer(lo(s, t)) <= integer(x(s, t)) && x(s, t) <= integer(hi(s, t));
        }
      }
      requireSeam(Object.hasOwn(ops, op), 'unsupported caller ' + op);
      const args = node.args.map(compile);
      return (s, t) => ops[op](...args.map(f => f(s, t)));
    }
    return compile(body);
  }
  const formulas = (map, action = false) =>
    entries(map).map(([k, v]) => [k, expression(v, action)]);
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
          const [a, b] = node.args.map(x => expression(read(x), true));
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
      when: expression(s.when ?? 'TRUE'),
      enabled: s.enabledWhen && expression(s.enabledWhen),
      set: formulas(s.set),
      branches: formulas(s.branches, true),
      bindings: formulas(s.bindings, true),
    };
  });
  if (q.initial) {
    const ids = owners(q.initial);
    if (ids.length === 1 && ids[0]) ids[0].initial = q.initial;
  }
  const state = Object.fromEntries(
    entries(q.state).map(([k, v]) => {
      requireSeam(/^(?:TRUE|FALSE|\d+)$/.test(v), 'caller initialization');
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
    parts,
    steps,
    state,
    handoffs,
    initial: expression(q.initial ?? 'TRUE'),
    terminal: expression(q.terminal ?? 'FALSE'),
    covers: formulas(q.covers),
    invariants: formulas(q.invariants),
    budgets: formulas(q.budgetStops),
    histories: entries(q.sameHistory),
  };
}
