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
    // Ignoring primes can make an update such as history' = <<history>>
    // cyclic. Merge existing edges only, never allocate new projections here.
    for (const [key, child] of b.fields) {
      const fields = root(a).fields;
      if (fields.has(key)) unify(fields.get(key), child);
      else fields.set(key, child);
    }
  }
  const constructors = [];
  // Equal children also imply equal explicit constructors. Keep their
  // declared fields separate from projections added later by unification.
  // Iteration handles nested aliases, including cyclic state updates.
  function closeConstructors() {
    let changed;
    do {
      changed = false;
      const seen = new Map();
      for (const { value, kind, parts } of constructors) {
        const key = JSON.stringify([kind, parts.map(([k, v]) => [k, root(v).id])]);
        if (!seen.has(key)) seen.set(key, value);
        else if (root(value) !== root(seen.get(key))) {
          unify(value, seen.get(key));
          changed = true;
        }
      }
    } while (changed);
  }
  const matches = [];
  const equalities = [];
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
      return term(node.kind, name, args);
    }
    if (node.kind === 'Number' || node.kind === 'String') {
      const literal = term(node.kind, node.value);
      literal.key = node.value;
      return literal;
    }
    if (node.kind === 'SetEnumeration')
      return term(
        node.kind,
        null,
        node.elements.map(item => visit(item, env)),
      );
    if (node.kind === 'FieldAccess') return project(visit(node.record, env), node.field);
    if (node.kind === 'FunctionApplication' && node.args.length === 1) {
      const object = visit(node.function, env);
      // Resolve LET names and parameters first. An unknown index must not
      // collapse two unrelated projections onto the same field.
      const { key } = visit(node.args[0], env);
      return key === undefined ? fresh() : project(object, key);
    }
    const value = fresh();
    if (node.kind === 'Record') {
      for (const field of node.fields) value.fields.set(field.name, visit(field.value, env));
    } else if (node.kind === 'Tuple') {
      node.elements.forEach((element, i) => value.fields.set(i + 1, visit(element, env)));
    } else {
      for (const child of Object.values(node))
        if (child && typeof child === 'object') visit(child, env);
    }
    if (node.kind === 'Record' || node.kind === 'Tuple') {
      const parts = [...value.fields].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
      constructors.push({ value, kind: node.kind, parts });
    }
    return value;
  }
  visit(assertion);
  closeConstructors();
  const claims = equalities.splice(0);
  for (const { node, path } of premises) {
    visit(node);
    const before = claims.map(([a, b]) => root(a) === root(b));
    for (const [a, b] of equalities.splice(0)) unify(a, b);
    closeConstructors();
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
