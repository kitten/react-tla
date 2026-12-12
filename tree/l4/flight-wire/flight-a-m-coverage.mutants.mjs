const mutants = (model, variant, entries) => entries.map(([fault, property, find, replace = 'TRUE', target]) => ({
  name: 'am-' + fault,
  file: (target ?? model) + '.tla',
  config: model + variant + '.cfg',
  find,
  replace,
  property,
}));

export default [
  ...mutants('FlightAddressableCollectionRow', '', [
    ['collection-alias-drops-siblings', 'DemandRoles', 'graph \\in AddressableGraphs',
      'graph \\in {[g EXCEPT !.need[g.alias] = {}] : g \\in AddressableGraphs}'],
    ['collection-demand-waits-for-root', 'CanFinish', 'r = graph.root \\/ graph.root \\in seen', 'graph.root \\in seen'],
  ]),
  ...mutants('FlightAsyncDiagnostic', '.alt', [
    ['async-skip-charge', 'Reservation', 'Fault = "skip charge"'],
    ['async-early-descriptor', 'DescriptorReady', 'Fault = "early descriptor"'],
    ['async-await-result', 'OrdinaryObservation', 'Fault # "await result"', 'FALSE'],
    ['async-muted-log', 'Effects', 'Fault = "muted log"'],
    ['async-skip-timer', 'CanDrain', '/\\ ordinary /\\ ~timer /\\ timer\' = TRUE',
      "/\\ FALSE /\\ timer' = TRUE"],
  ]),
  ...mutants('FlightByteStream', '.alt', [
    ['bytes-drop-partial', 'BytePrefix', 'Fault = "drop partial"'],
  ]),
  ...mutants('FlightCaptureBeforeDiscovery', '', [
    ['capture-miss-promise-id', 'Producer', "creator' = dedupe", "creator' = 4"],
    ['capture-dispatch-before-receipt', 'Wire', 'Offset(dispatched + 1) <= cursor', 'TRUE'],
    ['capture-skip-root-unit', 'Graph', 'row = 3 -> [graph EXCEPT !.rootUnit = TRUE]', 'row = 3 -> graph'],
    ['capture-use-creator-as-handle', 'Roles', "<<dedupe, rootRef, 2>>", "<<creator, rootRef, 2>>"],
    ['capture-root-waits-for-retry', 'Ready', '/\\ Seen(5) /\\ graph.totalType = 1',
      '/\\ Seen(5) /\\ graph.totalType = 1 /\\ Seen(10)'],
  ]),
  ...mutants('FlightCollectionBound', '', [
    ['collection-bound-suppress-alias-observation', 'CanFinish', 'r \\in asked \\ seen', 'r \\in asked \\ seen /\\ r # 3'],
    ['collection-bound-unfair-next', 'Finishes', ' /\\ WF_vars(Next)', ''],
  ]),
  ...mutants('FlightDebugSideband', '.alt', [
    ['debug-close-at-one-end', 'EndpointClose', 'Fault = "one end"'],
    ['debug-publish-without-dependency', 'Publication', 'Fault = "skip dependency"'],
    ['debug-require-side', 'CanDrain', 'Fault # "require side"', 'FALSE'],
  ]),
  ...mutants('FlightDemandRender', '', [
    ['render-record-before-writer', 'RecordReadiness', '[profile |-> Profile, earlyOrdinal |-> 0]',
      '[profile |-> "one-record", earlyOrdinal |-> 1]'],
    ['render-long-done-before-close', 'LongFieldReadiness', '[profile |-> Profile, earlyOrdinal |-> 0]',
      '[profile |-> "long-one", earlyOrdinal |-> 3]'],
  ]),
  ...mutants('FlightDevelopmentResources', '', [
    ['development-skip-ledger-id', 'ReservationAccounting', 'Fault = "skip ledger"'],
    ['development-global-successor', 'SuccessorAccounting', 'Fault = "global successor"'],
  ]),
  ...mutants('FlightIteratorService', '.alt', [
    ['iterator-assign-slot-twice', 'Ownership', "assigned' = i", "assigned' = assigned"],
    ['iterator-grant-on-receipt', 'Grants', 'Fault = "receipt grant"'],
    ['iterator-observe-past-hole', 'ObservedPrefix', 'Fault = "skip hole"'],
  ]),
  ...mutants('FlightJointProduction', '', [
    ['joint-reuse-root-owner', 'Owners', 'JointProductionWords[word].rows',
      String.raw`LET rows == JointProductionWords[word].rows IN
        [i \in DOMAIN rows |-> IF rows[i].kind = "root"
                               THEN [rows[i] EXCEPT !.id = 1] ELSE rows[i]]`],
    ['joint-text-depends-on-binary', 'SharedDefinitions', 'JointProductionWords[word].rows',
      String.raw`LET fixture == JointProductionWords[word] IN
        [i \in DOMAIN fixture.rows |->
          IF fixture.transport = "shared" /\ fixture.rows[i].kind = "text"
          THEN [fixture.rows[i] EXCEPT !.need = {i - 1}] ELSE fixture.rows[i]]`],
  ]),
  ...mutants('FlightLongFieldsTransport', '', [
    ['long-transport-drop-close-ref', 'DefinitionChain', 'CRowF[k] ELSE ER!EntryRow(k)',
      'IF k = Done THEN [CRowF[k] EXCEPT !.refs = {}] ELSE CRowF[k] ELSE ER!EntryRow(k)', 'FlightRecordReturnDemand'],
    ['long-transport-drop-writer', 'ReadyChain', 'wst\' = IF wst = "none" THEN "resolved" ELSE wst',
      "wst' = wst", 'FlightRecordReturnDemand'],
  ]),
  ...mutants('FlightMixedCollectionRow', '', [
    ['mixed-row-fifo-swap', 'Publication', 'Fault = "fifo"'],
    ['mixed-row-early-init', 'Readiness', 'Fault = "early"'],
    ['mixed-row-early-discovery', 'Roles', 'Fault = "discovery"'],
    ['mixed-row-alias-wrong-destination', 'Alias', 'Fault = "outline"'],
    ['mixed-row-no-key-demand', 'CanFinish', 'r \\notin asked', 'r \\notin asked /\\ r \\notin graph.keys'],
  ]),
  ...mutants('FlightMixedCollections', '.alt', [
    ['mixed-reverse-set', 'Payload', 'Fault = "reverse"'],
    ['mixed-reconstruct-alias', 'AliasPartition', 'Fault = "copy"'],
    ['mixed-rebind-role', 'RoleBinding', 'Fault = "rebind"'],
    ['mixed-recharge-handle', 'HandleCharge', 'Fault = "recharge"'],
    ['mixed-wait-for-settlement', 'NoSettlementDebt', 'Fault = "debt"'],
    ['mixed-coalesce-handles', 'HandleRoles', 'Fault = "coalesce"'],
    ['mixed-unfair-work', 'Completes', ' /\\ WF_vars(Work)', ''],
  ]),
  ...mutants('FlightMixedOwed', '.alt', [
    ['mixed-owed-leave-listener-uninitialized', 'OwedSafety', '![s[1]][s[2]] = Initialized(@)', '![s[1]][s[2]] = @'],
  ]),
];
