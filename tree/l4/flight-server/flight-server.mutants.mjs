const contract = 'FlightServerContract.tla';
const server = 'FlightServer.tla';
const duplicate = {
  file: contract,
  find: 's.used \\ (Pending(s) \\cup Sent(s))',
  replace: 's.used \\ Pending(s)',
  property: 'Delivery',
};

export default [
  { ...duplicate, name: 'Flight emits a terminal slot twice' },
  { ...duplicate, name: 'Flight emits a terminal slot twice at alternate bounds',
    config: 'FlightServerContract.alt.cfg' },
  { name: 'Flight closes with an unresolved slot', file: contract,
    find: 'Sent(s) = s.used', replace: 'TRUE', property: 'Delivery' },
  { name: 'Flight replaces reserved slots when adding a slot', file: contract,
    find: '!.used = @ \\cup {e.slot}', replace: '!.used = {e.slot}',
    property: 'RootedReservation' },
  { name: 'Flight overwrites a prepared payload on abort', file: contract,
    find: '!.phase = "aborted",',
    replace: '!.phase = "aborted", !.values = [i \\in Slots |-> ""],',
    property: 'AbortPreservesPrepared' },
  { name: 'Flight replaces the delivery prefix when emitting', file: contract,
    find: 'Append(@, Event(s.outcome[e.slot], e.slot, e.value))',
    replace: '<<Event(s.outcome[e.slot], e.slot, e.value)>>',
    property: 'OutputAppendOnly' },
  { name: 'Flight drops the retained outcome on abort', file: contract, module: 'FlightServerCaller.tla',
    find: 'THEN "cancelled" ELSE @[i]', replace: 'THEN "cancelled" ELSE "pending"',
    property: 'CallerProgress' },
  { name: 'Flight loses the outstanding task on suspension', file: server,
    find: 'tasks\' = [tasks EXCEPT ![i] = "sleeping"]',
    replace: 'tasks\' = [tasks EXCEPT ![i] = "done"]', property: 'Accounting' },
  { name: 'Flight starts another attempt while a task is rendering', file: server,
    find: '/\\ \\A j \\in Slots : tasks[j] # "running"', replace: '/\\ TRUE',
    property: 'Accounting' },
  { name: 'Flight bypasses the delivery boundary', file: server,
    find: '  \\/ Abort \\/ Drain', replace: '  \\/ Abort \\/ Drain \\/ (/\\ UNCHANGED <<response, tasks, attempts>> /\\ events\' = events + 2 /\\ events = 0)',
    property: 'PublicRefinement' },
];
