import { basename, join } from 'node:path';
import { parseConfig, parseModule } from 'tla-ts';
import { model, modelCatalogue, root } from '../scripts/model/assets.mjs';
import { read } from '../scripts/specs.mjs';

// Retain bindings only for the lifetime of the exact built product.
export const instanceBindings = new WeakMap();

export function profile(key) {
  const asset = model(key);
  if (asset.path.endsWith('.cfg')) return asset;
  const primary = asset.path.replace(/\.tla$/, '.cfg');
  if (!asset.profiles.includes(primary))
    throw Error(`${key} has no primary configuration. Select a configured caller.`);
  return model(primary);
}

// Follow EXTENDS for declarations. An INSTANCE has its own substitutions.
function declarations(name, sources, parsed, seen = new Set()) {
  if (seen.has(name) || !sources.has(name)) return [];
  seen.add(name);
  if (!parsed.has(name)) parsed.set(name, parseModule(sources.get(name)));
  const unit = parsed.get(name);
  return [unit, ...unit.extends.flatMap(parent => declarations(parent, sources, parsed, seen))];
}

function behavior(config, units) {
  if (config.init && config.next && !config.specification)
    return { init: config.init, next: config.next };
  // Resolve a named safety kernel, retaining the *whole* spec as a property.
  const seen = new Set();
  let name = config.specification;
  while (name && !seen.has(name)) {
    seen.add(name);
    const body = units.flatMap(m => m.definitions).find(d => d.name === name)?.body;
    const [first, second] = body?.operands ?? [];
    if (body?.kind === 'And' && first?.kind === 'Identifier') {
      const action = second?.expression?.action;
      if (
        second?.kind === 'Always' &&
        second.expression.kind === 'BoxAction' &&
        action?.kind === 'Identifier'
      )
        return { init: first.name, next: action.name };
      name = first.name;
    } else if (body?.kind === 'Identifier') name = body.name;
    else break;
  }
  throw Error('Cannot identify named initial and next predicates');
}

export function machine(asset, sources, parsed) {
  if (!['ordinary', 'addon'].includes(asset.role) || asset.expected !== 'pass' || asset.fixture)
    throw Error(`Requires separate ${asset.role} runner (${asset.expected})`);
  const configuration = read(join(root, asset.path));
  const cfg = parseConfig(configuration);
  if (
    cfg.constraints.length ||
    cfg.actionConstraints.length ||
    cfg.substitutions.length ||
    cfg.view ||
    cfg.postconditions.length ||
    cfg.possible.length ||
    cfg.periodic ||
    cfg.rlReward ||
    cfg.constants.some(c => c.module || c.args)
  )
    throw Error('Unsupported constraints, substitutions or configuration directives');
  const properties = [...cfg.invariants, ...cfg.properties];
  if (!properties.length || new Set(properties).size !== properties.length)
    throw Error('Missing or duplicate property');
  const sections = Object.fromEntries(
    properties.map(key => [key, cfg.invariants.includes(key) ? 'INVARIANT' : 'PROPERTY']),
  );
  const bounds = [
    ...(cfg.specification
      ? ['SPECIFICATION ' + cfg.specification]
      : ['INIT ' + cfg.init, 'NEXT ' + cfg.next]),
    ...cfg.rawConstants.map(value => 'CONSTANT ' + value),
    ...(cfg.symmetry ? ['SYMMETRY ' + cfg.symmetry] : []),
    'CHECK_DEADLOCK ' + (cfg.checkDeadlock ? 'TRUE' : 'FALSE'),
  ];

  const name = basename(asset.module, '.tla');
  for (const path of [asset.module, ...asset.dependencies]) {
    const key = basename(path, '.tla');
    if (!sources.has(key)) sources.set(key, read(join(root, path)));
  }
  const units = declarations(name, sources, parsed);
  const names = field => [...new Set(units.flatMap(m => m[field].map(d => d.name)))];
  const variables = names('variables');
  const constants = names('constants');
  if (!variables.length) throw Error('No state variables');
  if (
    constants.length !== cfg.constants.length ||
    !constants.every(id => cfg.constants.some(c => c.name === id))
  )
    throw Error('Expected a value for each constant');
  return {
    name,
    variables,
    constants,
    operators: units.flatMap(m =>
      m.definitions
        .filter(d => !d.isLocal && d.kind === 'Operator')
        .map(d => [d.name, d.params.length]),
    ),
    cfg,
    configuration,
    properties,
    sections,
    bounds,
    ...behavior(cfg, units),
  };
}

export function integrationProfiles(keys = []) {
  const required = [...new Set(keys.map(key => model(key).module))];
  const sources = new Map();
  const parsed = new Map();
  return modelCatalogue()
    .filter(row => row.path.endsWith('.cfg'))
    .flatMap(row => {
      const touches = required.filter(
        path => row.module === path || row.dependencies.includes(path),
      );
      if (required.length && !touches.length) return [];
      const entry = { profile: row.path, module: row.module, touches, properties: row.properties };
      try {
        const { init, next, variables, cfg, properties } = machine(row, sources, parsed);
        return [{ ...entry, init, next, variables, properties, specification: cfg.specification }];
      } catch (error) {
        return [{ ...entry, unsupported: error.message }];
      }
    })
    .sort((a, b) => b.touches.length - a.touches.length);
}

// Look for other callers joining parts of the selected closures. A single
// shared dependency, or a slice already inside one instance, is insufficient.
export function adjacentBridges(profiles) {
  const selected = Object.values(profiles);
  const closures = selected.map(p => new Set([p.module, ...p.dependencies]));
  const union = new Set(closures.flatMap(set => [...set]));
  return modelCatalogue().flatMap(row => {
    if (!row.path.endsWith('.cfg') || selected.some(p => p.module === row.module)) return [];
    const touches = [row.module, ...row.dependencies].filter(path => union.has(path));
    if (touches.length < 2 || closures.some(set => touches.every(path => set.has(path)))) return [];
    return [{ profile: row.path, role: row.role, touches, properties: row.properties }];
  });
}
