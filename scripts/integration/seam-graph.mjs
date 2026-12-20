import { complete } from '../../public/integration-evidence.mjs';

export class Unsupported extends Error {}
export function requireSeam(condition, reason) {
  if (!condition) throw new Unsupported(reason);
}

// The point is a record so Everystate keeps its fields together. Idle
// supplies both polarities at every vertex, including terminal vertices.
function probe(product, part) {
  const { id, variables, tests, actions, initial } = part;
  const profile = product.profiles[id];
  const { modules, root, config } = product;
  const lines = modules[root].split('\n');
  const source = [
    '---- MODULE SeamGraph ----',
    lines[1],
    ...lines.filter(line =>
      ['CONSTANTS ' + id + '_', 'VARIABLES ' + id + '_', id + ' == INSTANCE '].some(prefix =>
        line.startsWith(prefix),
      ),
    ),
    'VARIABLE SeamPoint',
    'SeamRaw == <<' + variables.join(', ') + '>>',
    'SeamBits == <<' + tests.map(t => '(' + t + ')').join(', ') + '>>',
    'SeamInit == ' +
      id +
      '!' +
      profile.init +
      ' /\\ (' +
      initial +
      ') /\\ SeamPoint = [bits |-> SeamBits, flip |-> FALSE, raw |-> SeamRaw]',
    "SeamIdle == UNCHANGED SeamRaw /\\ SeamPoint' = [bits |-> SeamBits, flip |-> ~SeamPoint.flip, raw |-> SeamRaw]",
  ];
  const next = ['SeamIdle'];
  for (const [action, condition] of actions) {
    next.push(action);
    source.push(
      action +
        ' == ' +
        id +
        '!' +
        profile.next +
        ' /\\ (' +
        condition +
        ") /\\ SeamPoint' = [bits |-> SeamBits', flip |-> ~SeamPoint.flip, raw |-> SeamRaw']",
    );
  }
  source.push(
    'SeamNext == ' + next.join(' \\/ '),
    'SeamSpec == SeamInit /\\ [][SeamNext]_<<SeamRaw,SeamPoint>>',
  );
  const cfg = [
    'SPECIFICATION SeamSpec',
    ...config.split('\n').filter(line => line.startsWith('CONSTANT ' + id + '_')),
    'CHECK_DEADLOCK FALSE',
  ];
  function verify(section, name, value) {
    source.push('SeamCheck_' + name + ' == ' + value);
    cfg.push(section + ' SeamCheck_' + name);
  }
  for (const [name, section] of Object.entries(profile.sections))
    verify(section, name, id + '!' + name);
  if (profile.specification)
    verify('PROPERTY', profile.specification, id + '!' + profile.specification);
  if (profile.bounds.includes('CHECK_DEADLOCK TRUE'))
    verify('INVARIANT', 'LocalEnabled', 'ENABLED ' + id + '!' + profile.next);
  const { [root]: unused, ...dependencies } = modules;
  return {
    root: 'SeamGraph',
    modules: { ...dependencies, SeamGraph: [...source, '====', ''].join('\n') },
    config: cfg.join('\n') + '\n',
    graph: 'SeamPoint',
  };
}

function scalar(s) {
  if (/^\{\s*(?:[a-zA-Z]\w*(?:,\s*[a-zA-Z]\w*)*)?\s*\}$/.test(s))
    return JSON.stringify((s.match(/\w+/g) ?? []).sort());
  if (s === 'TRUE' || s === 'FALSE') return s === 'TRUE';
  requireSeam(/^-?\d+$/.test(s) && Number.isSafeInteger(Number(s)), 'non-scalar observation');
  return Number(s);
}

function decode({ result, graph }, part) {
  requireSeam(
    result &&
      complete(result) &&
      !result.trace &&
      graph?.variable === 'SeamPoint' &&
      Array.isArray(graph.initial) &&
      Array.isArray(graph.edges),
    'participant ' + part.id + ' ' + (result?.name ?? result?.status),
  );
  const points = new Map(),
    twins = new Map(),
    nodes = [];
  function intern(text) {
    if (points.has(text)) return points.get(text);
    const match = /^\[\s*bits \|->\s*<<([\w{},\s-]*)>>,\s*flip \|-> (TRUE|FALSE),\s*raw \|->/.exec(
      text,
    );
    requireSeam(match, 'unreadable observation');
    const [, bits, flip] = match;
    const values = bits
      ? bits
          .trim()
          .split(/,\s*(?![^{}]*\})/)
          .map(scalar)
      : [];
    requireSeam(values.length === part.tests.length, 'observation arity');
    const point = { flip, values, bits: JSON.stringify(values) };
    points.set(text, point);
    return point;
  }
  // Pretty printing can wrap raw values differently for TRUE and FALSE.
  // Use the reversible idle transition to identify both copies instead.
  for (const text of graph.initial) intern(text);
  for (const { from, to, actions } of graph.edges) {
    const a = intern(from),
      b = intern(to);
    requireSeam(
      a.flip !== b.flip && Array.isArray(actions) && actions.length,
      'incomplete transition',
    );
    if (actions.includes('SeamIdle')) {
      requireSeam(!twins.has(a) && a.bits === b.bits, 'invalid idle edge');
      twins.set(a, b);
    }
  }
  requireSeam(
    graph.initial.length && points.size === result.distinct && twins.size === points.size,
    'lossy state projection',
  );
  for (const [a, b] of twins) {
    requireSeam(twins.get(b) === a, 'idle edge is not reversible');
    if (a.node) continue;
    a.node = b.node = { id: nodes.length, bits: a.bits, values: a.values, edges: new Map() };
    nodes.push(a.node);
  }
  const starts = graph.initial.map(text => points.get(text).node.id);
  for (const { from, to, actions } of graph.edges) {
    const a = points.get(from),
      b = points.get(to);
    for (const action of actions) {
      if (action === 'SeamIdle') continue;
      requireSeam(part.actions.has(action), 'unknown local action');
      const target = b.node.id;
      const key = action + ':' + target;
      const edge = a.node.edges.get(key) ?? { action, target, moved: a.node !== b.node, mask: 0 };
      edge.mask |= a.flip === 'TRUE' ? 1 : 2;
      a.node.edges.set(key, edge);
    }
  }
  for (const node of nodes)
    for (const edge of node.edges.values()) requireSeam(edge.mask === 3, 'missing edge polarity');
  return { nodes, starts };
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

export function extract(product, part, execute) {
  const input = probe(product, part);
  let checked;
  try {
    checked = execute(input);
  } catch {
    throw new Unsupported('participant checker error');
  }
  return minimize(decode(checked ?? {}, part));
}
