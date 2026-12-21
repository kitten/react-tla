export const refAlphabet = ['mount', 'update', 'unmount', 'handle'];
export const refWordBound = 4;
export const refRegistrationBound = 3;

export function refWordCase(word) {
  const mountKind = word.includes('handle') ? 'imperative' : 'object';
  let kind = null;
  let handle = 'h1';
  let registered = 0;
  const steps = [];
  for (const symbol of word) {
    switch (symbol) {
      case 'mount':
        if (kind !== null) return { status: 'invalid' };
        kind = mountKind;
        handle = 'h1';
        if (kind === 'imperative') registered += 1;
        steps.push({ op: 'mount', kind });
        break;
      case 'update':
        if (kind === null) return { status: 'invalid' };
        kind = 'callback';
        registered += 1;
        steps.push({ op: 'retarget', kind });
        break;
      case 'unmount':
        kind = null;
        steps.push({ op: 'unmount' });
        break;
      case 'handle':
        if (kind === null) return { status: 'invalid' };
        if (kind === 'imperative' && handle !== 'h2') registered += 1;
        handle = 'h2';
        steps.push({ op: 'replaceHandle', handle });
        break;
      default:
        throw new Error(`Unknown refs word symbol: ${symbol}`);
    }
  }
  if (registered > refRegistrationBound) return { status: 'outside', fixture: { steps } };
  return { status: 'runnable', fixture: { steps } };
}

export function refObservations(steps, trace) {
  const commits = trace.filter(({ event }) => event === 'host:ref-commit');
  if (commits.length !== steps.length) throw new Error('The ref trace length differs from the input');
  const fields = ['attached', 'kind', 'held', 'cleanup', 'registered', 'ran'];
  return commits.map((commit, index) => {
    const step = steps[index];
    for (const name of fields) {
      if (step[name] !== undefined && step[name] !== commit[name]) {
        throw new Error(`Ref observation differs at step ${index + 1} (${name})`);
      }
    }
    const { attached, kind, held, cleanup, registered, ran } = commit;
    return { op: step.op, handle: step.handle ?? 'h1', attached, kind, held, cleanup, registered, ran };
  });
}

export function observesFourthRegistration(model) {
  return model.length === 4 && model.every((step, index) =>
    step.registered === index + 1 && step.ran === index &&
    step.attached === true && step.cleanup === true &&
    step.kind === (index < 2 ? 'imperative' : 'callback') &&
    step.held === ['h1', 'h2', 'instance', 'instance'][index]);
}
