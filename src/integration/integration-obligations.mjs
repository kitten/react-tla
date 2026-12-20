import { check } from 'everystate';
import { complete, evidence, violation } from './integration-evidence.mjs';

export const tuple = names => '<<' + names.join(', ') + '>>';
export const conjunction = terms => terms.join('\n  /\\ ');
export function expression(value) {
  if (typeof value !== 'string' || !value.trim()) throw Error('Expected a TLA+ expression');
  return '(' + value + ')';
}
export function entries(record = {}) {
  if (!record || Object.getPrototypeOf(record) !== Object.prototype)
    throw Error('Expected a named record');
  for (const key of Object.keys(record)) {
    if (key.startsWith('Joint') || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(key))
      throw Error('Invalid integration identifier ' + key);
  }
  return Object.entries(record);
}
export function fields(object, allowed) {
  for (const key of Object.keys(object))
    if (!allowed.includes(key)) throw Error('Unknown integration field ' + key);
}

// Independent configurations let a budget boundary and a blocked response
// remain visible even when another check stops at a shorter prefix.
export function obligations(request, base, lines, covers) {
  const runs = [];
  function add(kind, id, formula, section = 'INVARIANT') {
    const name = kind + '_' + id;
    lines.push(name + ' == ' + formula);
    const config = [...base, 'CHECK_DEADLOCK FALSE', section + ' ' + name].join('\n') + '\n';
    runs.push({ kind, id, name, formula, section, config });
  }
  for (const [id, h] of entries(request.handoffs)) {
    fields(h, ['pending', 'response', 'terminal', 'service', 'progress']);
    if (h.progress !== undefined && typeof h.progress !== 'boolean')
      throw Error('Expected boolean progress');
    const settled = [h.response, ...(h.terminal === undefined ? [] : [h.terminal])]
      .map(expression)
      .join(' \\/ ');
    const active = expression(h.pending) + ' /\\ ~(' + settled + ')';
    covers.push(['Pending_' + id, active]);
    if (h.service !== undefined) {
      if (!Array.isArray(h.service) || !h.service.length)
        throw Error('Expected named service steps');
      const service = Array.from(h.service, label => {
        if (typeof label !== 'string' || !Object.hasOwn(request.steps, label))
          throw Error('Unknown service step ' + label);
        return 'Moving_' + label;
      });
      add('Blocked', id, '(' + active + ') => ENABLED (' + service.join(' \\/ ') + ')');
    }
    if (h.progress !== false)
      add('Response', id, '(' + active + ') ~> (' + settled + ')', 'PROPERTY');
    else if (!h.service) throw Error('A handoff needs service or progress');
  }
  for (const [id, predicate] of entries(request.budgetStops))
    add('Budget', id, '~' + expression(predicate));
  return runs;
}

function checkObligations({ root, modules, runs }, reached, execute) {
  return runs.map(run => {
    const { result, model } = execute({ root, modules, config: run.config });
    const status = violation(result, run.name, run.section)
      ? { Blocked: 'blocked', Response: 'non-completion', Budget: 'budget-stop' }[run.kind]
      : !complete(result)
        ? 'inconclusive'
        : run.kind !== 'Budget' && !reached.has('cover:Pending_' + run.id)
          ? 'unwitnessed'
          : 'satisfied';
    return { ...run, status, result, variables: model.vars.map(v => v.name) };
  });
}

export function recorder(request, steps, covers, lines, checks) {
  const labels = steps.map(([name]) => 'step:' + name);
  labels.push(...covers.map(([key]) => 'cover:' + key));
  for (const [key, value] of covers) lines.push('Cover_' + key + ' == ' + expression(value));
  const branches = [],
    bindings = [];
  for (const [name, step] of steps) {
    for (const [key, value] of entries(step.branches)) {
      const label = 'branch:' + name + ':' + key;
      branches.push({ name, label, filter: expression(value) });
      labels.push(label);
    }
    for (const [key, value] of entries(step.bindings)) {
      bindings.push({ name, assertion: expression(value) });
      const index = 1 + covers.length + bindings.length;
      checks.push(['INVARIANT', 'Binding_' + name + '_' + key, 'JointMarks[' + index + '] = ""']);
    }
  }
  const histories = entries(request.sameHistory);
  const length = 1 + covers.length + bindings.length + branches.length;
  if (histories.length) {
    const progress = histories.map(([name, items], i) => {
      if (
        !Array.isArray(items) ||
        !items.length ||
        Array.from(items).some(x => !labels.includes(x))
      )
        throw Error('Expected an ordered list of known witness labels for ' + name);
      const slot = 'prior[' + (length + i + 1) + ']';
      const arms = items.map((item, j) => {
        const before = j === 0 ? '""' : '"history:' + name + ':' + j + '"';
        const after = '"history:' + name + (j + 1 === items.length ? '' : ':' + (j + 1)) + '"';
        return slot + ' = ' + before + ' /\\ "' + item + '" \\in hits -> ' + after;
      });
      return 'CASE ' + arms.join(' [] ') + ' [] OTHER -> ' + slot;
    });
    lines.push(
      'JointRecord(prior, marks) == LET hits == {marks[i] : i \\in DOMAIN marks} IN marks \\o ' +
        tuple(progress),
    );
  }
  function marks(name, moved) {
    const values = tuple([
      name ? 'IF ' + moved + ' THEN "step:' + name + '" ELSE ""' : '""',
      ...covers.map(
        ([key]) => 'IF Cover_' + key + (name ? "'" : '') + ' THEN "cover:' + key + '" ELSE ""',
      ),
      ...bindings.map(b =>
        name === b.name ? 'IF ' + b.assertion + ' THEN "" ELSE "failed"' : '""',
      ),
      ...branches.map(b =>
        name === b.name
          ? 'IF ' + moved + ' /\\ ' + b.filter + ' THEN "' + b.label + '" ELSE ""'
          : '""',
      ),
    ]);
    if (!histories.length) return values;
    const prior = name ? 'JointMarks' : tuple(Array(length + histories.length).fill('""'));
    return 'JointRecord(' + prior + ', ' + values + ')';
  }
  return { marks, required: [...labels, ...histories.map(([name]) => 'history:' + name)] };
}

export function witnesses(required, graph) {
  const observed = new Set([...(graph?.initial ?? []), ...(graph?.edges.map(e => e.to) ?? [])]);
  const reached = required.filter(label => observed.has(JSON.stringify(label)));
  const missing = required.filter(label => !observed.has(JSON.stringify(label)));
  return { reached, missing };
}

export function checkProduct(input, execute = check) {
  const { root, modules, config } = input;
  const main = execute({ root, modules, config, graph: 'JointMarks' });
  const labels = witnesses(input.required, main.graph);
  const runs = checkObligations(input, new Set(labels.reached), execute);
  return report(input, main, labels, runs, input.evidence);
}

function report(input, { result, model }, { reached, missing }, runs, evidence) {
  const { profiles, bridges, pairs, required, premises, claims } = input;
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

// LLP 0482. Only fold checks over the same specification and constants.
// Keep the global deadlock check in the combined configuration.
export function combinedInput({ root, modules, config, runs, evidence: { request } }) {
  if (/Joint\w*|(?:Step|Moving|Cover|Binding|Enabled)_/.test(JSON.stringify(request))) return null;
  const effects = /\b(?:TLCGet|TLCSet|Random\w*|PrintT?|JavaTime|Trace|TLCExt|IOUtils|GetEnv)\b/;
  if (Object.values(modules).some(source => effects.test(source))) return null;

  const [base, checks, ...rest] = config.split('CHECK_DEADLOCK TRUE\n');
  if (
    rest.length ||
    checks === undefined ||
    !/^SPECIFICATION JointSpec\n(?:CONSTANT \w+ = .+\n)*$/.test(base) ||
    !/^(?:(?:INVARIANT|PROPERTY) \w+\n)*$/.test(checks)
  )
    return null;
  const names = new Set();
  let combined = config;
  for (const { name, kind, section, config: single } of runs) {
    const line = section + ' ' + name + '\n';
    if (
      !['Blocked', 'Response', 'Budget'].includes(kind) ||
      section !== (kind === 'Response' ? 'PROPERTY' : 'INVARIANT') ||
      !/^\w+$/.test(name) ||
      names.has(name) ||
      checks.includes(line) ||
      single !== base + 'CHECK_DEADLOCK FALSE\n' + line
    )
      return null;
    names.add(name);
    combined += line;
  }
  return { root, modules, config: combined, graph: 'JointMarks' };
}

export function checkCombined(input, execute = check) {
  const direct = () => checkProduct(input, execute);
  if (!input.runs.length) return direct();
  const combined = combinedInput(input);
  if (!combined) return direct();

  let main;
  try {
    main = execute(combined);
  } catch {
    // Never suppress an exception from the independent checks.
    return direct();
  }
  if (
    !main?.result ||
    !complete(main.result) ||
    main.result.trace ||
    !Array.isArray(main.graph?.initial) ||
    !Array.isArray(main.graph?.edges) ||
    !Array.isArray(main.model?.vars)
  )
    return direct();
  const labels = witnesses(input.required, main.graph);
  if (labels.missing.length) return direct();

  return sharedReport(input, combined, main, labels);
}

export function sharedReport(input, combined, main, labels, seam) {
  const variables = main.model.vars.map(v => v.name);
  const runs = input.runs.map(run => ({
    ...run,
    config: combined.config,
    status: 'satisfied',
    result: main.result,
    variables,
  }));
  const { request, probes } = input.evidence;
  const actual = evidence(
    { ...combined, profiles: input.profiles },
    request,
    probes,
    runs,
    seam ? 'seam' : 'combined',
    seam,
  );
  return report(input, main, labels, runs, actual);
}
