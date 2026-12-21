const file = 'FabricEventQueue.tla';

export default [
  {name: 'fabric-queue-invert-uniqueness', file, property: 'QueueAvailability',
    find: 'unique |-> input.unique', replace: 'unique |-> ~input.unique'},
  {name: 'fabric-queue-reuse-id', file, property: 'QueueAvailability',
    find: "id |-> admitted'", replace: 'id |-> 0'},
  {name: 'fabric-queue-no-take', file, config: 'FabricEventQueue.alt.cfg', property: 'QueueAvailability',
    find: 'Len(queue) > 0\n', replace: 'Len(queue) > 1\n'},
  {name: 'fabric-queue-no-last-delivery', file, property: 'QueueAvailability',
    find: 'Len(batch) > 0\n', replace: 'Len(batch) > 1\n'},
  {name: 'fabric-queue-clear-fresh-queue', file, property: 'DrainDetachedBatch',
    find: 'UNCHANGED <<queue, admitted, lastInput>>', replace: "queue' = <<>> /\\ UNCHANGED <<admitted, lastInput>>"},
  {name: 'fabric-queue-clear-delivered-on-take', file, config: 'FabricEventQueue.alt.cfg', property: 'DrainDetachedBatch',
    find: 'UNCHANGED <<admitted, delivered, lastInput>>', replace: "delivered' = <<>> /\\ UNCHANGED <<admitted, lastInput>>"},
  {name: 'fabric-queue-caller-changes-kind', file: 'FabricEventQueueCaller.tla', property: 'CallerDelivery',
    find: "Event(\"b\", \"up\")", replace: "Event(\"b\", \"move\")"},
  {name: 'fabric-queue-caller-can-skip-a-turn', file: 'FabricEventQueueCaller.tla', property: 'CallerIndependent',
    find: "position' = position + 1", replace: "position' \\in {position+1, position+2}"},
  {name: 'fabric-queue-caller-needs-explorer-budget', file: 'FabricEventQueueCaller.tla',
    property: 'CallerIndependent', find: '-> AcceptInput(Event("a", "move"))',
    replace: '-> Accept(Event("a", "move"))'},
  {name: 'fabric-queue-caller-loses-replacement', file, config: 'FabricEventQueueCaller.cfg',
    property: 'CallerDelivery', find: "queue' = Enqueued(queue, lastInput')",
    replace: "queue' = Append(queue, lastInput')"},
  {name: 'fabric-skip-same-target-barrier', file: 'FabricQueueContract.tla', module: file,
    property: 'CoalesceAtNewestTarget',
    find: 'LET i == NewestForTarget(queue, event.target)',
    replace: `LET matches == {j \\in DOMAIN queue : queue[j].target = event.target /\\ queue[j].kind = event.kind}
      i == CHOOSE j \\in matches \\cup {0} : \\A k \\in matches : k <= j`},
  {name: 'fabric-replace-detached-event', file, property: 'DrainDetachedBatch',
    find: "queue' = Enqueued(queue, lastInput')\n  /\\ UNCHANGED <<batch, delivered>>",
    replace: `queue' = Enqueued(queue, lastInput')
  /\\ LET proposed == Enqueued(batch, lastInput')
     IN batch' = IF Len(proposed) = Len(batch) THEN proposed ELSE batch
  /\\ UNCHANGED delivered`},
  {name: 'fabric-alt-appends-unique', file, config: 'FabricEventQueue.alt.cfg',
    property: 'CoalesceAtNewestTarget', find: "queue' = Enqueued(queue, lastInput')",
    replace: "queue' = Append(queue, lastInput')"},
];
