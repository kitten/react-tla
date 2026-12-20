import { check } from 'everystate';
import { TlaError } from 'tla-ts';
import { checkDefault } from '../../public/integration-obligations.mjs';
import { decision } from './reduction.mjs';
import { extract, requireSeam, Unsupported } from './seam-graph.mjs';
import { bool, compileSeam } from './seam-formulas.mjs';

// An equality is tested when its second endpoint joins. Each index is
// local to a step, endpoint and departure class. Keep every matching edge.
function index(step) {
  const prior = new Set();
  return step.active.map(part => {
    const keys = [];
    for (const [a, b] of step.joins) {
      if (a.part === part && prior.has(b.part)) keys.push([a, b]);
      if (b.part === part && prior.has(a.part)) keys.push([b, a]);
    }
    prior.add(part);
    const cache = new Map();
    return {
      part,
      choices(state, after) {
        const from = state.at[part.index];
        const edges = from.actions.get(step.action) ?? [];
        if (!keys.length) return edges;
        if (!cache.has(from)) {
          const table = new Map();
          for (const edge of edges) {
            const values = part.classes[edge.target].values;
            const k = JSON.stringify(keys.map(([local]) => values[local.slot]));
            if (!table.has(k)) table.set(k, []);
            table.get(k).push(edge);
          }
          cache.set(from, table);
        }
        return (
          cache
            .get(from)
            .get(
              JSON.stringify(keys.map(([, peer]) => after[peer.part.index].values[peer.slot])),
            ) ?? []
        );
      },
    };
  });
}

function explore(c, required) {
  const seen = new Set(),
    queue = [],
    hit = new Set();
  let transitions = 0;
  const steps = c.steps.map(s => ({ ...s, receivers: index(s) }));
  const fair = steps.filter(s => s.fair).map(s => s.name);
  for (const h of c.handoffs) {
    h.candidates = new Set(fair);
    h.settled = s => bool(h.response(s)) || bool(h.release(s));
    h.active = s => bool(h.pending(s)) && !h.settled(s);
  }
  function arrive(s, history, marks) {
    for (const [name, test] of c.covers) if (bool(test(s))) marks.add('cover:' + name);
    for (const step of steps)
      if (step.enabled && bool(step.enabled(s))) marks.add('cover:Enabled_' + step.name);
    for (const h of c.handoffs) if (h.active(s)) marks.add('cover:Pending_' + h.id);
    for (const label of marks) hit.add(label);
    s.history = c.histories.map(([name, items], i) => {
      const old = history[i] ?? 0;
      const count = old + Number(marks.has(items[old]));
      if (count === items.length) hit.add('history:' + name);
      return count;
    });
    const key = JSON.stringify([s.at.map(v => v.id), s.vars, s.history]);
    if (!seen.has(key)) {
      requireSeam(seen.size < 100000, 'joint state limit');
      seen.add(key);
      queue.push(s);
    }
  }
  function initial(at) {
    const p = c.parts[at.length];
    if (p) {
      for (const i of p.starts) initial([...at, p.classes[i]]);
    } else {
      const s = { at, vars: c.state };
      if (bool(c.initial(s))) arrive(s, [], new Set());
    }
  }
  initial([]);
  requireSeam(queue.length, 'empty initial set');
  for (const s of queue) {
    for (const [name, test] of c.invariants) requireSeam(bool(test(s)), 'invariant ' + name);
    for (const [name, test] of c.budgets) requireSeam(!bool(test(s)), 'budget ' + name);
    const available = new Set(),
      active = c.handoffs.filter(h => h.active(s));
    let enabled = bool(c.terminal(s));
    for (const step of steps) {
      if (!bool(step.when(s))) continue;
      const after = s.at.slice();
      function advance(i, moved) {
        const receiver = step.receivers[i];
        if (receiver) {
          const { part } = receiver;
          for (const edge of receiver.choices(s, after)) {
            after[part.index] = part.classes[edge.target];
            advance(i + 1, moved && edge.moved);
          }
          return;
        }
        const t = { at: after.slice(), vars: { ...s.vars } };
        for (const [name, assign] of step.set) t.vars[name] = assign(s);
        if (!i) moved = step.set.some(([name]) => s.vars[name] !== t.vars[name]);
        enabled = true;
        requireSeam(++transitions <= 1000000, 'joint edge limit');
        for (const [key, test] of step.bindings) requireSeam(bool(test(s, t)), 'binding ' + key);
        const marks = new Set();
        if (moved) {
          available.add(step.name);
          marks.add('step:' + step.name);
          for (const [key, test] of step.branches)
            if (bool(test(s, t))) marks.add('branch:' + step.name + ':' + key);
        }
        for (const h of active) {
          if (!h.progress || h.settled(t)) continue;
          requireSeam(h.active(t), 'withdrawn request');
          h.candidates.delete(step.name);
        }
        arrive(t, s.history, marks);
      }
      advance(0, true);
    }
    requireSeam(enabled, 'deadlock');
    for (const step of steps)
      if (step.enabled && bool(step.enabled(s)))
        requireSeam(available.has(step.name), 'unavailable ' + step.name);
    for (const h of active) {
      if (h.service)
        requireSeam(
          h.service.some(k => available.has(k)),
          'blocked ' + h.id,
        );
      if (!h.progress) continue;
      // One fixed fair action must stay enabled throughout every wait.
      // Every one of its outcomes must discharge the request.
      for (const name of h.candidates) if (!available.has(name)) h.candidates.delete(name);
      requireSeam(h.candidates.size, 'unproved progress ' + h.id);
    }
  }
  requireSeam(
    required.every(label => hit.has(label)),
    'missing witness',
  );
  return { locations: seen.size, transitions, reached: required.filter(label => hit.has(label)) };
}

export async function seamProduct(product, execute = check, options) {
  const participants = {};
  try {
    const c = compileSeam(product);
    for (const part of c.parts) {
      const extracted = await extract(product, part, execute, options);
      participants[part.id] = extracted.counts;
      Object.assign(part, extracted);
    }
    const { required, claims, premises, runs } = product;
    const { locations, transitions, reached } = explore(c, required);
    const coverage = { kind: 'existential', searchComplete: true, required, reached, missing: [] };
    const result = { status: 'ok', exit: 0 };
    return {
      mode: 'seam',
      participants,
      locations,
      transitions,
      decision: decision({
        pass: true,
        deadlock: 'none',
        claims,
        premises,
        coverage,
        result,
        obligations: runs.map(({ name }) => ({ name, status: 'satisfied', result })),
      }),
    };
  } catch (error) {
    if (!(error instanceof Unsupported || error instanceof TlaError)) throw error;
    return {
      mode: 'oracle',
      participants,
      reason: error.message,
      decision: decision(checkDefault(product, execute)),
    };
  }
}
