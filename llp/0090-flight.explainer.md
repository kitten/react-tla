# Flight

**Type:** Explainer
**Status:** Draft
**Systems:** React Flight and React Server Components
**Date:** 2026-12-05

## Intent and status

Flight coverage includes:

1. [Server serialisation](0091-flight-server.explainer.md).
2. [Client consumption and response resolution](0092-flight-client.explainer.md).
3. [Wire, streaming and Suspense](0093-flight-wire.explainer.md) across the boundary.
4. [Server actions, replies and progressive enhancement](../docs/support/flight-actions-round-4.md).

[Q18](0003-sources-and-rulings.explainer.md#q18) selects the webpack Node transport with an empty stub manifest for
fixtures that do not resolve modules. No bundler integration is modelled.
The intended conformance runs server and client in the same Node process
and controls fragment boundaries and permitted row arrival schedules.
The server-only replay uses a controlled sink.
Source citations identify the revision used for the corresponding source
argument. The server, client and wire replay commands use the current
[React pin](../react.sha) and the lockfile release.

## Behaviour

### B1: Wire composition covers the successful strong-reference slice

The wire round must check INV-WIRE. Decoding an encoded serialisable value
must yield an equivalent value. All legal arrival orders must yield equal
completed decoded models for fixed authored inputs and outcomes. R-094
compares completed runs of the same designated consumer program. A
consumed cut counts only when that program ends there. [Q63](0003-sources-and-rulings.explainer.md#q63) includes
every serviced consumer `next()` outcome, including beyond each reader’s first
rejection and on late calls into retained slots. The audited rejecting
repeatable iterable in LLP 0130 B6–B8 disagrees. [Q64](0003-sources-and-rulings.explainer.md#q64) allow-lists only this
pinned failure. Under [Q65](0003-sources-and-rulings.explainer.md#q65), late and prompt `pipe()` are both admitted
schedules. The audited LLP 0138 pair disagrees on an authored item, and
Q65 allow-lists only that pinned failure. R-093 records two exact pinned
Map/Set arrival-order failures. Their alias partitions remain observable.
[Q70](0003-sources-and-rulings.explainer.md#q70-plan-9-landing) accepts the checked bounds for Round 3 landing. General arrival-order
coverage under [Q62](0003-sources-and-rulings.explainer.md#q62) remains open. With fixed render inputs, final rendered
trees must also agree if the renderer does not
retain delivery history ([Q61](0003-sources-and-rulings.explainer.md#q61), R-088). R-095 admits a serviced later
submission of the completed immutable call list for exact programs with
pinned React correspondence and unchanged renderer read syntax. Under Q52, the value comparison alone
may ignore backing-buffer identity. Shared ArrayBuffer storage between
typed arrays or DataViews, or between a buffer and a view, need not
survive. Q53 also omits ordinary record identity and permits repeated
successful top-level plain-array items of an object stream to lose their
shared identity if the authored walk has no independent ordinary-model
address for the array (R-090). Item boundaries, order, content and
completion, and all other identity comparisons still apply. Q54 expects a generic
Error for Error data in production and retains development content subject
to separately documented diagnostic transformations. Q54 also permits
plain records to lose own enumerable string-keyed fields set to
`undefined`, not array positions. The [production Date qualification](../docs/support/flight-date-roundtrip.md)
applies only to round-trip identity. Arrival-order equality is unchanged.
Server output alone establishes neither claim. LLP 0093 defines the checked
slice and the remaining general obligation. This overview rule is prose-only.

<!-- Ruling records -->

## R-103

Q70 disposition (Phil, 2026-12-12): R-103–R-107 are accepted for
landing at their recorded scopes and will be revisited in Plans 12
and 14. This includes the blocked runtime verification for Row 70
under R-104. R-108–R-110 are accepted as final Q69 bounds.
[R-153](#r-153) records the Plan 14b disposition and remaining
correspondence items.

Plan 9 round 3 coordinator, Q69. RESERVATION AND LIFECYCLE BOUNDS.
Credit the exact checks below. The named obstructions leave all
five producer rows open. There is no cutoff or Q62 pass.

| Row | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| 59 | [LLP 0283](0283-flight-reservation-service.explainer.md), 3,962 states and eight faults. Under the supplied same-array certificate, both strong lookups and the later alias select the winner while the copy stays distinct. | **Public-author same-array reachability.** Both demand profiles reached all three observations on the captured definition-first order and on the abstract reverse order. The checked result is conditional on the supplied certificate and the service assumptions in B4. The missing correspondence is a supported public author and schedule whose original reservation, winning address and successful retry produce this certificate. |
| 61 | [Deferred writer bound](../docs/support/flight-deferred-successor-bound.md), 48 and 25 states and five faults. The acyclic source case covers one transferred reference whose original debt remains until writer commit. | **Cyclic writer and route correspondence.** The direct-write FIFO word and six decoder orders contain no eligible cyclic wait. A cyclic author needs an already committed selection footprint and continuing writer and handler ownership through the next listener scan. |
| 64 | [LLP 0282](0282-flight-outcome-slot.explainer.md), 3,330 states and seven faults. One target and one competing task distinguish a dropped weak notification from admitted work still owed at EOF. | **Producer-to-chunk mapping.** The gate, retry and receiver witnesses remain abstract. The fixed successful lazy authors of R-099 do not supply ordinary/custom and weak thenable admission or drop, enabled marker mapping, and retained aliases on the same author. |
| 73 | [LLP 0273](0273-flight-partial-slot.explainer.md), 240 states and six faults. Two probes retain one target across configured EOF, with unreceived designated value still owed. | **Admitted Node prelude lifecycle.** The receiver and prerender source checks and Browser/Edge controls do not bridge the Node author's pending and fulfilled task slots to the same retained receiver IDs. Resumption needs its own continuation. |
| 74 | [LLP 0290](0290-flight-ordinary-transport-observation.explainer.md) checks the fixed production ordinary root-then-child program (36 distinct states, six faults and five reachability probes). The earlier projection checked 26 states and five faults. [LLP 0262](0262-flight-transport-envelope.explainer.md) separately checks per-run and paired abstract transport (1,134 and 144,896 states, thirteen faults). | **Concrete mixed-program completion.** The archived ordinary controls and abstract through-terminal and fixed-list witnesses do not provide two concrete runs of the same mixed program with every ordinary result, consumed position, and terminal retained. |

## R-104

Plan 9 round 3 coordinator, Q69. STREAM DRAIN AND TERMINAL BOUNDS.
Credit these exact checked scopes. The named obstructions leave
all four producer rows open.

| Row | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| 65 | [LLP 0252](0252-flight-object-stream-ready-model-bound.explainer.md), [LLP 0263](0263-flight-object-stream-development-bound.explainer.md), and [LLP 0291](0291-flight-object-stream-empty-text.explainer.md) cover their recorded nonempty production and B7 profiles and fixed direct empty text profiles. Unpatched timing D was audited in eight captures and 48 replays. Empty text was audited in 96 replays. [LLP 0292](0292-flight-object-stream-empty-uint8.explainer.md) adds the archived C-followed direct view drains and a 221-state conditional model for both placements. | **Direct-view readiness and owned-view header cuts.** The archived waiting head masks the empty view's dispatch boundary. A concrete nonfinal placement and further wake/tail cuts remain unverified. R-101 separately names the missing checked zero-length owned definition cases. |
| 66 | [LLP 0281](0281-flight-object-error-cuts.explainer.md) checks two consumed offsets in a 35-state serial error model. [LLP 0286](0286-flight-object-local-cancel.explainer.md) checks the separate post-close discard program in 16 states. | **Concrete terminal program pair.** The archived queued-error branch omits the final post-EOF repeat read. Its answer is source-derived. The local cancel archive supplies one command timing, with the other timings abstract. Rejected item models and cancellation while effects remain owed are outside the checked scope. |
| 69 | [LLP 0257](0257-flight-native-byte-row-bound.explainer.md) covers its four successful authors, 177,159 default and admitted minimum-one BYOB reader schedules and 457 controls, through local close and first demand after EOF. | **Fulfilled-byte offset at E.** R-102 describes the missing concrete comparison under a single default or admitted BYOB program, retaining every result and capability. Local error and interrupted EOF controls do not supply it. Cancel and a pending empty BYOB read at C remain open. |
| 70 | [LLP 0259](0259-flight-paired-stream-isolation.explainer.md) records two captured words and a historical 105-order abstract default-reader bound under isolation and accepting service. The unintegrated abstract check at `fa03a8e2` has 243,750 states, ten faults and six witnesses. The landed corpus has no Row 70 checker. | **Public delivery isolation.** Under R-100 the blocked runtime check remains stopped. Closure needs the admitted isolation path and a same-program completed trace through both actual default drains. |

## R-105

Plan 9 round 3 coordinator, Q63 and Q69. ASYNC SEQUENCE AND REJECTING
ITERATOR BOUNDS. Credit the scopes below. Their named obstructions
leave both producer rows and all four Ordinary Rejecting X cells open.
Q64 and Q65 retain their exact programs, full outcome vectors, and FAILs.
There is no cutoff, new renderer read syntax, or Q62 pass.

| Item | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| Row 67 | [LLP 0250](0250-flight-async-sequence-row-bound.explainer.md) covers its exact successful single-shot profiles. LLPs 0275, 0279 and 0289 add the stated same-run callback and rendering conjunctions. [LLP 0284](0284-flight-iterator-application-error.explainer.md) separately checks the archived frontier-four and frontier-three programs, including all surplus calls, tail and EOF. | **Joint writer and error delivery correspondence.** The positive relays and abstract error vectors are separate checks. General writers and exact error publication and delivery into the designated programs remain open. |
| Row 68 | LLP 0250 covers the 3/3/1 mixed main and one-reader root-Blob profiles. LLPs 0279 and 0275 check the exact main and long-first alternate relay programs respectively, preserving independent cursors, shared cells and each selected callback. | **Wider reader and writer correspondence.** The exact relay intersections do not establish wider flush, read and service schedules or the rejecting branch. The single-shot error certificate does not cover multiple cursors. |
| Word, blocks and slicing | [LLP 0277](0277-flight-rejecting-x-framing.explainer.md) checks all positive contiguous FIFO offers of the three published complete words with a 100-state quotient and six faults. | **Final-empty word and flush.** The Q65 owed row is nonempty. The residual control in LLP 0272 and successful successor-byte checks do not establish an admitted final-empty owed word or a dispatch route for it. |
| Attachments and callbacks | [LLP 0278](0278-flight-rejecting-x-callbacks.explainer.md) checks two passive registrations across four archived schedules, including matching-handler silence, shared cells and native FIFO jobs (43,614 states and eight faults). | **Reentrant error-loop service.** Passive registrations allow an atomic E action. Wider programs need a cell-level transfer for demand or listener changes during E and legal host checkpoint correspondence. |
| Completion | [LLP 0272](0272-flight-rejecting-x-owed.explainer.md) checks all three archived Q65 calls. LLP 0278 checks archived passive service. [LLP 0288](0288-flight-rejecting-x-two-calls.explainer.md) checks the separate accepting two-call program with atomic offers and separate FIFO checkpoints (64,140 distinct states, eleven faults and two reachability probes). The earlier profile without the notification log checked 63,330 states and ten faults. | **Producer-to-service lift and final-empty dispatch.** Actual two-call publication, slicings and jobs remain to be matched. LLP 0272 shows completed notification service can coexist with an undispatched owed row. |
| Composition and Q61 | The archived Q64 and Q65 pairs preserve both A1/B1 fulfilled observations. Those fixed reads support a conditional primary projection under renderer correspondence and service. The full completed vectors disagree at Q64 A3 and Q65 A2. | **Exact rejecting renderer correspondence.** The archived checks supply application service, and the same-run React relays cover successful authors. The rejecting programs still lack the pinned submission, registration, read and primary-commit bridge for their original chunks. |

## R-107

Plan 9 round 4 coordinator, Q18 and Q69. ORDINARY REPLIES, ACTION
INVOCATION AND FORM STATE. Credit the following finite scopes.

- [LLP 0294](0294-flight-ordinary-reply.explainer.md) covers four
  pinned production complete-string replies, two stock decodes per
  body, and the ordered value projection of the authored argument lists.
  Everystate 0.4.7 exhausted 20 states and caught both named controls.
- [LLP 0296](0296-flight-ordinary-multipart.explainer.md) covers
  the original encoder-produced FormData for one record on React 19.3.1
  production, preserving the label, Blob type and five bytes. The
  direct API projection has four states and three caught controls.
- [LLP 0298](0298-flight-reply-values.explainer.md) covers
  one stock direct reply each for Date, Map, Set, ordered FormData and
  a fulfilled Promise, on four build variants. Each of the 20 round
  trips preserves both argument positions and its declared value
  projection. The finite model exhausted 21 states and caught all
  three named controls.
- [LLP 0295](0295-flight-server-actions.explainer.md) covers
  three successful invocation slots with trusted pre-resolved ordinary
  handlers. One effect per issued invocation, reply correlation, stable
  results and weakly fair completion hold on 1,183 states. All five
  named controls triggered.
- [LLP 0297](0297-form-progressive-enhancement.explainer.md)
  covers two forms with at most one successful submission each and a
  trusted pre-resolved callable. The 3,600-state check preserves authored
  argument order, matches state by destination, key and signature,
  retains independence and gives plain actions no reusable state. All
  twelve named controls triggered.
- The [data-only result replay](../docs/support/flight-actions-round-4.md#data-only-result-delivery)
  covers two records from an already selected local callable. Eight
  captures and 16 replays on the four build variants preserve field
  order and value through normal EOF for complete-write and one-byte
  FIFO delivery.

**Public Node form correspondence.** The form-state check assumes
resolution, and the reviewed React form fixtures use Browser or Edge
bindings. The audited data-only Node check begins with an already
selected callable. A concrete claim under Q18 still needs a valid
React-produced pre-hydration form with the selected application action
supplied through a Q18-compatible fixture, and observation of the
invocation and destination render. The result replay alone does not
supply that bridge. The listed checks establish finite bounds and give
no Q60 cutoff or Round 3 Q62 credit.

## R-108

Plan 9 round 3, Q67–Q69. FINITE OBSERVATION, HINT, REJECTING ITERATOR
AND SCALAR-RETURN CHECKS. Credit only the configured TLA+ properties
on the exact profiles below. A configuration without an `.alt` suffix
is the primary configuration. Each row links to the complete profile,
including its constants and configured properties.

| Configurations | Checked scope | Distinct states |
| --- | --- | ---: |
| [FlightObservationService](../tree/l4/flight-wire/FlightObservationService.cfg) and [alt](../tree/l4/flight-wire/FlightObservationService.alt.cfg) | One cell and the same eight fixed registration sites. Primary uses a fulfilled model recipe, alternate uses rejection and text. `AtMostOnce`, `ExactlyOnce` and the other configured properties check notification, outcomes and the J2 continuation under the modeled service premises. | 1,040 and 1,034 |
| [FlightOrdinaryHints](../tree/l4/flight-wire/FlightOrdinaryHints.cfg) and [alt](../tree/l4/flight-wire/FlightOrdinaryHints.alt.cfg) | Four or three calls, three regular entries, one repeat and the recorded short-pressure or accepting profile. `RegisteredCert`, `NoIdUse`, `NoSlotWrite`, FIFO, closure and `Completes` check the projected hint and regular behavior. | 139 and 66 |
| [FlightOrdinaryHintsFlush](../tree/l4/flight-wire/FlightOrdinaryHintsFlush.cfg) and [alt](../tree/l4/flight-wire/FlightOrdinaryHintsFlush.alt.cfg) | Four or three calls with fixed hint/regular entries and byte sizes, an eight-byte view and zero prefix. `Refines`, `Completes` and configured invariants check the staged-flush abstraction. | 169 and 56 |
| [FlightRejectingXInduction](../tree/l4/flight-wire/FlightRejectingXInduction.cfg) and [alt](../tree/l4/flight-wire/FlightRejectingXInduction.alt.cfg) | Four items and demand limits 5/4 under pressure, or three items and demand limits 1/5 with acceptance. `ProducerFrame`, `ReceiptFrame`, `ClientFrame`, `Lifted` and `Settled` check those two controller profiles. | 13,971 and 457 |
| [FlightReturnSplitCertificate](../tree/l4/flight-wire/FlightReturnSplitCertificate.cfg) and [FlightReturnSplitInduction](../tree/l4/flight-wire/FlightReturnSplitInduction.cfg) | Four items with record sites 202/401 for certificate safety, listener law and `STerminates`. Three items with record sites 101/302 for the `SInd` and `SIndListenerLaw` step check. | 14,933 and 53,396 |
| [FlightReturnSplitRelation](../tree/l4/flight-wire/FlightReturnSplitRelation.cfg) and [FlightReturnSplitDemand](../tree/l4/flight-wire/FlightReturnSplitDemand.cfg) | Two items, record site 101, one hint call, demand 3, gap and prefix 0, and the fixed pressure tree profile. `SRel`, `RSRefines` and the configured RSM invariants check the reachable relation and demand projection. | 13,748 each |

Everystate 0.4.7 passed all 12 configurations and detected all 55
selected controls. LLP 0152 B14 additionally records the finite
`SFairSpec`, `SServiceSpec` and related standalone cases at demand 3
or 1 on that same tree profile. Credit for that standalone liveness
evidence is limited to the exact passing and failing cases listed
there. The broader induction and liveness claims in LLP 0152 B12–B14,
composition with arbitrary programs, and the optional renderer
read-syntax lifts remain open. This ruling establishes no Q60 cutoff
or Q62 pass.

## R-109

Plan 9 round 3, Q67–Q69. FINITE PUBLICATION, RE-SPLIT, RETURN AND
SURPLUS CHECKS. The checked bounds are the configurations linked
below, including their full constants, configured properties and
fairness assumptions. Each configuration was rerun on Everystate
0.4.7. State counts are distinct states. The two scalar split
configurations already ruled in R-108 were also rerun and reproduced
14,933 and 13,748 states.

| Configurations | Checked properties and profile | States |
| --- | --- | ---: |
| [Hint flush](../tree/l4/flight-wire/FlightIteratorHintsFlush.cfg), [alternate](../tree/l4/flight-wire/FlightIteratorHintsFlush.alt.cfg) | `Refines`, `Completes`, pair atomicity and the configured hint-erasure, FIFO and close checks. Four calls and five entries under pressure, or three calls and four entries with acceptance. | 795 / 145 |
| [Generator hint gap](../tree/l4/flight-wire/manual-configs/FlightIteratorHintsFlush.gap.cfg) | The primary hint flush profile with two generator-gap calls. The same configured invariants, `Refines` and `Completes` are checked. | 795 |
| [Hint re-split](../tree/l4/flight-wire/FlightHintResplit.cfg) | `ResplitPartition`, `ResplitSameLog`, `ResplitMinimal`, `RowsOnce`. Three regular rows, two empty length rows and two hints, with abstract two-byte row lengths. | 5,120 |
| [Scalar writer and terminal](../tree/l4/flight-wire/FlightIteratorReturn.cfg) | `WriterWithDone` and `WriterBeforeDone`. Six regular entries and four hint calls with one repeat under pressure. | 982 |
| [One publication block](../tree/l4/flight-wire/FlightPublicationBlock.cfg), [alternate](../tree/l4/flight-wire/FlightPublicationBlock.alt.cfg) | `BlockWhole`, `InteriorPressure`, `BlockNoClose`, `OwnerAfterDefs`. Block at entries 4–6 in words with six or eight regular entries. | 682 / 2,255 |
| [Multiple publication blocks](../tree/l4/flight-wire/FlightPublicationBlocks.cfg) | `YieldRefines` and the configured block and certificate invariants. Four items with record sites 202 and 401. | 4,248 |
| [Scalar return certificate](../tree/l4/flight-wire/FlightReturnCertificate.cfg), [demand](../tree/l4/flight-wire/FlightReturnDemand.cfg) | `RTerminates` and the return invariants for four items with record sites 202 and 401. `RetRefines` and the configured writer and close invariants for two items, record site 101 and three calls. | 2,445 / 4,241 |
| [Record return certificate](../tree/l4/flight-wire/FlightRecordReturnCertificate.cfg), [text alternate](../tree/l4/flight-wire/FlightRecordReturnCertificate.alt.cfg) | `QTerminates` and the return invariants. Four items with record sites 202 and 401, and either a two-definition record return or a one-definition text return. | 3,132 / 2,765 |
| [Record return demand](../tree/l4/flight-wire/FlightRecordReturnDemand.cfg), [text alternate](../tree/l4/flight-wire/FlightRecordReturnDemand.alt.cfg) | `QRefines` and the configured jobs, close and readiness invariants. Two items, one record site, three calls and one return definition. | 5,744 each |
| [Record split certificate](../tree/l4/flight-wire/FlightRecordReturnSplitCertificate.cfg), [text alternate](../tree/l4/flight-wire/FlightRecordReturnSplitCertificate.alt.cfg) | `STerminates`, `SListenerLaw` and the configured split invariants. Four items with record sites 202 and 401 and the same return kinds as the return certificates. | 17,688 / 16,202 |
| [Record split induction](../tree/l4/flight-wire/FlightRecordReturnSplitInduction.cfg), [text alternate](../tree/l4/flight-wire/FlightRecordReturnSplitInduction.alt.cfg) | One-step checks for `SInd` and `SIndListenerLaw` over the finite domains for three items with record sites 101 and 302 and one return definition. | 89,266 / 88,598 |
| [Record split relation](../tree/l4/flight-wire/FlightRecordReturnSplitRelation.cfg) | `SRel` on reachable states for two items, record site 101, three calls and a single return definition. | 18,180 |
| [Surplus induction](../tree/l4/flight-wire/FlightSurplusNextInduction.cfg), [text alternate](../tree/l4/flight-wire/FlightSurplusNextInduction.alt.cfg) | One-step checks for `SurplusInd` and `SafetyLaws`, one record item and at most three calls, with record or text writer. | 88,646 each |

The LLP derivations explain the candidate extensions to other block
lengths, words, return profiles and demand programs. Those every-size
claims stay open. This ruling gives no Q60 cutoff, no new runtime or
callback correspondence and no Q62 pass.

## R-110

Plan 9 round 3, Q69. FINITE ENTRY TRANSPORT CHECKS. Credit
`Transport` and `TransportSteps` in
[FlightEntryTransportLive.cfg](../tree/l4/flight-wire/FlightEntryTransportLive.cfg)
and its [alternate](../tree/l4/flight-wire/FlightEntryTransportLive.alt.cfg).
The first profile admits four hint calls and five regular entries under
pressure. The alternate uses three calls, four entries, direct rows,
an accepting writable and a generator gap of two. Everystate 0.4.7
exhausted 795 and 145 distinct states respectively.

This ruling covers the transport predicates on those live model
profiles. The general layout instance, read-order transfer to other
profiles and source correspondence remain open. LLPs 0176, 0178 and
0179 preserve historical TLAPS evidence without extending this bound.
Q62 remains unmet.

## R-153

Plan 14b coordinator. Final Q69 disposition of the finite profiles in
R-103–R-107. The [Flight recheck](../docs/support/plan-14b-flight-review.md) names each
landed profile, its premise and the separate correspondence left for end
review. No claimed cutoff extends those profiles. R-104 Row 70 stays open
under R-100. The pinned public Node reader can transfer a buffer that
still has retained views, and no admitted check establishes the exclusive
storage premise and both actual default drains. Archive evidence earns
no landed Row 70 credit. Existing enrolled failures retain their rulings.

## R-156

Plan 14c coordinator. Q64, Q65, R-093 and R-096 remain enrolled
for the same production main observations at the refreshed React SHA
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.
The public Node Flight replays in `scripts/flight/pin-refresh.mjs`
retain the third-call disagreement for Q64, second-call disagreement
for Q65, and all five Blob/FormData positions for R-096. The R-096
delivery uses the same 243-byte digest previously sealed and checks the
surviving bytes and FormData order. The Q64 and Q65 observations also
replay on React 19.3.1 production, as does R-096.
The R-093 collector checks both orders for both collection kinds and
three cuts per order. It returns the same split/preserved observations
at the refreshed pin. The existing production main allowances remain
exact and keep their original governing decisions.
