export default [
  ...[
    ['forget root suspension', "suspended' = (client'.results[0].kind = \"waiting\")", "suspended' = FALSE"],
    ['forget child suspension', "suspended' = (client'.results[j].kind = \"waiting\")", "suspended' = FALSE"],
    ['drop background pending', 'visible.identity, visible.value, TRUE), "background"',
      'visible.identity, visible.value, FALSE), "background"'],
  ].map(([name, find, replace]) => ({
    name, file: 'FlightSuspenseBridge.tla', property: 'TransitionPreservesContentWhileWaiting', find, replace,
  })),
  ...[
    ['mislabel revealed value', "revealedVal' = valStr", "revealedVal' = \"wrong\""],
    ['replace visible value code', 'code == ValueCode(res.value)', 'code == 77'],
  ].map(([name, find, replace]) => ({
    name, file: 'FlightSuspenseBridge.tla', property: 'NoRevealWithoutFulfilledRow', find, replace,
  })),
  {
    name: 'later content claims a suspended slot is ready without a ready receipt',
    file: 'FlightSuspenseBridge.tla',
    find: 'SC!Event("content", before, after, TRUE, 1)',
    replace: 'SC!Event("content", before, after, FALSE, 1)',
    property: 'RefinesFlightAndSuspenseContracts',
  },
  {
    name: 'fault silently keeps the initial uncaught report',
    file: 'FlightSuspenseBridge.tla',
    find: "ebObs' = EB!Event(",
    replace: "ebObs' = IF TRUE THEN ebObs ELSE EB!Event(",
    property: 'RejectionRoutesToErrorBoundary',
  },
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
