import { check } from 'everystate';
import { adjacentBridges, machine, profile } from './integration-profiles.mjs';
import { compositionRegister } from './composition-register.mjs';

export { integrationProfiles } from './integration-profiles.mjs';
export { integrationExamples } from './integration-examples.mjs';

import { assumptionChecks } from './integration-assumptions.mjs';
import { complete, evidence, identity } from './integration-evidence.mjs';
import { coupling } from './integration-premises.mjs';
import {
  checkObligations,
  conjunction,
  entries,
  expression,
  fields,
  obligations,
  recorder,
  tuple,
} from './integration-obligations.mjs';

function preflight(endpoint, sources) {
  return assumptionChecks(endpoint, sources).map(input => {
    const { result } = check(input);
    if (!complete(result) || result.distinct !== 1) {
      const line = result.message?.match(/Assumption line (\d+),.*of module IntegrationBounds/);
      const detail = line
        ? ' (' + input.modules[input.root].split('\n')[Number(line[1]) - 1] + ')'
        : '';
      throw Error((result.message ?? 'Cannot validate assumptions of ' + endpoint.name) + detail);
    }
    return identity(input);
  });
}

function action(name, step, instances, local, marks) {
  fields(step, ['when', 'advance', 'where', 'set', 'fair', 'enabledWhen', 'branches', 'bindings']);
  const terms = [];
  if (step.when !== undefined) terms.push(expression(step.when));
  const changed = [];
  const active = new Set();
  for (const [id, filter] of entries(step.advance)) {
    const instance = instances.get(id);
    if (!instance) throw Error(name + ': unknown model ' + id);
    active.add(id);
    instance.used = true;
    terms.push(id + '!' + instance.next);
    if (filter !== true) terms.push(expression(filter));
    changed.push('(' + tuple(instance.state) + "' # " + tuple(instance.state) + ')');
  }
  if (!active.size) {
    if (!step.set || !Object.keys(step.set).length) throw Error(name + ': no participants');
    changed.push("(JointState' # JointState)");
  }
  const frozen = [...instances].flatMap(([id, m]) => (active.has(id) ? [] : m.state));
  for (const [key, value] of entries(step.set)) {
    if (!local.includes(key)) throw Error(name + ': unknown caller variable ' + key);
    terms.push(key + "' = " + expression(value));
  }
  frozen.push(...local.filter(k => !Object.hasOwn(step.set ?? {}, k)));
  if (frozen.length) terms.push('UNCHANGED ' + tuple(frozen));
  if (step.where !== undefined) terms.push(expression(step.where));
  const moved = changed.join(' /\\ ');
  terms.push("JointMarks' = " + marks(name, moved));
  return { source: 'Step_' + name + ' ==\n  /\\ ' + conjunction(terms), moved };
}

// See LLP 0482. The only generators of endpoint states are the original
// configurations' initial and next predicates. Caller relations filter them.
export function buildIntegration(request) {
  fields(request, [
    'models',
    'initial',
    'state',
    'steps',
    'terminal',
    'invariants',
    'properties',
    'covers',
    'handoffs',
    'budgetStops',
    'sameHistory',
  ]);
  const sources = new Map();
  const parsed = new Map();
  const lines = ['---- MODULE Integration ----', 'EXTENDS Integers, Sequences, FiniteSets, TLC'];
  const config = ['SPECIFICATION JointSpec'];
  const probes = {};
  const loaded = new Map();
  const variables = [];
  const instances = new Map();
  const initial = [];
  const checks = [];
  const profiles = {};
  for (const [id, key] of entries(request.models)) {
    const asset = profile(key);
    let endpoint;
    try {
      if (!loaded.has(asset.path)) {
        const model = machine(asset, sources, parsed);
        probes[asset.path] = preflight(model, sources);
        loaded.set(asset.path, model);
      }
      endpoint = loaded.get(asset.path);
    } catch (error) {
      throw Error(asset.path + ': ' + error.message, { cause: error });
    }
    const { name, variables: local, constants, cfg, init, next } = endpoint;
    const prefix = x => id + '_' + x;
    const state = local.map(prefix);
    instances.set(id, { state, next, used: false });
    variables.push(...state);
    if (constants.length) lines.push('CONSTANTS ' + constants.map(prefix).join(', '));
    for (const value of cfg.rawConstants) config.push('CONSTANT ' + prefix(value));
    lines.push(
      'VARIABLES ' + state.join(', '),
      id +
        ' == INSTANCE ' +
        name +
        ' WITH ' +
        [...constants, ...local].map(x => x + ' <- ' + prefix(x)).join(', '),
    );
    initial.push(id + '!' + init);
    for (const prop of cfg.invariants) checks.push(['INVARIANT', prefix(prop), id + '!' + prop]);
    for (const prop of cfg.properties) checks.push(['PROPERTY', prefix(prop), id + '!' + prop]);
    if (cfg.checkDeadlock)
      checks.push(['INVARIANT', prefix('LocalEnabled'), 'ENABLED ' + id + '!' + next]);
    if (cfg.specification)
      checks.push(['PROPERTY', prefix(cfg.specification), id + '!' + cfg.specification]);
    profiles[id] = {
      profile: asset.path,
      module: asset.module,
      dependencies: asset.dependencies,
      configuration: endpoint.configuration,
      bounds: endpoint.bounds,
      properties: endpoint.properties,
      sections: endpoint.sections,
      init,
      next,
      specification: cfg.specification,
    };
  }
  if (instances.size < 2) throw Error('Select at least two model instances');
  const state = entries(request.state);
  const local = state.map(([key]) => key);
  variables.push(...local);
  lines.push(
    'VARIABLES ' + ['JointMarks', ...local].join(', '),
    'JointState == ' + tuple(variables),
    'JointVars == <<JointState, JointMarks>>',
  );
  for (const [key, value] of state) initial.push(key + ' = ' + expression(value));
  if (request.initial !== undefined) initial.push(expression(request.initial));

  const steps = entries(request.steps);
  const covers = entries(request.covers);
  const availability = steps.filter(([, s]) => s.enabledWhen !== undefined);
  for (const [name, step] of availability) covers.push(['Enabled_' + name, step.enabledWhen]);
  const extra = [];
  const runs = obligations(request, config, extra, covers);
  const { marks, required } = recorder(request, steps, covers, lines, checks);
  initial.push('JointMarks = ' + marks());
  lines.push('JointInit ==\n  /\\ ' + conjunction(initial));
  const fairness = [];
  for (const [name, step] of steps) {
    const { source, moved } = action(name, step, instances, local, marks);
    lines.push(source, 'Moving_' + name + ' == Step_' + name + ' /\\ ' + moved);
    if (step.enabledWhen !== undefined) {
      checks.push([
        'INVARIANT',
        'Enabled_' + name,
        'Cover_Enabled_' + name + ' => ENABLED Moving_' + name,
      ]);
    }
    if (step.fair !== undefined) {
      if (!['WF', 'SF'].includes(step.fair)) throw Error(name + ': use WF or SF');
      fairness.push(step.fair + '_JointState(Step_' + name + ')');
    }
  }
  for (const [id, m] of instances) if (!m.used) throw Error('No step advances ' + id);
  const branches = steps.map(([name]) => 'Step_' + name);
  if (request.terminal !== undefined)
    branches.push('(' + expression(request.terminal) + ' /\\ UNCHANGED JointVars)');
  lines.push(
    'JointNext ==\n  \\/ ' + branches.join('\n  \\/ '),
    'JointSpec == ' + conjunction(['JointInit', '[][JointNext]_JointVars', ...fairness]),
  );
  lines.push(...extra);
  config.push('CHECK_DEADLOCK TRUE');
  const joint = [
    ...entries(request.invariants).map(([k, v]) => ['INVARIANT', k, v]),
    ...entries(request.properties).map(([k, v]) => ['PROPERTY', k, v]),
  ];
  if (!joint.length && !steps.some(([, s]) => entries(s.bindings).length) && !runs.length)
    throw Error('Supply a joint invariant or property');
  const occupied = new Set([...instances.keys(), ...local]);
  if (occupied.size !== instances.size + local.length)
    throw Error('Caller variable shadows a model alias');
  for (const [section, key, value] of [...checks, ...joint]) {
    if (occupied.has(key)) throw Error('Duplicate integration name ' + key);
    occupied.add(key);
    lines.push(key + ' == ' + expression(value));
    config.push(section + ' ' + key);
  }
  lines.push('====');
  const pairs = [...compositionRegister().values()].filter(
    p => sources.has(p.left) && sources.has(p.right),
  );
  const input = {
    root: 'Integration',
    modules: { ...Object.fromEntries(sources), Integration: lines.join('\n') + '\n' },
    config: config.join('\n') + '\n',
    profiles,
    bridges: adjacentBridges(profiles),
    pairs: structuredClone(pairs),
    required,
    runs,
    ...coupling(request, joint),
  };
  return { ...input, evidence: evidence(input, request, probes, runs) };
}

export function checkIntegration(request) {
  const input = buildIntegration(request);
  const { root, modules, config, profiles, bridges, pairs, required, premises, claims, evidence } =
    input;
  const { result, model, graph } = check({ root, modules, config, graph: 'JointMarks' });
  const observed = new Set([...(graph?.initial ?? []), ...(graph?.edges.map(e => e.to) ?? [])]);
  const reached = required.filter(label => observed.has(JSON.stringify(label)));
  const missing = required.filter(label => !observed.has(JSON.stringify(label)));
  const runs = checkObligations(input, new Set(reached));
  const finished = complete(result);
  const coverage = { kind: 'existential', searchComplete: finished, required, reached, missing };
  const deadlock = result.status === 'deadlock' ? 'deadlock' : finished ? 'none' : 'inconclusive';
  const pass =
    finished &&
    missing.length === 0 &&
    runs.every(r => r.status === 'satisfied') &&
    !claims.some(c => c.assumedBy.length);
  return {
    pass,
    profiles,
    bridges,
    pairs,
    premises,
    claims,
    evidence,
    coverage,
    deadlock,
    obligations: runs,
    required,
    missing,
    result,
    variables: model.vars.map(v => v.name),
  };
}
