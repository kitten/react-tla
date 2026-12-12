# Plan 9 FlightR–FlightZ mutant evidence

At `e39247c3`, the non-trace configurations under
`tree/l4/flight-wire` for basenames FlightR through FlightZ contained
565 config/property pairs across 136 configurations and 83 modules.
The audit used `configuredSpecs` and resolved all `*.mutants.mjs` registrations
under `tree/` using the same check target as `scripts/check.mjs`.
An explicit config selects the checked configuration. Otherwise an explicit
module selects its primary configuration, or the edited file selects its own
primary configuration. Only the registered property counts toward named coverage.

Of the 188 pairs without an exact-config registration, 142 had a named
registration on the other configuration of the same module. The remaining
46 pairs represented 27 distinct module/property gaps, all exempt under the
checker’s `@invariant INV-[A-Z]+\b` catalogue rule. The checker counts named
coverage by module/property and separately requires a mutant for each alternate
configuration. Each new mutant uses the primary configuration.

## Module/property gaps at the baseline

The configuration column lists every profile that enabled the property.
For each new mutant the checker isolated the named property and returned the
listed violation status.

| Module | Configurations | Property | Catalogue exemption | New mutant | Exit |
| --- | --- | --- | --- | --- | --- |
| `FlightRowCompletion` | Primary and alternate | `Framed` | `INV-WIRE` | `row-completion-advances-text-boundary` | 12 |
| `FlightRowCompletion` | Primary and alternate | `Ready` | `INV-WIRE` | `row-completion-commits-root-with-debt` | 12 |
| `FlightRowCompletion` | Primary and alternate | `Identity` | `INV-WIRE` | `row-completion-copies-root-reference` | 12 |
| `FlightRowCompletion` | Primary and alternate | `Progress` | `INV-WIRE` | `row-completion-strands-observation` | 12 |
| `FlightRowCompletion` | Primary and alternate | `Retained` | `INV-WIRE` | `row-completion-clears-view-at-end` | 12 |
| `FlightServicedList` | Primary | `SiteIdentity` | `INV-SITES` | `serviced-list-rekeys-first-cell` | 12 |
| `FlightServicedList` | Primary | `CompleteSnapshot` | `INV-SNAPSHOT` | `serviced-list-submits-short-snapshot` | 12 |
| `FlightServicedList` | Primary | `PrimaryTree` | `INV-PRIMARY` | `serviced-list-reverses-read-order` | 12 |
| `FlightSplitGreeting` | Primary and alternate | `SameEndpointSuffix` | `INV-SPLITGREETING-SUFFIX` | `split-greeting-main-finishes-debug-suffix` | 12 |
| `FlightSplitGreeting` | Primary and alternate | `Observation` | `INV-SPLITGREETING-READY` | `split-greeting-observes-before-tail` | 12 |
| `FlightSplitGreeting` | Primary and alternate | `ReplayCut` | `INV-SPLITGREETING-REPLAY` | `split-greeting-main-gates-replay` | 12 |
| `FlightSplitGreeting` | Primary and alternate | `CanDrain` | `INV-SPLITGREETING-DRAIN` | `split-greeting-replay-required-to-drain` | 12 |
| `FlightSplitJoint` | Primary | `GrantCut` | `INV-SPLITJOINT-GRANT` | `split-joint-grants-item-at-head` | 12 |
| `FlightSplitJoint` | Primary | `GrantValue` | `INV-SPLITJOINT-VALUE` | `split-joint-erases-reserved-result-shape` | 12 |
| `FlightSplitJoint` | Primary | `ReplayCut` | `INV-SPLITJOINT-REPLAY` | `split-joint-replays-disabled-warning` | 12 |
| `FlightSplitJoint` | Primary | `EndCut` | `INV-SPLITJOINT-END` | `split-joint-closes-on-first-endpoint` | 12 |
| `FlightSplitJoint` | Primary | `JointService` | `INV-SPLITJOINT-SERVICE` | `split-joint-strands-ordinary-grant` | 13 |
| `FlightWarningReplay` | Primary and alternate | `OrdinaryValue` | `INV-WARNING-VALUE` | `warning-replay-publishes-before-ordinary-tail` | 12 |
| `FlightWireBinary` | Primary and alternate | `BinaryRoundTrip` | `INV-WIRE` | `wire-binary-merges-distinct-allocations` | 12 |
| `FlightWireBinary` | Primary and alternate | `Completes` | `INV-WIRE` | `wire-binary-never-publishes-graph` | 13 |
| `FlightWireCollections` | Primary and alternate | `ReadyInputs` | `INV-WIRE` | `wire-collections-initializes-map-before-entries` | 12 |
| `FlightWireCollections` | Primary and alternate | `CanDrain` | `INV-WIRE` | `wire-collections-strands-set-initialization` | 12 |
| `FlightWireCollections` | Primary and alternate | `Completes` | `INV-WIRE` | `wire-collections-drops-progress-fairness` | 13 |
| `FlightWireConstructors` | Primary and alternate | `ConstructorContent` | `INV-WIRE` | `wire-constructors-discards-file-type` | 12 |
| `FlightWireConstructors` | Primary and alternate | `Completes` | `INV-WIRE` | `wire-constructors-drops-progress-fairness` | 13 |
| `FlightWireValueEOF` | Primary and alternate | `SuccessfulEnd` | `INV-WIRE` | `wire-value-eof-ends-before-model` | 12 |
| `FlightWireValueEOF` | Primary and alternate | `Completes` | `INV-WIRE` | `wire-value-eof-never-observes-result` | 13 |

## Existing coverage across configurations

These baseline pairs lacked an exact-config registration. The named mutants for
each listed property checked the same module using its other configuration.

| Configuration | Properties covered in the other configuration |
| --- | --- |
| `FlightRecordReturnCertificate.alt.cfg` | `QReturnRefs`, `QDefsReady`, `QCellIdentity`, `QDebit`, `QDoneCell`, `QTerminates` |
| `FlightRecordReturnDemand.alt.cfg` | `QJobsWhole`, `QCloseOrder`, `QMDefsReady`, `QMCellIdentity`, `QMDoneCell`, `QRefines` |
| `FlightRecordReturnSplitCertificate.alt.cfg` | `SReservation`, `SDoneCell`, `SDefsReady`, `SCellIdentity`, `STerminates` |
| `FlightRecordReturnSplitDemand.alt.cfg` | `QSMReservation`, `QSMDoneCell`, `QSMWriterReady`, `QSMDefsReady`, `QSMCellIdentity` |
| `FlightRecordReturnSplitInduction.alt.cfg` | `SIndListenerLaw` |
| `FlightRejectingX.alt.cfg` | `Observations`, `ExcludeWitness` |
| `FlightRejectingX.cfg` | `Storage` |
| `FlightRejectingXFlush.alt.cfg` | `WireShape`, `OwedMatchesClient`, `Storage`, `ObservationLaw` |
| `FlightRejectingXFlush.cfg` | `PreservedWithoutOwed` |
| `FlightRejectingXInduction.alt.cfg` | `ProducerFrame`, `ClientFrame`, `Lifted`, `Settled` |
| `FlightRejectingXInduction.cfg` | `ReceiptFrame` |
| `FlightRejectingXOwed.alt.cfg` | `AuditedObservations`, `IssuedDelivery`, `ProgramCompletes` |
| `FlightRejectingXReceipt.alt.cfg` | `CompleteSettles`, `Measure`, `CompleteReceipt`, `ReceiptToFinal` |
| `FlightRejectingXReceipt.cfg` | `IssuedSettle` |
| `FlightRepeatableReaders.alt.cfg` | `Storage`, `SiteLaw`, `SharedDesignated`, `CursorAgrees`, `CompletedAgrees`, `TerminalAtClose` |
| `FlightRepeatableReaders.cfg` | `SingleReaderNoRetainedRead`, `SurplusAtClose`, `EventuallyCompletes` |
| `FlightRootBlobOwed.alt.cfg` | `HolderSafety`, `SurplusSafety`, `ExcludeWitness` |
| `FlightRootBlobOwed.cfg` | `TerminalSafety` |
| `FlightRootBlobSlices.alt.cfg` | `Publication`, `ExcludeSliceWitness` |
| `FlightRowCompletion.cfg` | `Completes` |
| `FlightScalarIndependence.alt.cfg` | `WellFormed`, `GuardsAgree`, `DistinguishPreserved`, `ViolationPreserved` |
| `FlightScalarRunWake.alt.cfg` | `WaitCovered`, `RunAgrees`, `NodeCapacity`, `WireAgrees`, `StepPremises` |
| `FlightScalarRunWake.cfg` | `ReleaseExact` |
| `FlightScalarSchedule.alt.cfg` | `InitialBoundary`, `FlushStep`, `RetryStep`, `CountStep`, `GuardsHold` |
| `FlightScalarSchedule.cfg` | `Inductive` |
| `FlightServicedAlternate.alt.cfg` | `CallbackService`, `JointPrimary` |
| `FlightServicedMain.alt.cfg` | `MainCompletion` |
| `FlightServicedMain.cfg` | `RowService` |
| `FlightSplitGreeting.cfg` | `CloseCut` |
| `FlightSurplusNext.alt.cfg` | `SharpCursor`, `SurplusSplit`, `OutcomeLaw`, `OnlyTerminalReadsWriter`, `DistinctSites`, `WriterObject`, `WriteOnce`, `WakeReady`, `CloseMicrostep`, `ExcludeWitness` |
| `FlightSurplusTextReturn.alt.cfg` | `MappedLaws`, `TextTerminalOnly`, `ExcludeWitness` |
| `FlightSurplusTextReturn.cfg` | `SurplusRelation`, `DispatchReady` |
| `FlightSurplusYield.alt.cfg` | `DispatchReady`, `MappedLaws`, `ExcludeWitness` |
| `FlightWarningReplay.cfg` | `InlineReplay` |
| `FlightWireBinary.cfg` | `PayloadPrefix` |
| `FlightWireBranchCycle.alt.cfg` | `StableBranchSlots`, `PartialDrain`, `CompletedBranch` |
| `FlightWireBranchCycle.cfg` | `NoStrandedBranch` |
| `FlightWireCollections.cfg` | `CollectionRoundTrip` |
| `FlightWireConstructors.cfg` | `BytePrefix` |
| `FlightWireContract.alt.cfg` | `OrderIndependent`, `LeafRefinement`, `Progress`, `Exhaustive` |
| `FlightWireContract.cfg` | `RoundTrip` |
| `FlightWireCycle.alt.cfg` | `StableSlots`, `CompletedRing` |
| `FlightWireCycle.cfg` | `NoStrandedRing` |
| `FlightWireDecoder.alt.cfg` | `InitializedPaths`, `OrderedPrefix` |
| `FlightWireDecoder.cfg` | `NoStrandedWork` |
| `FlightWireDeferred.alt.cfg` | `WriterBeforeRead`, `DeferredValues`, `MigratedProgress`, `ConsumesRank` |
| `FlightWireDeferred.cfg` | `MigratedDAG` |
| `FlightWireMultiCycle.alt.cfg` | `AcyclicAttached`, `StableMultiSlots`, `NoStrandedMulti`, `MultiObservation` |
| `FlightWireMultiCycle.cfg` | `MultiObligations` |
| `FlightWireProducer.alt.cfg` | `ProducerProgress` |
| `FlightWireReservation.alt.cfg` | `StableReservation`, `ReservationProgress` |
| `FlightWireReservation.cfg` | `OriginalReference` |
| `FlightWireValueEOF.cfg` | `Framing` |
| `FlightWordCertificate.alt.cfg` | `CompletedAgrees` |
| `FlightWordCertificate.cfg` | `ReservationConserved`, `FramingAdmitted`, `EmptySuccessor`, `InstallBeforeRead`, `GrantSound`, `TerminalOwned`, `NoEofGrant`, `EventuallyCompletes` |

## Verification

The offline, lock-matched run selected the 16 primary and alternate
configurations for the nine affected modules. All 16 clean models passed and
all 35 selected mutants were caught by their registered properties, including
the eight existing mutants for those modules. The partial check also validated
declarations workspace-wide. The exhaustive suite was outside this run.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node scripts/check.mjs \
  --jobs 4 --workers 2 --timings \
  --only FlightRowCompletion --only FlightRowCompletion.alt \
  --only FlightServicedList \
  --only FlightSplitGreeting --only FlightSplitGreeting.alt \
  --only FlightSplitJoint \
  --only FlightWarningReplay --only FlightWarningReplay.alt \
  --only FlightWireBinary --only FlightWireBinary.alt \
  --only FlightWireCollections --only FlightWireCollections.alt \
  --only FlightWireConstructors --only FlightWireConstructors.alt \
  --only FlightWireValueEOF --only FlightWireValueEOF.alt
```
