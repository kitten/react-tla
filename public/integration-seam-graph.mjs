import { check as typedCheck } from 'tla-ts';
import { complete, identity } from './integration-evidence.mjs';

export class Unsupported extends Error {}
export function requireSeam(condition, reason) {
  if (!condition) throw new Unsupported(reason);
}

function probe(product, part) {
  const { id, binding, tests, actions, initial } = part;
  const profile = product.profiles[id];
  const source = [
    '---- MODULE SeamGraph ----',
    ...binding.declarations,
    'SeamRaw == <<' + binding.state.join(', ') + '>>',
    'SeamInit == ' + id + '!' + profile.init + ' /\\ (' + initial + ')',
  ];
  // A bare action alias can be expanded into an inner model action.
  // Keep the conjunction even when there is no caller filter.
  for (const [action, condition] of actions)
    source.push(action + ' == ' + id + '!' + profile.next + ' /\\ (' + condition + ')');
  const labels = [...actions.keys()];
  if (labels.length > 1) source.push('SeamNext == ' + labels.join(' \\/ '));
  const next = labels.length === 1 ? labels[0] : 'SeamNext';
  // Duplicate one disjunct at a time. Reachability stays fixed and
  // Everystate generates exactly that label's outcomes a second time.
  // The total determines the last label, including a sole action.
  const repeats = labels.slice(0, -1).map((action, i) => {
    const name = 'SeamRepeat' + i;
    source.push(name + ' == ' + next + ' \\/ ' + action);
    return [action, name];
  });
  source.push(
    'SeamNone == FALSE /\\ UNCHANGED SeamRaw',
    'SeamMoving == ' + next + " /\\ SeamRaw' # SeamRaw",
    'SeamSpec == SeamInit /\\ [][' + next + ']_SeamRaw',
    // ALIAS must be state-level, even when this participant has no observations.
    'SeamObservation == [present |-> SeamRaw = SeamRaw' +
      tests.map((t, i) => ', v' + i + ' |-> (' + t + ')').join('') +
      ']',
    // Force evaluation of the same local expressions in Everystate, which
    // does not need to evaluate an ALIAS during a successful search.
    'SeamDefined == SeamObservation = SeamObservation',
  );
  const base = [...binding.bindings, 'CHECK_DEADLOCK FALSE'];
  const cfg = ['SPECIFICATION SeamSpec', ...base, 'INVARIANT SeamDefined'];
  function verify(section, name, value) {
    source.push('SeamCheck_' + name + ' == ' + value);
    cfg.push(section + ' SeamCheck_' + name);
  }
  for (const [name, section] of Object.entries(profile.sections))
    verify(section, name, id + '!' + name);
  if (profile.specification)
    verify('PROPERTY', profile.specification, id + '!' + profile.specification);
  if (binding.checkDeadlock)
    verify('INVARIANT', 'LocalEnabled', 'ENABLED ' + id + '!' + profile.next);
  const { [product.root]: unused, ...dependencies } = product.modules;
  return {
    root: 'SeamGraph',
    modules: { ...dependencies, SeamGraph: [...source, '====', ''].join('\n') },
    config: cfg.join('\n') + '\n',
    initialOnly: ['INIT SeamInit', 'NEXT SeamNone', ...base].join('\n') + '\n',
    moving: ['INIT SeamInit', 'NEXT SeamMoving', ...base].join('\n') + '\n',
    repeated: repeats.map(([action, name]) => [
      action,
      ['INIT SeamInit', 'NEXT ' + name, ...base].join('\n') + '\n',
    ]),
  };
}

// Canonicalize finite values by their contents. Ignore caches, hashes,
// iteration order and the tuple/record presentation of functions.
function encoding(value) {
  if (typeof value === 'boolean' || typeof value === 'string' || Number.isSafeInteger(value))
    return value;
  switch (value?.kind) {
    case 'ModelValue':
      return ['model', value.name];
    case 'Set':
      return ['set', ordered(value.elements.map(encoding))];
    case 'Function':
      return [
        'function',
        ordered(value.domain.map((k, i) => [encoding(k), encoding(value.range[i])])),
      ];
    default:
      throw new Unsupported('unsupported value ' + value?.kind);
  }
}
function ordered(values) {
  return values
    .map(v => [JSON.stringify(v), v])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, v]) => v);
}

function collect(part, limits) {
  const counts = new Map([...part.actions.keys()].map(action => [action, 0]));
  const nodes = [],
    starts = [],
    byFingerprint = new Map(),
    byRecord = new Set();
  let transitions = 0,
    loops = 0;
  // tla-ts may retry a failed successor. Never collect on a retry.
  let stopped;
  function guard(callback) {
    return (...args) => {
      if (stopped) throw stopped;
      try {
        callback(...args);
      } catch (error) {
        stopped = error;
        throw error;
      }
    };
  }
  function intern(s) {
    const f = s.fingerprint;
    requireSeam(typeof f === 'bigint', 'missing fingerprint');
    const known = byFingerprint.get(f);
    requireSeam(known || nodes.length < limits.states, 'participant state limit');
    const record = s.getRecord();
    requireSeam(
      Object.keys(record).length === part.binding.state.length,
      'unexpected state variables',
    );
    const signature = JSON.stringify(part.binding.state.map(v => encoding(record[v])));
    const alias = s.getAlias();
    requireSeam(alias?.present === true, 'missing observation');
    const values = part.tests.map((_, i) => {
      const value = alias['v' + i];
      if (value?.kind === 'Set') {
        requireSeam(
          value.elements.every(v => v?.kind === 'ModelValue' && !v.type),
          'unsupported set elements',
        );
        return JSON.stringify(encoding(value));
      }
      requireSeam(
        typeof value === 'boolean' || Number.isSafeInteger(value),
        'unsupported observation',
      );
      return value;
    });
    const bits = JSON.stringify(values);
    if (known) {
      requireSeam(known.signature === signature && known.bits === bits, 'fingerprint collision');
      return known;
    }
    requireSeam(!byRecord.has(signature), 'inconsistent fingerprint');
    const node = { id: nodes.length, signature, values, bits, edges: new Map() };
    byFingerprint.set(f, node);
    byRecord.add(signature);
    nodes.push(node);
    return node;
  }
  return {
    stateGraph: {
      addInitialState: guard(s => {
        requireSeam(starts.length < limits.states, 'participant state limit');
        starts.push(intern(s).id);
      }),
      addStep: guard((s, t, label) => {
        requireSeam(++transitions <= limits.transitions, 'participant transition limit');
        const action = label?.name;
        requireSeam(part.actions.has(action), 'unknown local action ' + action);
        counts.set(action, counts.get(action) + 1);
        const from = intern(s),
          to = intern(t);
        if (from === to) loops++;
        from.edges.set(action + ':' + to.id, { action, target: to.id, moved: from !== to });
      }),
    },
    finish(result) {
      if (stopped) throw stopped;
      requireSeam(
        result.status === 'success' &&
          !result.failure &&
          !result.violation &&
          !result.additionalViolation &&
          result.queuedStates === 0,
        'participant ' + part.id + ' ' + result.status,
      );
      requireSeam(
        starts.length &&
          result.distinctStates === nodes.length &&
          result.generatedStates === starts.length + transitions,
        'incomplete participant graph',
      );
      return { nodes, starts, transitions, loops, counts };
    },
  };
}
function classify(keys) {
  const ids = new Map();
  return keys.map(key => {
    if (!ids.has(key)) ids.set(key, ids.size);
    return ids.get(key);
  });
}

// Refine only distinguishable blocks. Multiplicity of identical outcomes
// does not matter, but stutters and moves to the same block are different.
function minimize({ nodes, starts }) {
  let block = classify(nodes.map(n => n.bits));
  const initial = new Set(block).size;
  const key = e => [e.action, +e.moved, block[e.target]].join(':');
  for (;;) {
    const next = classify(
      nodes.map(n =>
        JSON.stringify([block[n.id], [...new Set([...n.edges.values()].map(key))].sort()]),
      ),
    );
    if (next.every((b, i) => b === block[i])) break;
    block = next;
  }
  const classes = [];
  for (const n of nodes) {
    const id = block[n.id];
    if (classes[id]) continue;
    const actions = new Map();
    for (const e of new Map([...n.edges.values()].map(e => [key(e), e])).values()) {
      if (!actions.has(e.action)) actions.set(e.action, []);
      actions.get(e.action).push({ target: block[e.target], moved: e.moved });
    }
    classes[id] = { id, values: n.values, actions };
  }
  return {
    classes,
    starts: [...new Set(starts.map(i => block[i]))],
    counts: { states: nodes.length, initial, classes: classes.length },
  };
}

// tla-ts has process-local checker state. Queue just the typed checks so
// concurrent callers can safely interleave separate product searches.
let idle = Promise.resolve();
function serialCheck(input) {
  const result = idle.then(() => typedCheck(input));
  idle = result.then(
    () => {},
    () => {},
  );
  return result;
}

const defaults = { states: 5000, transitions: 50000 };
export async function extract(
  product,
  part,
  execute,
  { limits = defaults, run = serialCheck } = {},
) {
  const { moving, initialOnly, repeated, ...input } = probe(product, part);
  const graph = collect(part, limits);
  try {
    const alias = input.config + 'ALIAS SeamObservation\n';
    const validation = [];
    const result = await run({
      source: input.modules.SeamGraph,
      config: alias,
      loadModule: name => input.modules[name],
      stateGraph: graph.stateGraph,
    });
    const data = graph.finish(result);
    // Removing only explicit self loops leaves reachability unchanged.
    // Count generated outcomes before deduplication, including repeated edges.
    for (const [config, distinct, steps] of [
      [initialOnly, new Set(data.starts).size, 0],
      [input.config, data.nodes.length, data.transitions],
      [moving, data.nodes.length, data.transitions - data.loops],
      ...repeated.map(([action, config]) => [
        config,
        data.nodes.length,
        data.transitions + data.counts.get(action),
      ]),
    ]) {
      const check = { ...input, config };
      const { result: reference } = execute(check);
      validation.push(identity(check));
      requireSeam(
        complete(reference) &&
          !reference.trace &&
          reference.distinct === distinct &&
          reference.generated === data.starts.length + steps,
        'participant ' + part.id + ' oracle mismatch',
      );
    }
    const reduced = minimize(data);
    return {
      ...reduced,
      evidence: { graph: identity({ ...input, config: alias }), validation },
      counts: {
        ...reduced.counts,
        starts: data.starts.length,
        transitions: data.transitions,
        loops: data.loops,
      },
    };
  } catch (error) {
    if (error instanceof Unsupported) throw error;
    throw new Unsupported('participant checker error ' + error.message);
  }
}
