function observation(event) {
  return {
    op: event.op,
    root: event.root,
    pending: event.pending === 1,
    log: typeof event.log === 'string' ? event.log.split('|').filter(Boolean) : [],
    ...(typeof event.task1 === 'boolean' ? { task1: event.task1, task2: event.task2 } : {}),
    ...(event.walks ? { walks: event.walks } : {}),
    ...(Number.isInteger(event.lanes1) ? { lanes1: event.lanes1, lanes2: event.lanes2 } : {}),
  };
}

export function project(trace) {
  const views = [];
  for (const event of trace) {
    if (event.event === 'host:schedule-view') views.push(observation(event));
    else if (event.event?.startsWith('host:schedule-')) {
      throw new Error(`Unexpected schedule event: ${event.event}`);
    }
  }
  return views;
}

