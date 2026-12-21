import { parseModule } from 'tla-ts';

function parse(text) {
  const unit = parseModule('---- MODULE Relation ----\nValue == (' + text + ')\n====');
  if (unit.units.length !== 1 || !unit.definitions[0]?.body) throw Error('Expected one expression');
  return unit.definitions[0].body;
}

// A conservative overlap check, not a decision procedure for implication.
// The same projection of equal records must agree, including through aliases.
function overlap(premises, assertion, variables, section) {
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
    // A self-referential premise such as history = <<history>> can be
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
  const memberships = [];
  const inequalities = [];
  const negations = [];
  const truth = term('Identifier', 'TRUE');
  const falsity = term('Identifier', 'FALSE');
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
      // An alias or projection can supply the predicate after it was
      // negated. Propagate only known truth values across that negation.
      for (const [value, opposite] of negations) {
        for (const [from, to] of [
          [truth, falsity],
          [falsity, truth],
        ]) {
          if (root(value) === root(from) && root(opposite) !== root(to)) {
            unify(opposite, to);
            changed = true;
          }
          if (root(opposite) === root(from) && root(value) !== root(to)) {
            unify(value, to);
            changed = true;
          }
        }
      }
      for (const [predicate, item, set] of memberships) {
        if (root(predicate) !== root(truth)) continue;
        const member = singles.get(root(set));
        if (member && root(item) !== root(member)) {
          unify(item, member);
          changed = true;
        }
      }
      for (const [predicate, left, right] of inequalities) {
        if (root(predicate) === root(falsity) && root(left) !== root(right)) {
          unify(left, right);
          changed = true;
        }
      }
    } while (changed);
  }
  const matches = [];
  const equalities = [];
  const subsets = [];
  const negated = new Map([
    ['#', '='],
    ['=', '#'],
    ['\\in', '\\notin'],
    ['\\notin', '\\in'],
  ]);
  function operatorArgument(arg, env) {
    if (arg.kind === 'Lambda') {
      const params = arg.params.map(name => ({ name }));
      return { def: { params, body: arg.body }, scope: env };
    }
    const name = arg.name ?? arg.operator;
    if (arg.kind !== 'OperatorReference' && arg.kind !== 'Identifier')
      throw Error('Unsupported integration operator argument: ' + arg.kind);
    return env.get(name) ?? { operator: name };
  }
  function literal(kind, key) {
    const value = term(kind, key);
    value.key = key;
    if (value.classKey === undefined) value.classKey = key;
    return value;
  }
  function visit(node, env = new Map(), next = false, asserted = false, domainOnly = false) {
    if (!node || typeof node !== 'object') return fresh();
    const child = x => visit(x, env, next);
    // Only the selected field is asserted, never its siblings.
    function predicate(value) {
      if (asserted) equalities.push([value, truth]);
      return value;
    }
    if (node.kind === 'Prime') return visit(node.expression, env, true, asserted, domainOnly);
    if (node.kind === 'Unchanged') {
      const args = [child(node.expression), visit(node.expression, env, true)];
      equalities.push(args);
      return application('Apply', '=', args);
    }
    if (node.kind === 'If')
      return application(
        node.kind,
        null,
        [node.condition, node.consequent, node.alternative].map(child),
      );
    if (node.kind === 'And' || node.kind === 'Or')
      return application(
        node.kind,
        null,
        node.operands.map(x => visit(x, env, next, asserted && node.kind === 'And')),
      );
    if (node.kind === 'Always') return visit(node.expression, env, next, asserted);
    if (node.kind === 'Let') {
      const scope = new Map(env);
      for (const def of node.definitions) scope.set(def.name, { def, scope: new Map(scope) });
      return visit(node.body, scope, next, asserted, domainOnly);
    }
    if (node.kind === 'Identifier' || node.kind === 'Apply') {
      const binding = env.get(node.name ?? node.operator);
      if (binding?.value) return binding.value(next, asserted, domainOnly);
      if (binding?.def) {
        const { def, scope } = binding;
        const local = new Map(scope);
        // A local operator may prime its argument. Expand at the use
        // site, sharing repeated references within each context.
        def.params.forEach(({ name, arity }, i) => {
          // Pass operator definitions with their lexical scope. Their
          // arguments are supplied later at the call to the parameter.
          if (arity) {
            local.set(name, operatorArgument(node.args[i], env));
            return;
          }
          const values = new Map();
          local.set(name, {
            value(time, positive, domain) {
              const key = `${time}/${positive}/${domain}`;
              if (!values.has(key))
                values.set(key, visit(node.args?.[i], env, time, positive, domain));
              return values.get(key);
            },
          });
        });
        return visit(def.body, local, next, asserted, domainOnly);
      }
      const name = binding?.operator ?? node.name ?? node.operator;
      if (node.kind === 'Identifier')
        return predicate(term(node.kind, next && variables.has(name) ? name + "'" : name));
      const args = node.args.map((x, i) =>
        visit(x, env, next, asserted && name === '=>' && i === 1, name === 'DOMAIN'),
      );
      if (name === '-.' && typeof args[0].key === 'number') return literal('Number', -args[0].key);
      // Preserve a comparison through LET expansion so that negating
      // inequality has the same force as a direct equality filter.
      const opposite = name === '~' && args[0].opposite;
      const op = opposite ? opposite.op : name;
      const operands = opposite ? opposite.args : args;
      const result = application(node.kind, op, operands);
      if (negated.has(op)) result.opposite = { op: negated.get(op), args: operands };
      if (op === '=') equalities.push(operands);
      if (op === '\\subseteq') subsets.push(operands);
      // A predicate used as a filter is true. Comparing two predicate
      // results does not assert either of them or equate their arguments.
      if (op === '\\in') memberships.push([result, ...operands]);
      if (op === '#') inequalities.push([result, ...operands]);
      if (op === '~') negations.push([result, operands[0]]);
      if (op === '\\notin') {
        const positive = application(node.kind, '\\in', operands);
        memberships.push([positive, ...operands]);
        negations.push([result, positive]);
      }
      return op === '=' ? result : predicate(result);
    }
    if (node.kind === 'Number' || node.kind === 'String') return literal(node.kind, node.value);
    if (node.kind === 'SetEnumeration') {
      const value = fresh();
      value.elements = node.elements.map(child);
      sets.push({ value, elements: value.elements });
      return value;
    }
    if (node.kind === 'FieldAccess') return predicate(project(child(node.record), node.field));
    if (node.kind === 'FunctionApplication') {
      if (node.args.length !== 1)
        return predicate(application(node.kind, null, [node.function, ...node.args].map(child)));
      const object = child(node.function);
      // Resolve LET names and parameters first. An unknown index must not
      // collapse two unrelated projections onto the same field.
      const index = child(node.args[0]);
      if (index.key !== undefined) return predicate(project(object, index.key));
      const value = application(node.kind, null, [object, index]);
      projections.push({ value, object, index });
      return predicate(value);
    }
    const value = fresh();
    if (node.kind === 'Record') {
      for (const field of node.fields) value.fields.set(field.name, child(field.value));
    } else if (node.kind === 'Tuple') {
      node.elements.forEach((element, i) => value.fields.set(i + 1, child(element)));
    } else if (
      node.kind === 'FunctionConstruction' &&
      node.bounds.length === 1 &&
      node.bounds[0].pattern.kind === 'Name'
    ) {
      // Evaluate the syntax at each explicit key. Empty domains impose
      // no equality on their bodies, and a bound key can index a tuple.
      const { pattern, set } = node.bounds[0];
      // Resolve the domain through the same lexical scope as an index.
      // Only a literal enumeration carries elements, including an empty one.
      const domain = child(set);
      // DOMAIN [x \in S |-> e] is S, even when S is a state variable.
      // Record that fact for caller aliases. A direct DOMAIN use needs
      // no body, so its comparisons cannot become additional premises.
      unify(domain, application('Apply', 'DOMAIN', [value]));
      if (domainOnly) return value;
      const keys = domain.elements;
      if (!keys || keys.some(k => k.key === undefined)) {
        child(node.body);
        return value;
      }
      for (const key of keys) {
        if (value.fields.has(key.key)) continue;
        const local = new Map(env).set(pattern.name, { value: () => key });
        value.fields.set(key.key, visit(node.body, local, next));
      }
    } else {
      for (const child of Object.values(node))
        if (child && typeof child === 'object') visit(child, env, next);
      return value;
    }
    // Tuples and records are functions with numeric and string keys.
    const parts = [...value.fields].sort(([a], [b]) =>
      typeof a === typeof b ? (a < b ? -1 : a > b ? 1 : 0) : typeof a === 'number' ? -1 : 1,
    );
    constructors.push({ value, kind: 'Function', parts });
    return value;
  }
  // A state formula applies on both sides of a step. A binding instead
  // relates two distinct states, even when it compares the same variable.
  visit(assertion, new Map(), false, true);
  if (section !== 'BINDING') visit(assertion, new Map(), true, true);
  closeEqualities();
  // Equality suffices for a subset claim, but a subset premise must
  // never merge its operands.
  const claims = [...equalities.splice(0), ...subsets];
  for (const { node, path } of premises) {
    visit(node, new Map(), false, true);
    const before = claims.map(([a, b]) => root(a) === root(b));
    for (const [a, b] of equalities.splice(0)) unify(a, b);
    closeEqualities();
    if (claims.some(([a, b], i) => !before[i] && root(a) === root(b))) matches.push(path);
  }
  return matches;
}

export function coupling(request, joint, variables) {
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
    const assumedBy = groups.flatMap(terms => overlap(terms, node, variables, section));
    for (const { path } of groups.flat())
      if (premises[path].trim() === formula.trim() && !assumedBy.includes(path))
        assumedBy.push(path);
    return { name, section, formula, assumedBy, premises: Object.keys(premises) };
  });
  return { premises, claims };
}
