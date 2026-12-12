# Flight A–M model mutant evidence

The audit at `e39247c3` used the check runner’s configured specs and mutant
registration rules. It selected non-trace configs in `tree/l4/flight-wire`
whose module basename starts with `Flight` followed by A–M, ignoring case.
An explicit mutant config determines which module the checker tests, even
when the mutation edits a dependency. Primary and alternate configs share
module/property coverage, as in the runner.

The scope contains 103 configs for 63 modules and 281 distinct
module/property pairs. Before this change, 239 pairs had a registered mutant
and 42 pairs across 14 modules relied on the invariant catalogue exemption.
All 281 pairs now have a named mutant. `FlightMixedOwedMain` and
`FlightMixedOwed` are separate modules for this audit.

## Targeted checks

Everystate 0.4.7 caught each new mutant on the property shown. For each run
the check runner generated a config retaining only the named check. Exit 12
indicates an invariant violation and exit 13 a temporal property violation.

| Config | Property | Mutant | Exit |
| --- | --- | --- | --- |
| FlightAddressableCollectionRow.cfg | DemandRoles | am-collection-alias-drops-siblings | 12 |
| FlightAddressableCollectionRow.cfg | CanFinish | am-collection-demand-waits-for-root | 12 |
| FlightAsyncDiagnostic.alt.cfg | Reservation | am-async-skip-charge | 12 |
| FlightAsyncDiagnostic.alt.cfg | DescriptorReady | am-async-early-descriptor | 12 |
| FlightAsyncDiagnostic.alt.cfg | OrdinaryObservation | am-async-await-result | 12 |
| FlightAsyncDiagnostic.alt.cfg | Effects | am-async-muted-log | 12 |
| FlightAsyncDiagnostic.alt.cfg | CanDrain | am-async-skip-timer | 12 |
| FlightByteStream.alt.cfg | BytePrefix | am-bytes-drop-partial | 12 |
| FlightCaptureBeforeDiscovery.cfg | Producer | am-capture-miss-promise-id | 12 |
| FlightCaptureBeforeDiscovery.cfg | Wire | am-capture-dispatch-before-receipt | 12 |
| FlightCaptureBeforeDiscovery.cfg | Graph | am-capture-skip-root-unit | 12 |
| FlightCaptureBeforeDiscovery.cfg | Roles | am-capture-use-creator-as-handle | 12 |
| FlightCaptureBeforeDiscovery.cfg | Ready | am-capture-root-waits-for-retry | 12 |
| FlightCollectionBound.cfg | CanFinish | am-collection-bound-suppress-alias-observation | 12 |
| FlightCollectionBound.cfg | Finishes | am-collection-bound-unfair-next | 13 |
| FlightDebugSideband.alt.cfg | EndpointClose | am-debug-close-at-one-end | 12 |
| FlightDebugSideband.alt.cfg | Publication | am-debug-publish-without-dependency | 12 |
| FlightDebugSideband.alt.cfg | CanDrain | am-debug-require-side | 12 |
| FlightDemandRender.cfg | RecordReadiness | am-render-record-before-writer | 12 |
| FlightDemandRender.cfg | LongFieldReadiness | am-render-long-done-before-close | 12 |
| FlightDevelopmentResources.cfg | ReservationAccounting | am-development-skip-ledger-id | 12 |
| FlightDevelopmentResources.cfg | SuccessorAccounting | am-development-global-successor | 12 |
| FlightIteratorService.alt.cfg | Ownership | am-iterator-assign-slot-twice | 12 |
| FlightIteratorService.alt.cfg | Grants | am-iterator-grant-on-receipt | 12 |
| FlightIteratorService.alt.cfg | ObservedPrefix | am-iterator-observe-past-hole | 12 |
| FlightJointProduction.cfg | Owners | am-joint-reuse-root-owner | 12 |
| FlightJointProduction.cfg | SharedDefinitions | am-joint-text-depends-on-binary | 12 |
| FlightLongFieldsTransport.cfg | DefinitionChain | am-long-transport-drop-close-ref | 12 |
| FlightLongFieldsTransport.cfg | ReadyChain | am-long-transport-drop-writer | 12 |
| FlightMixedCollectionRow.cfg | Publication | am-mixed-row-fifo-swap | 12 |
| FlightMixedCollectionRow.cfg | Readiness | am-mixed-row-early-init | 12 |
| FlightMixedCollectionRow.cfg | Roles | am-mixed-row-early-discovery | 12 |
| FlightMixedCollectionRow.cfg | Alias | am-mixed-row-alias-wrong-destination | 12 |
| FlightMixedCollectionRow.cfg | CanFinish | am-mixed-row-no-key-demand | 12 |
| FlightMixedCollections.alt.cfg | Payload | am-mixed-reverse-set | 12 |
| FlightMixedCollections.alt.cfg | AliasPartition | am-mixed-reconstruct-alias | 12 |
| FlightMixedCollections.alt.cfg | RoleBinding | am-mixed-rebind-role | 12 |
| FlightMixedCollections.alt.cfg | HandleCharge | am-mixed-recharge-handle | 12 |
| FlightMixedCollections.alt.cfg | NoSettlementDebt | am-mixed-wait-for-settlement | 12 |
| FlightMixedCollections.alt.cfg | HandleRoles | am-mixed-coalesce-handles | 12 |
| FlightMixedCollections.alt.cfg | Completes | am-mixed-unfair-work | 13 |
| FlightMixedOwed.alt.cfg | OwedSafety | am-mixed-owed-leave-listener-uninitialized | 12 |

The same targeted run passed the two configured `FlightDemandRender` baselines
and all nine pre-existing DemandRender mutants. Clean direct checker runs with
the primary config’s profile set to `one-record` and `long-one` also passed.
Those are the profiles selected by the new readiness mutants, which release
one ordinal early while the readiness checks still use the expected writer
and close boundaries.

Run with the lock-matched dependencies already available in the checkout.

```sh
selectors=()
while IFS= read -r name; do
  selectors+=(--only "$name")
done < <(node --input-type=module -e '
  import entries from "./tree/l4/flight-wire/flight-a-m-coverage.mutants.mjs";
  for (const { name } of entries) console.log(name);
')
pnpm --config.verify-deps-before-run=false --offline check --jobs 4 --workers 1 \
  --timings --only FlightDemandRender --only FlightDemandRender.alt "${selectors[@]}"
pnpm --config.verify-deps-before-run=false --offline check:pairing
pnpm --config.verify-deps-before-run=false --offline check:llp-refs
```

The targeted run passed 2 baseline configs and 51 mutants. Pairing verified
1,225 properties and the reference check verified 1,431 LLP references.
The exhaustive model suite was outside this targeted run.
