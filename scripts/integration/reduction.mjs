import { check, TlaError } from 'everystate';
import { complete, identity } from '../../public/integration-evidence.mjs';
import { checkProduct, witnesses } from '../../public/integration-obligations.mjs';

// See LLP 0482. Only consume a fresh buildIntegration result. The assumption
// probes, premise checks and original configuration all precede this step.
function candidate(product, project) {
  const {
    modules,
    root,
    config,
    runs,
    evidence: { request },
  } = product;
  const source = modules[root];
  if (
    /Joint\w*|(?:Step|Moving)_|CompactProduct/.test(JSON.stringify(request)) ||
    Object.values(modules).some(text =>
      /\b(?:TLCGet|TLCSet|RandomElement|RandomSubset|CompactProduct)\b/.test(text),
    )
  )
    return null;
  const base = config.split('CHECK_DEADLOCK TRUE\n');
  if (base.length !== 2 || !source.endsWith('====\n')) return null;
  const extra = runs.map(r => r.section + ' ' + r.name + '\n');
  if (runs.some((run, i) => run.config !== base[0] + 'CHECK_DEADLOCK FALSE\n' + extra[i]))
    return null;
  const combined = { root, modules, config: config + extra.join(''), graph: 'JointMarks' };
  if (!project) return combined;

  // Tail includes covers, binding failures, named branches and history
  // positions. Keep exact targets of fair actions, including partial moves.
  const fair = Object.keys(request.steps).filter(name => request.steps[name].fair);
  const slots = ['JointState', 'Tail(JointMarks)'];
  if (fair.length) {
    const targets = ['', ...fair.map(name => 'step:' + name)].map(x => JSON.stringify(x));
    slots.push(
      'IF JointMarks[1] \\in {' + targets.join(', ') + '} THEN JointMarks[1] ELSE "other"',
    );
  }
  const view = 'CompactProduct == <<' + slots.join(', ') + '>>\n====\n';
  return {
    ...combined,
    modules: { ...modules, [root]: source.slice(0, -5) + view },
    config: combined.config + 'VIEW CompactProduct\n',
  };
}

function diagnostic(result, variables) {
  const { status, exit, name, trace, loopTo, loopAction } = result;
  return { status, exit, name, trace, loopTo, loopAction, ...(trace && { variables }) };
}

// Compare all verdicts and direct trace evidence, independently of how
// many searches ran or how many states they stored.
export function decision(report) {
  const { pass, deadlock, coverage, claims, premises, obligations, result } = report;
  return {
    pass,
    deadlock,
    coverage,
    claims,
    premises,
    result: diagnostic(result, report.variables),
    obligations: obligations.map(({ name, status, result, variables }) => ({
      name,
      status,
      result: diagnostic(result, variables),
    })),
  };
}

export function reducedProduct(product, execute = check, project = true) {
  const direct = reason => ({
    mode: 'direct',
    reason,
    decision: decision(checkProduct(product, execute)),
  });
  const input = candidate(product, project);
  if (!input) return direct('unsupported');
  let run;
  try {
    run = execute(input);
  } catch (error) {
    if (!(error instanceof TlaError)) throw error;
    return direct('unsupported checker input');
  }
  const { result, graph } = run;
  if (!complete(result)) {
    const { status, name, exit } = result;
    return { ...direct(status === 'ok' ? 'incomplete' : status), attempt: { status, name, exit } };
  }
  const { required, claims, premises, runs } = product;
  const { reached, missing } = witnesses(required, graph);
  // VIEW may keep a different incoming step at the same state. Never
  // infer absence from a lost step label or assemble a path from edges.
  if (missing.length) return direct('missing witness');
  return {
    mode: project ? 'view' : 'batch',
    inputs: identity(input),
    decision: {
      pass: !claims.some(c => c.assumedBy.length),
      deadlock: 'none',
      coverage: { kind: 'existential', searchComplete: true, required, reached, missing },
      claims,
      premises,
      result: diagnostic(result),
      obligations: runs.map(({ name }) => ({
        name,
        status: 'satisfied',
        result: diagnostic(result),
      })),
    },
  };
}
