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
  const comparisons = [];
  const conjunctions = [];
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
  const same = (a, b) => root(a) === root(b);
  const isTrue = value => same(value, truth);
  function closeEqualities() {
    let changed;
    // Each change merges two existing classes, even for cyclic aliases.
    function merge(a, b) {
      if (same(a, b)) return;
      unify(a, b);
      changed = true;
    }
    do {
      changed = false;
      // A later assignment may identify the index in an earlier claim.
      // Unknown or conflicting keys cannot select a specific field.
      for (const { value, object, index } of projections) {
        const key = root(index).classKey;
        if (key == null) continue;
        merge(value, project(object, key));
      }
      const seen = new Map();
      for (const { value, kind, parts } of constructors) {
        // Equality has one truth value in either direction, including when
        // it is false and the operands cannot themselves be merged.
        const fields =
          kind[0] === 'Apply' && kind[1] === '='
            ? parts.map(([, v]) => root(v).id).sort((a, b) => a - b)
            : parts.map(([k, v]) => [k, root(v).id]);
        const key = JSON.stringify([kind, fields]);
        if (!seen.has(key)) seen.set(key, value);
        else merge(value, seen.get(key));
      }
      // Set order and multiplicity are unobservable. Equality with a
      // singleton fixes every enumerated member. Otherwise there is no
      // positional correspondence between the members of equal sets.
      const singles = new Map();
      for (const { value, elements } of sets) {
        const ids = [...new Set(elements.map(e => root(e).id))].sort((a, b) => a - b);
        const key = JSON.stringify(['SetEnumeration', ids]);
        if (!seen.has(key)) seen.set(key, value);
        else merge(value, seen.get(key));
        if (ids.length === 1) singles.set(root(value), elements[0]);
      }
      for (const { value, elements } of sets) {
        const member = singles.get(root(value));
        if (!member) continue;
        for (const e of elements) merge(member, e);
      }
      // A projection or assignment may identify a predicate only after
      // visiting its operands. Propagate known truth in both directions.
      // Each Boolean has exactly one complement, even before its value
      // is known. Record both directions so that ~~x and x coincide.
      const complements = new Map([
        [root(truth), falsity],
        [root(falsity), truth],
      ]);
      function complement(a, b) {
        const key = root(a);
        if (complements.has(key)) merge(b, complements.get(key));
        else complements.set(key, b);
      }
      for (const [value, opposite] of negations) {
        complement(value, opposite);
        complement(opposite, value);
      }
      for (const [value, parts] of conjunctions) {
        if (isTrue(value)) {
          for (const part of parts) merge(part, truth);
        }
        if (parts.every(isTrue)) merge(value, truth);
        if (parts.some(part => same(part, falsity))) merge(value, falsity);
      }
      for (const [predicate, op, left, right] of comparisons) {
        if (same(left, right)) merge(predicate, truth);
        // Equal inputs imply a subset, but a subset cannot equate inputs.
        if (op === '=' && isTrue(predicate)) merge(left, right);
      }
      for (const [predicate, item, set] of memberships) {
        const member = singles.get(root(set));
        if (!member) continue;
        // Membership in a singleton is the same Boolean as equality.
        const ids = [root(item).id, root(member).id].sort((a, b) => a - b);
        const key = JSON.stringify([['Apply', '='], ids]);
        if (seen.has(key)) merge(predicate, seen.get(key));
        else seen.set(key, predicate);
        if (isTrue(predicate)) merge(item, member);
        if (same(item, member)) merge(predicate, truth);
      }
    } while (changed);
  }
  const matches = [];
  const assertions = [];
  function comparison(op, args) {
    const result = application('Apply', op, args);
    comparisons.push([result, op, ...args]);
    return result;
  }
  // Keep equivalent negative predicates equal even when a caller stores
  // their result without asserting either truth value.
  function negate(value) {
    const result = application('Apply', '~', [value]);
    negations.push([result, value]);
    return result;
  }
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
  // Compare bound expressions up to renaming. Slot numbers must also
  // distinguish an outer variable from an inner one after LET expansion.
  let depth = 0;
  let symbolic = false;
  function abstraction(kind, patterns, domains, body, env, next) {
    const scope = new Map(env);
    const shape = patterns.map(({ name, names }, i) => {
      (names ?? [name]).forEach((id, j) => {
        const slot = term('Bound', [depth, i, j]);
        scope.set(id, { value: () => slot });
      });
      return names?.length ?? 'Name';
    });
    depth++;
    try {
      return application(kind, shape, [...domains, visit(body, scope, next)]);
    } finally {
      depth--;
    }
  }
  const at = Symbol('ExceptAt');
  function visit(node, env = new Map(), next = false, asserted = false, domainOnly = false) {
    if (!node || typeof node !== 'object') return fresh();
    const child = x => visit(x, env, next);
    // Only the selected field is asserted, never its siblings.
    function predicate(value) {
      if (asserted) assertions.push(value);
      return value;
    }
    if (node.kind === 'Prime') return visit(node.expression, env, true, asserted, domainOnly);
    if (node.kind === 'Unchanged') {
      const args = [child(node.expression), visit(node.expression, env, true)];
      return predicate(comparison('=', args));
    }
    if (node.kind === 'If' || node.kind === 'Case') {
      const parts =
        node.kind === 'If'
          ? [node.condition, node.consequent, node.alternative]
          : node.arms.flatMap(arm => [arm.condition, arm.body]).concat(node.other ?? []);
      return predicate(application(node.kind, null, parts.map(child)));
    }
    if (node.kind === 'And' || node.kind === 'Or') {
      const parts = node.operands.map(x => visit(x, env, next, asserted && node.kind === 'And'));
      const result = application(node.kind, null, parts);
      if (node.kind === 'And') conjunctions.push([result, parts]);
      return predicate(result);
    }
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
              const key = `${symbolic}/${time}/${positive}/${domain}/${depth}`;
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
      if (name === '=' || name === '\\subseteq') return predicate(comparison(name, args));
      if (name === '#') return predicate(negate(comparison('=', args)));
      if (name === '~') return predicate(negate(args[0]));
      if (name === '\\in' || name === '\\notin') {
        const positive = application(node.kind, '\\in', args);
        memberships.push([positive, ...args]);
        return predicate(name === '\\in' ? positive : negate(positive));
      }
      return predicate(application(node.kind, name, args));
    }
    if (node.kind === 'Number' || node.kind === 'String') return literal(node.kind, node.value);
    if (node.kind === 'Product') return application(node.kind, null, node.factors.map(child));
    if (node.kind === 'FunctionSet')
      return application(node.kind, null, [child(node.domain), child(node.range)]);
    if (node.kind === 'RecordSet') {
      const fields = [...node.fields].sort((a, b) =>
        a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
      );
      return application(
        node.kind,
        fields.map(f => f.name),
        fields.map(f => child(f.value)),
      );
    }
    if (node.kind === 'ExceptAt') return env.get(at) ?? fresh();
    if (node.kind === 'Except') {
      const base = child(node.function);
      const updates = node.updates.map(({ path, value }) => {
        const keys = path.map(step =>
          step.kind === 'Field'
            ? literal('String', step.name)
            : application('Index', null, step.args.map(child)),
        );
        const scope = new Map(env).set(at, application('OldValue', null, [base, ...keys]));
        return application('Update', null, [...keys, visit(value, scope, next)]);
      });
      return application(node.kind, null, [base, ...updates]);
    }
    if (
      node.kind === 'SetFilter' ||
      node.kind === 'SetMap' ||
      node.kind === 'Exists' ||
      node.kind === 'Forall' ||
      (node.kind === 'FunctionConstruction' &&
        (node.bounds.length !== 1 || node.bounds[0].pattern.kind !== 'Name'))
    ) {
      const bounds = node.bounds ?? [node.bound];
      return predicate(
        abstraction(
          node.kind,
          bounds.map(b => b.pattern),
          bounds.map(b => child(b.set)),
          node.body ?? node.predicate ?? node.expression,
          env,
          next,
        ),
      );
    }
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
    } else if (node.kind === 'FunctionConstruction') {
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
      if (symbolic || !keys || keys.some(k => k.key === undefined)) {
        unify(value, abstraction(node.kind, [pattern], [domain], node.body, env, next));
        return value;
      }
      // A filter may equate a symbolic domain to this enumeration. Keep
      // both representations, without recursively expanding fields in the
      // symbolic copy of a nested function.
      symbolic = true;
      try {
        unify(value, abstraction(node.kind, [pattern], [domain], node.body, env, next));
      } finally {
        symbolic = false;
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
  const claims = assertions.splice(0);
  for (const { node, path } of premises) {
    visit(node, new Map(), false, true);
    const before = claims.map(isTrue);
    for (const value of assertions.splice(0)) unify(value, truth);
    closeEqualities();
    if (claims.some((claim, i) => !before[i] && isTrue(claim))) matches.push(path);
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
