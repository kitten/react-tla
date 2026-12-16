export default [
  {
    name: 'Suspense reveals content while Flight slot is still waiting',
    file: 'FlightSuspenseBridge.tla',
    find: '  /\\ SlotFulfilled(client, activeSlot)\n  /\\ LET res == client.results[activeSlot]',
    replace: '  /\\ activeSlot \\in client.reads\n  /\\ LET res == client.results[activeSlot]',
    property: 'NoRevealWithoutFulfilledRow',
  },
  {
    name: 'background transition falls back to placeholder while waiting on Flight child slot',
    file: 'FlightSuspenseBridge.tla',
    config: 'FlightSuspenseBridge.alt.cfg',
    find: '  /\\ updateKind = "urgent"\n  /\\ visible.view # "fallback"',
    replace: '  /\\ visible.view # "fallback"',
    property: 'TransitionPreservesContentWhileWaiting',
  },
  {
    name: 'EOF missing slot is misclassified as a server error instead of missing-at-eof',
    file: 'FlightSuspenseBridge.tla',
    find: 'LET cause == IF client.results[activeSlot].kind = "rejected" THEN "server-error" ELSE "missing-at-eof"',
    replace: 'LET cause == "server-error"',
    property: 'RejectionRoutesToErrorBoundary',
  },
  {
    name: 'transport close overwrites delivered model result with missing',
    file: 'FlightSuspenseBridge.tla',
    find: '  /\\ FC!Offer(client, FC!End, client\')',
    replace: '  /\\ ~client.closed /\\ client\' = [client EXCEPT !.closed = TRUE, !.results = [i \\in Slots |-> FC!Missing]]',
    property: 'ClosePreservesDeliveredContent',
  },
  {
    name: 'background transition publishes fallback directly violating SuspenseTransitionsContract',
    file: 'FlightSuspenseBridge.tla',
    find: '       /\\ ST!Publish(FrameFor("content", visible.identity, visible.value, TRUE), "background", FALSE)',
    replace: '       /\\ visible\' = FrameFor("fallback", visible.identity, visible.value, TRUE)',
    property: 'RefinesFlightAndSuspenseContracts',
  },
];
