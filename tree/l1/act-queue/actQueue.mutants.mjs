const file = 'ActQueue.tla';
const caller = 'ActQueueCaller.tla';
export default [
  {name: 'act-drains-inner-scope', file, property: 'FlushOutsideScope',
    find: "draining' = (~defer /\\ depth = 1)", replace: "draining' = ~defer"},
  {name: 'act-loses-first-job', file, property: 'FIFOWork',
    find: "published' = Append(published, Head(pending))", replace: "published' = published"},
  {name: 'act-alt-prepends-new-jobs', file, config: 'ActQueue.alt.cfg', property: 'FIFOWork',
    find: "pending' = Append(pending, n)", replace: "pending' = <<n>> \\o pending"},
  {name: 'act-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 12', replace: '/\\ pos < 12 /\\ left > 0'},
  {name: 'act-caller-observes-early-exit', file: caller, property: 'CallerQueue',
    find: 'pos = 5 -> Exit(TRUE)', replace: 'pos = 5 -> Exit(FALSE)'},
];
