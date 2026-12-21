const environment = '../../../public/environments/SchedulerEnvironment.tla';
const safety = (name, property, find, replace, alt = false) =>
  ({name, file: environment, config: alt ? 'SchedulerEnvironmentCheck.alt.cfg' : 'SchedulerEnvironmentCheck.cfg',
    property, find, replace});
const start = (name, find, replace, alt = false) =>
  ({name, file: environment, config: alt ? 'SchedulerProgress.alt.cfg' : 'SchedulerProgress.cfg',
    property: 'TaskOrder', find, replace});
const progress = (name, find, replace) =>
  ({name, property: 'FairCompletion', file: 'SchedulerProgress.tla', find, replace});

export default [
  {
    name: "scheduler close leaves arrivals open",
    property: "SchedulerProgressEnabled",
    find: "open' = FALSE",
    replace: "open' = open",
    file: "SchedulerProgress.tla",
  },
  {
    name: "scheduler arrival leaves sync clear",
    property: "SchedulerProgressEnabled",
    find: "sync' = TRUE",
    replace: "sync' = sync",
    file: "SchedulerProgress.tla",
  },
  {
    name: "scheduler settlement leaves work blocked",
    property: "SchedulerProgressEnabled",
    find: "settled' = TRUE",
    replace: "settled' = settled",
    file: "SchedulerProgress.tla",
  },
  {
    name: "SchedulerProgress drops clock turns",
    file: "SchedulerProgress.tla",
    property: "SchedulerProgressEnabled",
    find: "Close \\/ Tick \\/ Settle",
    replace: "Close \\/ Settle",
  },
  {
    name: "SchedulerProgress drops wake delivery",
    file: "SchedulerProgress.tla",
    property: "SchedulerProgressEnabled",
    find: "Settle \\/ Deliver \\/ Scheduler",
    replace: "Settle \\/ Scheduler",
  },
  {
    name: "SchedulerProgress drops scheduler turns",
    file: "SchedulerProgress.tla",
    property: "SchedulerProgressEnabled",
    find: "Deliver \\/ Scheduler \\/ Host",
    replace: "Deliver \\/ Host",
  },
  {
    name: "SchedulerProgress drops host turns",
    file: "SchedulerProgress.tla",
    property: "SchedulerProgressEnabled",
    find: "Deliver \\/ Scheduler \\/ Host",
    replace: "Deliver \\/ Scheduler",
  },
  {
    name: "SchedulerProgress never settles",
    file: "SchedulerProgress.tla",
    property: "SchedulerProgressEnabled",
    find: "Tick \\/ Settle \\/ Deliver",
    replace: "Tick \\/ Deliver",
  },
  {
    name: "SchedulerProgress never closes",
    file: "SchedulerProgress.tla",
    property: "SchedulerProgressEnabled",
    find: "Arrival \\/ Close \\/ Tick",
    replace: "Arrival \\/ Tick",
  },
  safety('allow deferred root ahead of sync', 'Reservations', '"sync" \\in pending =>', 'FALSE =>'),
  safety('ignore a live deferred link', 'Reservations', 'selected = {root} \\cup linked', 'selected = {root}', true),
  safety('lose staged calls during transfer', 'Transfers', '!.shared = @ \\o before.staged', '!.shared = @'),
  safety('abandon durable history at the next read', 'Transfers', '!.durable = @ \\o before.shared', '!.durable = before.shared'),
  safety('preempt an already sealed ticket', 'Interruptions', 'early == stage = "paused"', 'early == stage # "commit"'),
  safety('credit canceled owner with publication', 'Interruptions', 'owner == IF early THEN 2 ELSE 1', 'owner == 1'),
  safety('discard linked batch on rebase', 'Interruptions', 'ids |-> all', 'ids |-> first', true),
  {name: 'stall the next reservation after preemption', property: 'PublicationProgress',
    file: 'SchedulerEnvironmentCheck.tla', find: 'E!FairService(vars, Schedule, Run)', replace: 'WF_vars(Run)'},
  start('let a callback start during sync flush', '~syncPending', 'TRUE'),
  start('admit canceled task at queue head', 't.id \\notin canceled', 'TRUE'),
  start('run delayed callback before its start time', 't.start <= now', 'TRUE', true),
  start('ignore host pressure until expiration', '~hostYield \\/ t.expiration <= now', 'TRUE'),
  start('break equal expirations in reverse order', 't.order <= other.order', 't.order >= other.order'),
  start('refresh a continuation deadline', 'after = before', 'after.id = before.id'),
  start('start any root with a queued callback', 't.root = chosen', 'TRUE'),
  start('ignore schedule order in a sync walk', 'chosen = Head(SelectSeq(order, LAMBDA r: r \\in sync))', 'chosen \\in sync'),
  progress('leave the scheduler turn unfair', 'E!FairService(vars, Scheduler, Host)', 'WF_vars(Host)'),
  progress('leave the host turn unfair', 'E!FairService(vars, Scheduler, Host)', 'WF_vars(Scheduler)'),
  progress('allow the expiration clock to stall', 'WF_vars(Tick)', 'TRUE'),
  progress('drop the wake delivery premise', 'WF_vars(Deliver)', 'TRUE'),
  progress('drop the settlement premise', '<>settled', 'TRUE'),
  progress('allow unlimited higher priority arrivals', '<>~open', 'TRUE'),
  progress('cancel a retained continuation without replacement', 'THEN waiting \\cup {running}', 'THEN waiting'),
];
