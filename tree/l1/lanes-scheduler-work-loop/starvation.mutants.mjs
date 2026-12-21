const file = 'LanesSchedulerWorkLoop.tla';
export default [
  { file, name: 'leave the replaced root task queued', property: 'LanesSchedulerWorkLoopEnabled',
    find: 'IF replaceTask THEN S!Cancel(RootTask) ELSE UNCHANGED sv', replace: 'UNCHANGED sv' },
  { file, name: 'leave the yielded task running', property: 'LanesSchedulerWorkLoopEnabled',
    find: 'S!Continue /\\ B!Scan', replace: 'UNCHANGED sv /\\ B!Scan' },
  { file, name: 'schedule idle work at normal priority', property: 'LanesSchedulerWorkLoopEnabled',
    find: 'IF Highest = Idle THEN "idle" ELSE "normal"', replace: '"normal"' },
  {
    name: "LanesSchedulerWorkLoop omits tick",
    file: "LanesSchedulerWorkLoop.tla",
    property: "LanesSchedulerWorkLoopEnabled",
    find: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
    replace: "\\/ Schedule \\/ FALSE \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
  },
  {
    name: "LanesSchedulerWorkLoop omits start",
    file: "LanesSchedulerWorkLoop.tla",
    property: "LanesSchedulerWorkLoopEnabled",
    find: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
    replace: "\\/ Schedule \\/ Tick \\/ FALSE \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
  },
  {
    name: "LanesSchedulerWorkLoop omits arm",
    file: "LanesSchedulerWorkLoop.tla",
    property: "LanesSchedulerWorkLoopEnabled",
    find: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
    replace: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ FALSE \\/ Publish \\/ Layout",
  },
  {
    name: "LanesSchedulerWorkLoop omits publish",
    file: "LanesSchedulerWorkLoop.tla",
    property: "LanesSchedulerWorkLoopEnabled",
    find: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
    replace: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ FALSE \\/ Layout",
  },
  {
    name: "LanesSchedulerWorkLoop omits layout",
    file: "LanesSchedulerWorkLoop.tla",
    property: "LanesSchedulerWorkLoopEnabled",
    find: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ Layout",
    replace: "\\/ Schedule \\/ Tick \\/ Start \\/ Yield \\/ Arm \\/ Publish \\/ FALSE",
  },
  { file, name: 'journal a request without marking its lane pending', property: 'Handoff',
    find: 'L!Request(lane) /\\ U!Dispatch(lane)', replace: 'UNCHANGED lv /\\ U!Dispatch(lane)' },
  { file: 'StarvationBoundary.tla', module: file, name: 'assign a deadline to idle work', property: 'Expiry',
    config: 'LanesSchedulerWorkLoop.alt.cfg', find: 'IF l \\notin lanes \\cap Expiring', replace: 'IF l \\notin lanes' },
  { file, name: 'renew a Scheduler task timeout on continuation', property: 'Children',
    find: '/\\ S!Continue /\\ B!Scan(pending, now)',
    replace: `/\\ task' = [task EXCEPT ![RootTask].place = "ready", ![RootTask].expiration = @ + 1]
  /\\ UNCHANGED <<now, hostYield, checking, rememberedId, rememberedExpiration>>
  /\\ B!Scan(pending, now)` },
  { file, name: 'publish an incomplete host frame while arming render', property: 'Atomic',
    find: 'IN R!Begin([id |-> screen.id + 1, values |-> SelectSeq(U!Indices(Len(submitted)),\n                                                         LAMBDA i: i \\in nextReceipts)])',
    replace: `IN /\\ ticket' = [id |-> screen.id + 1, values |-> SelectSeq(U!Indices(Len(submitted)),
                                                         LAMBDA i: i \\in nextReceipts)]
        /\\ window' = "mutation" /\\ screen' = [ticket' EXCEPT !.values = <<>>]
        /\\ UNCHANGED <<events, painted>>` },
  { file, name: 'publish a receipt for an update that was never offered', property: 'RefinesPublic',
    find: 'R!Mutation(<<>>) /\\ U!Publication(batch.cut, {batch.lane})',
    replace: `R!Mutation(<<>>) /\\ receipts' = receipts \\cup {Len(submitted) + 1}
  /\\ UNCHANGED <<submitted, acknowledged>>` },
  { file: 'StarvationBoundary.tla', module: file, name: 'keep time-slicing after lane expiration', property: 'Starve',
    find: 'lane # sync /\\ lane \\notin expired', replace: 'lane # sync' },
  { file, name: 'yield idle work even when the host permits rendering', property: 'IdleProgress',
    find: '/\\ hostYield /\\ B!TimeSlice', replace: '/\\ (hostYield \\/ Highest = Idle) /\\ B!TimeSlice' },
];
