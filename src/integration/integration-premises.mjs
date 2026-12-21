import { parseModule } from 'tla-ts';

function parse(text) {
  const unit = parseModule('---- MODULE Relation ----\nValue == (' + text + ')\n====');
  if (unit.units.length !== 1 || !unit.definitions[0]?.body) throw Error('Expected one expression');
  return unit.definitions[0].body;
}

// A conservative overlap check, not a decision procedure for implication.
// The same projection of equal records must agree, including through aliases.
function overlap(premises, assertion) {
  const symbols = new Map();
  let serial = 0;
  const fresh = () => ({ id: serial++, fields: new Map() });
  function term(kind, name, args = []) {
    const key = JSON.stringify([kind, name, args.map(arg => arg.id)]);
    if (!symbols.has(key)) symbols.set(key, fresh());
    return symbols.get(key);
  }
  function root(x) {
    if (x.parent) x.parent = root(x.parent);
    return x.parent ?? x;
  }
  function project(object, key) {
    const fields = root(object).fields;
    if (!fields.has(key)) fields.set(key, fresh());
    // Preserve the literal a constructor stored even after a caller assignment
    // has made some other term its representative.
    return fields.get(key);
  }
  function unify(left, right) {
    const a = root(left),
      b = root(right);
    if (a === b) return;
    b.parent = a;
    if (a.classKey === undefined) a.classKey = b.classKey;
    else if (b.classKey !== undefined && a.classKey !== b.classKey) a.classKey = null;
    // Ignoring primes can make an update such as history' = <<history>>
    // cyclic. Merge existing edges only, never allocate new projections here.
    for (const [key, child] of b.fields) {
      const fields = root(a).fields;
      if (fields.has(key)) unify(fields.get(key), child);
      else fields.set(key, child);
    }
  }
  const constructors = [];
  const sets = [];
  const projections = [];
  // Equal inputs imply equal results. The converse does not hold for
  // membership, arithmetic or an arbitrary caller-supplied operator.
  function application(kind, name, args) {
    const value = term(kind, name, args);
    constructors.push({ value, kind: [kind, name], parts: [...args.entries()] });
    return value;
  }
  // Equal children also imply equal explicit constructors. Keep their
  // declared fields separate from projections added later by unification.
  // Iteration handles nested aliases, including cyclic state updates.
  function closeEqualities() {
    let changed;
    do {
      changed = false;
      // A later assignment may identify the index in an earlier claim.
      // Unknown or conflicting keys cannot select a specific field.
      for (const { value, object, index } of projections) {
        const key = root(index).classKey;
        if (key == null) continue;
        const field = project(object, key);
        if (root(value) !== root(field)) {
          unify(value, field);
          changed = true;
        }
      }
      const seen = new Map();
      for (const { value, kind, parts } of constructors) {
        const key = JSON.stringify([kind, parts.map(([k, v]) => [k, root(v).id])]);
        if (!seen.has(key)) seen.set(key, value);
        else if (root(value) !== root(seen.get(key))) {
          unify(value, seen.get(key));
          changed = true;
        }
      }
      // Set order and multiplicity are unobservable. Equality with a
      // singleton fixes every enumerated member. Otherwise there is no
      // positional correspondence between the members of equal sets.
      const singles = new Map();
      for (const { value, elements } of sets) {
        const ids = [...new Set(elements.map(e => root(e).id))].sort((a, b) => a - b);
        const key = JSON.stringify(['SetEnumeration', ids]);
        if (!seen.has(key)) seen.set(key, value);
        else if (root(value) !== root(seen.get(key))) {
          unify(value, seen.get(key));
          changed = true;
        }
        if (ids.length === 1) singles.set(root(value), elements[0]);
      }
      for (const { value, elements } of sets) {
        const member = singles.get(root(value));
        if (!member) continue;
        for (const e of elements) {
          if (root(member) === root(e)) continue;
          unify(member, e);
          changed = true;
        }
      }
    } while (changed);
  }
  const matches = [];
  const equalities = [];
  const subsets = [];
  function visit(node, env = new Map()) {
    if (!node || typeof node !== 'object') return fresh();
    if (node.kind === 'Prime') return visit(node.expression, env);
    if (node.kind === 'Let') {
      const scope = new Map(env);
      for (const def of node.definitions) scope.set(def.name, { def, scope: new Map(scope) });
      return visit(node.body, scope);
    }
    if (node.kind === 'Identifier' || node.kind === 'Apply') {
      const name = node.name ?? node.operator;
      if (env.has(name)) {
        const { value, def, scope } = env.get(name);
        if (value) return value;
        const local = new Map(scope);
        def.params.forEach(({ name }, i) => local.set(name, { value: visit(node.args?.[i], env) }));
        return visit(def.body, local);
      }
      if (node.kind === 'Identifier') return term(node.kind, name);
      const args = node.args.map(x => visit(x, env));
      if (node.operator === '=') equalities.push(args);
      if (node.operator === '\\subseteq') subsets.push(args);
      return application(node.kind, name, args);
    }
    if (node.kind === 'Number' || node.kind === 'String') {
      const literal = term(node.kind, node.value);
      literal.key = node.value;
      if (literal.classKey === undefined) literal.classKey = node.value;
      return literal;
    }
    if (node.kind === 'SetEnumeration') {
      const value = fresh();
      sets.push({ value, elements: node.elements.map(item => visit(item, env)) });
      return value;
    }
    if (node.kind === 'FieldAccess') return project(visit(node.record, env), node.field);
    if (node.kind === 'FunctionApplication' && node.args.length === 1) {
      const object = visit(node.function, env);
      // Resolve LET names and parameters first. An unknown index must not
      // collapse two unrelated projections onto the same field.
      const index = visit(node.args[0], env);
      if (index.key !== undefined) return project(object, index.key);
      const value = application(node.kind, null, [object, index]);
      projections.push({ value, object, index });
      return value;
    }
    const value = fresh();
    if (node.kind === 'Record') {
      for (const field of node.fields) value.fields.set(field.name, visit(field.value, env));
    } else if (node.kind === 'Tuple') {
      node.elements.forEach((element, i) => value.fields.set(i + 1, visit(element, env)));
    } else if (
      node.kind === 'FunctionConstruction' &&
      node.bounds.length === 1 &&
      node.bounds[0].pattern.kind === 'Name' &&
      node.bounds[0].set.kind === 'SetEnumeration'
    ) {
      // Evaluate the syntax at each explicit key. Empty domains impose
      // no equality on their bodies, and a bound key can index a tuple.
      const { pattern, set } = node.bounds[0];
      const keys = set.elements.map(element => visit(element, env));
      if (keys.some(k => k.key === undefined)) {
        visit(node.body, env);
        return value;
      }
      for (const key of keys) {
        if (value.fields.has(key.key)) continue;
        const local = new Map(env).set(pattern.name, { value: key });
        value.fields.set(key.key, visit(node.body, local));
      }
    } else {
      for (const child of Object.values(node))
        if (child && typeof child === 'object') visit(child, env);
      return value;
    }
    // Tuples and records are functions with numeric and string keys.
    const parts = [...value.fields].sort(([a], [b]) =>
      typeof a === typeof b ? (a < b ? -1 : a > b ? 1 : 0) : typeof a === 'number' ? -1 : 1,
    );
    constructors.push({ value, kind: 'Function', parts });
    return value;
  }
  visit(assertion);
  closeEqualities();
  // Equality suffices for a subset claim, but a subset premise must
  // never merge its operands.
  const claims = [...equalities.splice(0), ...subsets];
  for (const { node, path } of premises) {
    visit(node);
    const before = claims.map(([a, b]) => root(a) === root(b));
    for (const [a, b] of equalities.splice(0)) unify(a, b);
    closeEqualities();
    if (claims.some(([a, b], i) => !before[i] && root(a) === root(b))) matches.push(path);
  }
  return matches;
}

export function coupling(request, joint) {
  const premises = {};
  const groups = [];
  function group(name, values) {
    const terms = [];
    for (const [part, value] of Object.entries(values)) {
      if (value === undefined || value === true) continue;
      const path = name + '.' + part;
      premises[path] = value;
      terms.push({ path, node: parse(value) });
    }
    groups.push(terms);
  }
  const assignments = (record, prime = '') =>
    Object.fromEntries(
      Object.entries(record ?? {}).map(([k, v]) => ['set.' + k, k + prime + ' = (' + v + ')']),
    );
  group('JointInit', { where: request.initial, ...assignments(request.state) });
  if (request.terminal !== undefined) premises['JointNext.terminal'] = request.terminal;
  const assertions = [...joint];
  for (const [name, step] of Object.entries(request.steps)) {
    const filters = Object.fromEntries(
      Object.entries(step.advance ?? {}).map(([k, v]) => ['advance.' + k, v]),
    );
    group(name, { when: step.when, ...filters, ...assignments(step.set, "'"), where: step.where });
    if (step.fair) premises[name + '.fair'] = step.fair + '_JointState(Step_' + name + ')';
    for (const [key, expr] of Object.entries(step.bindings ?? {}))
      assertions.push(['BINDING', 'Binding_' + name + '_' + key, expr]);
  }
  const claims = assertions.map(([section, name, formula]) => {
    const node = parse(formula);
    const assumedBy = groups.flatMap(terms => overlap(terms, node));
    for (const { path } of groups.flat())
      if (premises[path].trim() === formula.trim() && !assumedBy.includes(path))
        assumedBy.push(path);
    return { name, section, formula, assumedBy, premises: Object.keys(premises) };
  });
  return { premises, claims };
}
