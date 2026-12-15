# Plan 9 post-completion pass

The Q68 sweep starts at `f2e3c58a` and covers the four Flight rounds.

| Round | Gap found and checked correction | Remaining scope |
| --- | --- | --- |
| 1 · Server | Added slot-quantified reservation and abort frames, an append-only delivery check, and three named faults. Requiring the public `Offer` relation on visible work replay steps rejects an unregistered prepared value. [Round 1 evidence](../../llp/0091-flight-server.explainer.md#server-replay-evidence) | General cutoffs, nested references, callback correspondence and drain liveness still need evidence. |
| 2 · Client | Quantified offer availability and received-row retention over slots and rows. Replay now checks checkpoint labels against their events and confirms readable EOF. Named faults and replay controls exercise those boundaries. [Round 2 evidence](../../llp/0092-flight-client.explainer.md#corrective-client-runs) | The checks use finite slot, fragment and event bounds. Development idle initialization remains outside the fixture schedules. |
| 3 · Wire | Reviewed all 35 producer and observed-role rows and 78 iterator cells. Added a per-registration check that native notification consumes its own J2 job and a mutant that substitutes allocation identity for rendered labels. Corrected evidence grades and the failure tally. [Round 3 sweep](../../llp/0093-flight-wire.explainer.md#flight-verification-runs) | The new properties cover bounded abstract schedules. Broader source and host correspondence still need evidence. Optional Q61 read-syntax lifts remain frozen. |
| 4 · Actions and replies | Paired the result replay with finite receipt, EOF, ordered projection and service properties. Made reply permanence and multipart content explicit in the models. Corrected the distinction between form destination preservation and state matching. [Round 4 evidence](../../llp/0294-flight-ordinary-reply.explainer.md#action-correspondence) | The result model abstracts bytes as offsets. Public Node form correspondence and a Q60 cutoff remain open. |

The refinement shares the artifact provenance checks between the Round 4
reply-value and result runners. It retains both fixture sets, all checks,
and the original CLI and report fields. The refinement itself removes 30
net lines from `scripts/`. Across the sweep and refinement, `harness/`
and `scripts/` have 76 insertions and 94 deletions, a net reduction of 18.
The refined runners passed all 20 reply round trips and 16 result replays.

Integrated verification passed 18 selected Everystate configurations and
63 named controls, both four-build server and client replay suites and
their seven negative controls. LLP reference and pairing checks passed
across 190 LLPs. Verification was scoped to the pass.

R-103 through R-107 and the five enrolled Flight failures retain their
scope. Q62 remains unmet and the Row 70 runtime check stays blocked.

## Layers review follow-up

The review corrections mark the identified every-size arguments as open
where the evidence is prose induction or finite fixtures. The optional read-syntax
lifts in LLP 0162 B30–B46 remain frozen. Q66–Q68 are restored from the
decision record, and Plan 12 follows the later Q69 model-checking rule.

The registration inventory found 84 module/property pairs without a
named mutant. Everystate caught all 84 additions on the intended checks.
The integrated inventory covers 842 distinct configured model/property
pairs with no registration gaps. The three generated replay configs
retain their nine named negative replay variants.

- [Wire A–M](../../llp/0090-flight.explainer.md#flight-am-mutant-coverage), 42 additions
- [Wire N–Q](../../llp/0090-flight.explainer.md#flight-nq-mutant-coverage), 12 additions
- [Wire R–Z](../../llp/0090-flight.explainer.md#flight-rz-mutant-coverage), 27 additions
- [Lifecycle and replay](../../llp/0108-flight-lifecycle.explainer.md#lifecycle-controls), three lifecycle additions

## Earlier prose and TLA comment sweep

R-109 records the finite publication, re-split, return and surplus
configurations. Everystate 0.4.7 passed all 23 selected configurations,
including the two R-108 scalar split checks and the generator-gap check.
The executable text in all 16 edited TLA+ files is identical after comment
removal. LLP reference and pairing checks passed.

The sweep used case-insensitive \`rg\` searches for \`proof\`, \`proves\`,
\`proved\`, \`hand argument\` and related terms across the Flight LLPs,
support documents and TLA modules. Multiline searches checked
\`proof is LLP\`, \`proof is B…\`, \`proves … in source prose\` and
\`uses no finite check as a premise\`. The remaining references to
proofs concern historical checker results or open obligations.

<details>
<summary>Files changed in this follow-up</summary>

- [flight-inline-date-composition.md](../../llp/0166-flight-inline-date-composition.explainer.md#inline-date-controls)
- [flight-wire-all-orders.md](flight-wire-all-orders.md)
- [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md)
- [flight-wire-decoder.md](flight-wire-decoder.md)
- [flight-wire-multicycle.md](../../llp/0093-flight-wire.explainer.md#multi-cycle-controls)
- [flight-wire-round-3.md](flight-wire-round-3.md)
- [Rulings](../../llp/0003-sources-and-rulings.explainer.md#category-counts)
- [0093-flight-wire.explainer.md](../../llp/0093-flight-wire.explainer.md)
- [0094-flight-ordered-terminal.explainer.md](../../llp/0094-flight-ordered-terminal.explainer.md)
- [0095-flight-debug-sideband.explainer.md](../../llp/0095-flight-debug-sideband.explainer.md)
- [0096-flight-wire-collections.explainer.md](../../llp/0096-flight-wire-collections.explainer.md)
- [0097-flight-wire-binary.explainer.md](../../llp/0097-flight-wire-binary.explainer.md)
- [0098-flight-wire-constructors.explainer.md](../../llp/0098-flight-wire-constructors.explainer.md)
- [0100-flight-row-completion.explainer.md](../../llp/0100-flight-row-completion.explainer.md)
- [0107-flight-ordinary-certificate.explainer.md](../../llp/0107-flight-ordinary-certificate.explainer.md)
- [0108-flight-lifecycle.explainer.md](../../llp/0108-flight-lifecycle.explainer.md)
- [0109-flight-development-resources.explainer.md](../../llp/0109-flight-development-resources.explainer.md)
- [0110-flight-iterator-service.explainer.md](../../llp/0110-flight-iterator-service.explainer.md)
- [0111-flight-quiescent-render.explainer.md](../../llp/0111-flight-quiescent-render.explainer.md)
- [0112-flight-ordinary-end-to-end.explainer.md](../../llp/0112-flight-ordinary-end-to-end.explainer.md)
- [0113-flight-ordinary-development.explainer.md](../../llp/0113-flight-ordinary-development.explainer.md)
- [0115-flight-ordinary-warning-replay.explainer.md](../../llp/0115-flight-ordinary-warning-replay.explainer.md)
- [0116-flight-ordinary-replay-profiling.explainer.md](../../llp/0116-flight-ordinary-replay-profiling.explainer.md)
- [0117-flight-mixed-collections.explainer.md](../../llp/0117-flight-mixed-collections.explainer.md)
- [0118-flight-ordinary-async-diagnostic.explainer.md](../../llp/0118-flight-ordinary-async-diagnostic.explainer.md)
- [0120-flight-split-writable.explainer.md](../../llp/0120-flight-split-writable.explainer.md)
- [0121-flight-split-late-debug.explainer.md](../../llp/0121-flight-split-late-debug.explainer.md)
- [0123-flight-split-halt-detachment.explainer.md](../../llp/0123-flight-split-halt-detachment.explainer.md)
- [0125-flight-collection-order-witness.explainer.md](../../llp/0125-flight-collection-order-witness.explainer.md)
- [0126-flight-iterator-producer.explainer.md](../../llp/0126-flight-iterator-producer.explainer.md)
- [0127-flight-iterator-blob-return.explainer.md](../../llp/0127-flight-iterator-blob-return.explainer.md)
- [0128-flight-iterator-blob-yields.explainer.md](../../llp/0128-flight-iterator-blob-yields.explainer.md)
- [0129-flight-byte-iterator-product.explainer.md](../../llp/0129-flight-byte-iterator-product.explainer.md)
- [0131-flight-sync-self-iterator.explainer.md](../../llp/0131-flight-sync-self-iterator.explainer.md)
- [0132-flight-sync-distinct-iterable.explainer.md](../../llp/0132-flight-sync-distinct-iterable.explainer.md)
- [0133-flight-date-symbol.explainer.md](../../llp/0133-flight-date-symbol.explainer.md)
- [0134-flight-producer-word-certificate.explainer.md](../../llp/0134-flight-producer-word-certificate.explainer.md)
- [0136-flight-rejecting-x-flush.explainer.md](../../llp/0136-flight-rejecting-x-flush.explainer.md)
- [0138-flight-late-pipe-owed-item.explainer.md](../../llp/0138-flight-late-pipe-owed-item.explainer.md)
- [0139-flight-rejecting-x-induction.explainer.md](../../llp/0139-flight-rejecting-x-induction.explainer.md)
- [0140-flight-rejecting-x-receipt.explainer.md](../../llp/0140-flight-rejecting-x-receipt.explainer.md)
- [0143-flight-iterator-hints.explainer.md](../../llp/0143-flight-iterator-hints.explainer.md)
- [0144-flight-generator-hints.explainer.md](../../llp/0144-flight-generator-hints.explainer.md)
- [0145-flight-iterator-scalar-return.explainer.md](../../llp/0145-flight-iterator-scalar-return.explainer.md)
- [0146-flight-publication-block.explainer.md](../../llp/0146-flight-publication-block.explainer.md)
- [0147-flight-iterator-record-return.explainer.md](../../llp/0147-flight-iterator-record-return.explainer.md)
- [0148-flight-iterator-long-text-return.explainer.md](../../llp/0148-flight-iterator-long-text-return.explainer.md)
- [0149-flight-iterator-record-long-fields.explainer.md](../../llp/0149-flight-iterator-record-long-fields.explainer.md)
- [0150-flight-iterator-record-yield.explainer.md](../../llp/0150-flight-iterator-record-yield.explainer.md)
- [0151-flight-iterator-record-yields.explainer.md](../../llp/0151-flight-iterator-record-yields.explainer.md)
- [0152-flight-iterator-record-yields-scalar-return.explainer.md](../../llp/0152-flight-iterator-record-yields-scalar-return.explainer.md)
- [0153-flight-iterator-record-yields-record-return.explainer.md](../../llp/0153-flight-iterator-record-yields-record-return.explainer.md)
- [0154-flight-iterator-record-yields-long-text-return.explainer.md](../../llp/0154-flight-iterator-record-yields-long-text-return.explainer.md)
- [0155-flight-iterator-surplus-next.explainer.md](../../llp/0155-flight-iterator-surplus-next.explainer.md)
- [0159-flight-blob-root-fields.explainer.md](../../llp/0159-flight-blob-root-fields.explainer.md)
- [0161-flight-chunk-callback-delivery.explainer.md](../../llp/0161-flight-chunk-callback-delivery.explainer.md)
- [0162-flight-final-tree-lift.explainer.md](../../llp/0162-flight-final-tree-lift.explainer.md)
- [0163-flight-stream-ready-successors.explainer.md](../../llp/0163-flight-stream-ready-successors.explainer.md)
- [0176-flight-surplus-client-refinement.explainer.md](../../llp/0176-flight-surplus-client-refinement.explainer.md)
- [0180-flight-empty-placement.explainer.md](../../llp/0180-flight-empty-placement.explainer.md)
- [0192-flight-capture-family-bound.explainer.md](../../llp/0192-flight-capture-family-bound.explainer.md)
- [FlightHintResplit.tla](../../tree/l4/flight-wire/FlightHintResplit.tla)
- [FlightIteratorReturn.tla](../../tree/l4/flight-wire/FlightIteratorReturn.tla)
- [FlightPublicationBlock.tla](../../tree/l4/flight-wire/FlightPublicationBlock.tla)
- [FlightPublicationBlocks.tla](../../tree/l4/flight-wire/FlightPublicationBlocks.tla)
- [FlightRecordReturnCertificate.tla](../../tree/l4/flight-wire/FlightRecordReturnCertificate.tla)
- [FlightRecordReturnDemand.tla](../../tree/l4/flight-wire/FlightRecordReturnDemand.tla)
- [FlightRecordReturnSplitCertificate.tla](../../tree/l4/flight-wire/FlightRecordReturnSplitCertificate.tla)
- [FlightRecordReturnSplitInduction.tla](../../tree/l4/flight-wire/FlightRecordReturnSplitInduction.tla)
- [FlightRecordReturnSplitRelation.tla](../../tree/l4/flight-wire/FlightRecordReturnSplitRelation.tla)
- [FlightReturnCertificate.tla](../../tree/l4/flight-wire/FlightReturnCertificate.tla)
- [FlightReturnDemand.tla](../../tree/l4/flight-wire/FlightReturnDemand.tla)
- [FlightReturnSplitCertificate.tla](../../tree/l4/flight-wire/FlightReturnSplitCertificate.tla)
- [FlightReturnSplitRelation.tla](../../tree/l4/flight-wire/FlightReturnSplitRelation.tla)
- [FlightSurplusNextInduction.tla](../../tree/l4/flight-wire/FlightSurplusNextInduction.tla)
- [FlightSurplusRecordRelation.tla](../../tree/l4/flight-wire/FlightSurplusRecordRelation.tla)
- [FlightSurplusWordRelation.tla](../../tree/l4/flight-wire/FlightSurplusWordRelation.tla)

</details>

## Every-size credit follow-up

The revised support narratives and LLP bodies identify general
refinement, transport and liveness obligations that remain open. Historical
TLAPS results remain recorded separately. R-110 rules the two
`FlightEntryTransportLive` checks. Both configurations and all four
named controls passed on Everystate 0.4.7. Reference and pairing checks
also passed. All six TLA edits are comment-only.

The multiline search covered proof verbs near `for every`, `at every`,
`by hand` and `in prose`, along with `holds by induction`,
`no cutoff is needed` and `uses no finite check as a premise`.
That search classified its remaining matches as examples, historical
proof files or open obligations. Later reviews found broader claims
in case bodies, imported conclusions and invariants that the search
had missed. The sweep remains open until those passages are checked
against the recorded bounds.

<details>
<summary>Files changed in this follow-up</summary>

- [flight-wire-all-orders.md](flight-wire-all-orders.md)
- [flight-wire-coverage-matrix.md](flight-wire-coverage-matrix.md)
- [flight-wire-round-3-evidence.md](../../llp/0093-flight-wire.explainer.md#flight-verification-runs)
- [Rulings](../../llp/0003-sources-and-rulings.explainer.md#category-counts)
- [0108-flight-lifecycle.explainer.md](../../llp/0108-flight-lifecycle.explainer.md)
- [0143-flight-iterator-hints.explainer.md](../../llp/0143-flight-iterator-hints.explainer.md)
- [0151-flight-iterator-record-yields.explainer.md](../../llp/0151-flight-iterator-record-yields.explainer.md)
- [0152-flight-iterator-record-yields-scalar-return.explainer.md](../../llp/0152-flight-iterator-record-yields-scalar-return.explainer.md)
- [0153-flight-iterator-record-yields-record-return.explainer.md](../../llp/0153-flight-iterator-record-yields-record-return.explainer.md)
- [0155-flight-iterator-surplus-next.explainer.md](../../llp/0155-flight-iterator-surplus-next.explainer.md)
- [0156-flight-multiple-iterator-fields.explainer.md](../../llp/0156-flight-multiple-iterator-fields.explainer.md)
- [0158-flight-blob-leaves-mixed-root.explainer.md](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md)
- [0159-flight-blob-root-fields.explainer.md](../../llp/0159-flight-blob-root-fields.explainer.md)
- [0161-flight-chunk-callback-delivery.explainer.md](../../llp/0161-flight-chunk-callback-delivery.explainer.md)
- [0162-flight-final-tree-lift.explainer.md](../../llp/0162-flight-final-tree-lift.explainer.md)
- [0163-flight-stream-ready-successors.explainer.md](../../llp/0163-flight-stream-ready-successors.explainer.md)
- [0164-flight-same-holder-shared-promise.explainer.md](../../llp/0164-flight-same-holder-shared-promise.explainer.md)
- [0176-flight-surplus-client-refinement.explainer.md](../../llp/0176-flight-surplus-client-refinement.explainer.md)
- [0178-flight-surplus-producer-word.explainer.md](../../llp/0178-flight-surplus-producer-word.explainer.md)
- [0179-flight-surplus-item-layout.explainer.md](../../llp/0179-flight-surplus-item-layout.explainer.md)
- [FlightEntryTransport.tla](../../tree/l4/flight-wire/FlightEntryTransport.tla)
- [FlightItemLayout.tla](../../tree/l4/flight-wire/FlightItemLayout.tla)
- [FlightPublicationBlocks.tla](../../tree/l4/flight-wire/FlightPublicationBlocks.tla)
- [FlightRecordReturnDemand.tla](../../tree/l4/flight-wire/FlightRecordReturnDemand.tla)
- [FlightReturnDemand.tla](../../tree/l4/flight-wire/FlightReturnDemand.tla)
- [FlightSurplusEntryRows.tla](../../tree/l4/flight-wire/FlightSurplusEntryRows.tla)
- [flight-plan-9-post-completion.md](flight-plan-9-post-completion.md)

</details>

## Finite-state fidelity follow-up

The finite checks describe the configured alphabets and schedules. Runtime
evidence for a profile is the committed capture or replay for that profile.
Other schedules and producer-to-client mappings remain open unless a named
check or ruling covers them.

| Scope | Audit observations |
| --- | --- |
| Q62 and R-103–R-106 | Distinguish per-run receipt and service from completed comparisons. The same consumer program must finish in both runs. Retain the admitted Q64 and Q65 disagreements, including their serviced terminal or surplus outcomes. The paired response check under R-100 remains blocked. |
| R-107 | The action model reserves three invocation slots and the form model admits at most one submission per form. Neither bound justifies a larger form or invocation program. The stock value and data-only replay evidence is separate from public Node form and action selection. |
| R-108 observation service | The configured registration set limits issuance to eight named sites. The model retains native J1/J2 jobs separately and checks the continuation step. The standalone observation-service check includes retained-recipe, late-init, nested-await and reentrant-call witnesses. These are abstract witnesses. They do not certify extra registrations or a concrete scheduler. |
| R-109 hint re-split | The regular-row namespace is restricted to IDs below 100 and hints use a disjoint namespace. The configured model enumerates positive byte partitions of fixed abstract words with a required successor after an empty row. Final empty rows, public publication or flush realizability, and other word families remain separate. |
| R-110 handoff | A standalone probe reaches a later pressure handoff while an older published prefix is unread. The prepend mutant preserves the handoff guard and changes only the order of the two chunk lists. The runner detects it with the isolated `TransportSteps` property. [LLP 0176 B7](../../llp/0176-flight-surplus-client-refinement.explainer.md#b7-the-client-reads-the-entries-in-push-order-each-once) records the exact probe. |

The R-103 reservation profile now checks that an observed slot cannot
be cleared or rewritten, independently of identity and completion. Its
shape mutant clears an earlier observation while delivering the copy.
The reservation, outcome-slot and partial-slot checks have standalone
negative reachability controls. The public author certificate, admitted
producer-to-chunk mapping and Node prelude lifecycle remain open.

R-103 row 74 keeps receipt and EOF independent of consumer subscription.
The production direct callback is now checked as part of receipt, EOF,
or subscription itself, depending on which supplies the outcome to the
pending or late demand. Five probes distinguish those cases. The
defer-to-EOF shape mutant violates the isolated transition property and
passes the other checks. Development wrapper jobs and the mixed-program
transport correspondence remain open.

R-104 uses separate runtime and model evidence. The native-byte success
model gives a pending ready read priority over the next receive. Its
abstract row-local effects still admit some demand between steps that a
concrete callback may combine. This does not establish R-102 error
comparisons or the empty-view successor cuts. No paired response runtime
work was attempted.

For R-105, the abstract two-call profile now retains the notification
sequence in addition to each registration's final value. The checkpoint
property detects LIFO service, including when an already queued J2 must
run before a J2 appended by a J1. The new witnesses reach a mixed J1/J2
queue and an atomic item/error offer. The profile assumes passive
callbacks and its designated host checkpoints. Positive stock schedules
and the rejecting archive do not establish the missing producer and
checkpoint projection for this abstract program.

The integrated offline run passed 12 selected model configurations
and detected 96 isolated controls. Separate R-107 runtime replays
passed for the four ordinary string authors, the direct multipart
fixture, the 20 reply-value cases and all four action-result build
variants. These replays establish only their exact stock API and
delivery profiles. The public Node action-selection and form-state
correspondence remains open.

The R-108 observation-service audit removed saturating call and
notification counters. The baseline counts are exact and the two
configured graphs retain their recorded cardinalities. The kept-list
fault uses an explicit two-call transition bound so the faulty model
does not accumulate unbounded counts. The isolated `AtMostOnce` check
still detects the duplicate. This accounts for the fixed registration
program, with returning callbacks and the designated J1/J2 boundaries
as premises. Live runtime callback interleavings outside those profiles
have no additional checked credit here.

The new R-110 probe does not enlarge the checked word alphabet or cut domain.
It tests a specific interleaving in the primary profile. The full
`INV-WIRE` arrival-order requirement remains unmet.
