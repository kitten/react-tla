import { parseModule } from 'tla-ts';

// Use the engine's own INSTANCE resolution. In the probe copy only, name
// anonymous assumptions so callers can check them through qualified paths.
function expose(module, source) {
  const lines = source.split('\n');
  const names = module.assumptions.map(({ name, location }, index) => {
    if (name) return name;
    const label = 'JointBound_' + module.name + '_' + index;
    const row = location.line - 1;
    const column = location.column - 1;
    const head = lines[row].slice(0, column);
    const tail = lines[row].slice(column);
    const keyword = tail.match(/^(?:ASSUME|ASSUMPTION)\b/)?.[0];
    if (!keyword || source.includes(label))
      throw Error('Cannot expose assumption in ' + module.name);
    // Retain the original column of a bulleted conjunction.
    lines[row] =
      head +
      'ASSUME ' +
      label +
      ' ==\n' +
      ' '.repeat(column + keyword.length) +
      tail.slice(keyword.length);
    return label;
  });
  return { names, text: lines.join('\n') };
}

function hasLocalInstance(node) {
  if (!node || typeof node !== 'object') return false;
  return (
    (node.kind === 'Let' && node.instances?.length > 0) ||
    Object.values(node).some(hasLocalInstance)
  );
}

const standard = new Set(['Naturals', 'Integers', 'Sequences', 'FiniteSets', 'TLC']);

export function assumptionChecks({ name, cfg, variables }, sources) {
  const modules = Object.create(null);
  const cache = new Map();
  const visiting = new Set();
  let inherited = false;
  function visit(key, nested) {
    if (standard.has(key) && !sources.has(key)) return [];
    if (!sources.has(key)) throw Error('Missing assumption source for ' + key);
    if (visiting.has(key)) throw Error('Cyclic dependence on ' + key);
    visiting.add(key);
    const source = sources.get(key);
    if (!cache.has(key)) {
      const parsed = parseModule(source);
      if (parsed.name !== key || parsed.modules.length || hasLocalInstance(parsed.units))
        throw Error('Unsupported assumption scope in ' + key);
      if (parsed.assumptions.some(a => a.isAxiom)) throw Error('Unsupported AXIOM in ' + key);
      cache.set(key, parsed);
    }
    const unit = cache.get(key);
    modules[key] ??= source;
    const checks = [];
    if (unit.assumptions.length) {
      if (nested) {
        const { names, text } = expose(unit, source);
        modules[key] = text;
        checks.push(...names);
      } else inherited = true;
    }
    for (const parent of unit.extends) checks.push(...visit(parent, nested));
    for (const instance of unit.instances) {
      const children = visit(instance.module, true);
      if (children.length && (!instance.name || instance.params.length || instance.isLocal))
        throw Error('Unsupported assumption binding for ' + instance.module + ' in ' + key);
      for (const child of children) checks.push(instance.name + '!' + child);
    }
    visiting.delete(key);
    return checks;
  }
  const checks = visit(name, false);
  if (!inherited && !checks.length) return [];
  const root = 'IntegrationBounds';
  if (Object.hasOwn(modules, root)) throw Error('Conflicting assumption probe module ' + root);
  modules[root] = [
    '---- MODULE ' + root + ' ----',
    'EXTENDS ' + name,
    ...checks.map(path => 'ASSUME ' + path),
    'BoundsInit == ' + variables.map(v => v + ' = 0').join(' /\\ '),
    'BoundsStep == UNCHANGED <<' + variables.join(', ') + '>>',
    '====',
  ].join('\n');
  const config = [
    'INIT BoundsInit',
    'NEXT BoundsStep',
    ...cfg.rawConstants.map(c => 'CONSTANT ' + c),
  ].join('\n');
  return [{ root, modules, config }];
}
