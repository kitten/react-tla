# Flight

**Type:** Explainer
**Status:** Draft
**Systems:** React Flight and React Server Components

## Intent and status

Flight coverage includes:

1. [Server serialisation](0091-flight-server.explainer.md).
2. [Client consumption and response resolution](0092-flight-client.explainer.md).
3. [Wire, streaming and Suspense](0093-flight-wire.explainer.md) across the boundary.
4. [Server actions, replies and progressive enhancement](0294-flight-ordinary-reply.explainer.md#action-correspondence).

Node webpack selects the webpack Node transport with an empty stub manifest for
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
consumed cut counts only when that program ends there. Post-rejection service includes
every serviced consumer `next()` outcome, including beyond each reader’s first
rejection and on late calls into retained slots. The audited rejecting
repeatable iterable in LLP 0130 B6–B8 disagrees. Surplus-read failure allow-lists only this
pinned failure. Under late-pipe failure, late and prompt `pipe()` are both admitted
schedules. The audited LLP 0138 pair disagrees on an authored item, and
Late-pipe failure allow-lists only that pinned failure. R-093 records two exact pinned
Map/Set arrival-order failures. Their alias partitions remain observable.
The Flight delivery checks establish only their recorded bounds. General arrival-order
coverage under all-order coverage remains open. With fixed render inputs, final rendered
trees must also agree if the renderer does not
retain delivery history (decoded convergence, R-088). R-095 admits a serviced later
submission of the completed immutable call list for exact programs with
pinned React correspondence and unchanged renderer read syntax. Under backing-buffer projection, the value comparison alone
may ignore backing-buffer identity. Shared ArrayBuffer storage between
typed arrays or DataViews, or between a buffer and a view, need not
survive. Ordinary-record projection also omits ordinary record identity and permits repeated
successful top-level plain-array items of an object stream to lose their
shared identity if the authored walk has no independent ordinary-model
address for the array (R-090). Item boundaries, order, content and
completion, and all other identity comparisons still apply. Error and field projection expects a generic
Error for Error data in production and retains development content subject
to separately documented diagnostic transformations. Error and field projection also permits
plain records to lose own enumerable string-keyed fields set to
`undefined`, not array positions. The [production Date qualification](0133-flight-date-symbol.explainer.md#authored-date-round-trip-historical-r-092)
applies only to round-trip identity. Arrival-order equality is unchanged.
Server output alone establishes neither claim. LLP 0093 defines the checked
slice and the remaining general obligation. This overview rule is prose-only.

<!-- Ruling records -->

## R-103

R-103–R-107 apply only at their recorded scopes. [R-153](#r-153) records their final
correspondence checked-scope disposition and remaining correspondence items;
under it, R-104 Row 70 earns no positive runtime credit. R-108–R-110
are accepted as final checked bounds.

RESERVATION AND LIFECYCLE BOUNDS.
Credit the exact checks below. The named obstructions leave all
five producer rows open. There is no cutoff or all-order coverage pass.

| Row | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| 59 | [LLP 0283](0283-flight-reservation-service.explainer.md), 3,962 states and eight faults. Under the supplied same-array certificate, both strong lookups and the later alias select the winner while the copy stays distinct. | **Public-author same-array reachability.** Both demand profiles reached all three observations on the captured definition-first order and on the abstract reverse order. The checked result is conditional on the supplied certificate and the service assumptions in B4. The missing correspondence is a supported public author and schedule whose original reservation, winning address and successful retry produce this certificate. |
| 61 | [Deferred writer bound](0093-flight-wire.explainer.md#deferred-successor-measurements), 48 and 25 states and five faults. The acyclic source case covers one transferred reference whose original debt remains until writer commit. | **Cyclic writer and route correspondence.** The direct-write FIFO word and six decoder orders contain no eligible cyclic wait. A cyclic author needs an already committed selection footprint and continuing writer and handler ownership through the next listener scan. |
| 64 | [LLP 0282](0282-flight-outcome-slot.explainer.md), 3,330 states and seven faults. One target and one competing task distinguish a dropped weak notification from admitted work still owed at EOF. | **Producer-to-chunk mapping.** The gate, retry and receiver witnesses remain abstract. The fixed successful lazy authors of R-099 do not supply ordinary/custom and weak thenable admission or drop, enabled marker mapping, and retained aliases on the same author. |
| 73 | [LLP 0273](0273-flight-partial-slot.explainer.md), 240 states and six faults. Two probes retain one target across configured EOF, with unreceived designated value still owed. | **Admitted Node prelude lifecycle.** The receiver and prerender source checks and Browser/Edge controls do not bridge the Node author's pending and fulfilled task slots to the same retained receiver IDs. Resumption needs its own continuation. |
| 74 | [LLP 0290](0290-flight-ordinary-transport-observation.explainer.md) checks the fixed production ordinary root-then-child program (36 distinct states, six faults and five reachability probes). The earlier projection checked 26 states and five faults. [LLP 0262](0262-flight-transport-envelope.explainer.md) separately checks per-run and paired abstract transport (1,134 and 144,896 states, thirteen faults). | **Concrete mixed-program completion.** The archived ordinary controls and abstract through-terminal and fixed-list witnesses do not provide two concrete runs of the same mixed program with every ordinary result, consumed position, and terminal retained. |

## R-104

STREAM DRAIN AND TERMINAL BOUNDS.
Credit these exact checked scopes. The named obstructions leave
all four producer rows open.

| Row | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| 65 | [LLP 0252](0252-flight-object-stream-ready-model-bound.explainer.md), [LLP 0263](0263-flight-object-stream-development-bound.explainer.md), and [LLP 0291](0291-flight-object-stream-empty-text.explainer.md) cover their recorded nonempty production and B7 profiles and fixed direct empty text profiles. Unpatched timing D was audited in eight captures and 48 replays. Empty text was audited in 96 replays. [LLP 0292](0292-flight-object-stream-empty-uint8.explainer.md) adds the archived C-followed direct view drains and a 221-state conditional model for both placements. | **Direct-view readiness and owned-view header cuts.** The archived waiting head masks the empty view's dispatch boundary. A concrete nonfinal placement and further wake/tail cuts remain unverified. R-101 separately names the missing checked zero-length owned definition cases. |
| 66 | [LLP 0281](0281-flight-object-error-cuts.explainer.md) checks two consumed offsets in a 35-state serial error model. [LLP 0286](0286-flight-object-local-cancel.explainer.md) checks the separate post-close discard program in 16 states. | **Concrete terminal program pair.** The archived queued-error branch omits the final post-EOF repeat read. Its answer is source-derived. The local cancel archive supplies one command timing, with the other timings abstract. Rejected item models and cancellation while effects remain owed are outside the checked scope. |
| 69 | [LLP 0257](0257-flight-native-byte-row-bound.explainer.md) covers its four successful authors, 177,159 default and admitted minimum-one BYOB reader schedules and 457 controls, through local close and first demand after EOF. | **Fulfilled-byte offset at E.** R-102 describes the missing concrete comparison under a single default or admitted BYOB program, retaining every result and capability. Local error and interrupted EOF controls do not supply it. Cancel and a pending empty BYOB read at C remain open. |
| 70 | [LLP 0259](0259-flight-paired-stream-isolation.explainer.md) records two captured words and a historical 105-order abstract default-reader bound under isolation and accepting service. The unintegrated abstract check at `fa03a8e2` has 243,750 states, ten faults and six witnesses. Automatic safety review stopped the delegated runtime check; because that executable profile is outside landed ancestry, the landed corpus has no executable Row 70 checker. | **Public delivery isolation.** Row 70 earns no positive runtime credit under R-100. An admitted isolation path and a same-program completed trace through both actual default drains are outside the checked evidence. |

## R-105

ASYNC SEQUENCE AND REJECTING
ITERATOR BOUNDS. Credit the scopes below. Their named obstructions
leave both producer rows and all four Ordinary Rejecting X cells open.
the surplus-read and late-pipe failures retain their exact programs, full outcome vectors, and FAILs.
There is no cutoff, new renderer read syntax, or all-order coverage pass.

| Item | Checked finite ruling | Named obstruction |
| --- | --- | --- |
| Row 67 | [LLP 0250](0250-flight-async-sequence-row-bound.explainer.md) covers its exact successful single-shot profiles. LLPs 0275, 0279 and 0289 add the stated same-run callback and rendering conjunctions. [LLP 0284](0284-flight-iterator-application-error.explainer.md) separately checks the archived frontier-four and frontier-three programs, including all surplus calls, tail and EOF. | **Joint writer and error delivery correspondence.** The positive relays and abstract error vectors are separate checks. General writers and exact error publication and delivery into the designated programs remain open. |
| Row 68 | LLP 0250 covers the 3/3/1 mixed main and one-reader root-Blob profiles. LLPs 0279 and 0275 check the exact main and long-first alternate relay programs respectively, preserving independent cursors, shared cells and each selected callback. | **Wider reader and writer correspondence.** The exact relay intersections do not establish wider flush, read and service schedules or the rejecting branch. The single-shot error certificate does not cover multiple cursors. |
| Word, blocks and slicing | [LLP 0277](0277-flight-rejecting-x-framing.explainer.md) checks all positive contiguous FIFO offers of the three published complete words with a 100-state quotient and six faults. | **Final-empty word and flush.** The late-pipe failure owed row is nonempty. The residual control in LLP 0272 and successful successor-byte checks do not establish an admitted final-empty owed word or a dispatch route for it. |
| Attachments and callbacks | [LLP 0278](0278-flight-rejecting-x-callbacks.explainer.md) checks two passive registrations across four archived schedules, including matching-handler silence, shared cells and native FIFO jobs (43,614 states and eight faults). | **Reentrant error-loop service.** Passive registrations allow an atomic E action. Wider programs need a cell-level transfer for demand or listener changes during E and legal host checkpoint correspondence. |
| Completion | [LLP 0272](0272-flight-rejecting-x-owed.explainer.md) checks all three archived late-pipe failure calls. LLP 0278 checks archived passive service. [LLP 0288](0288-flight-rejecting-x-two-calls.explainer.md) checks the separate accepting two-call program with atomic offers and separate FIFO checkpoints (64,140 distinct states, eleven faults and two reachability probes). The earlier profile without the notification log checked 63,330 states and ten faults. | **Producer-to-service lift and final-empty dispatch.** Actual two-call publication, slicings and jobs remain to be matched. LLP 0272 shows completed notification service can coexist with an undispatched owed row. |
| Composition and decoded convergence | The archived the surplus-read and late-pipe failures pairs preserve both A1/B1 fulfilled observations. Those fixed reads support a conditional primary projection under renderer correspondence and service. The full completed vectors disagree at surplus-read failure A3 and late-pipe failure A2. | **Exact rejecting renderer correspondence.** The archived checks supply application service, and the same-run React relays cover successful authors. The rejecting programs still lack the pinned submission, registration, read and primary-commit bridge for their original chunks. |

## R-107

ORDINARY REPLIES, ACTION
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
- The [data-only result replay](0294-flight-ordinary-reply.explainer.md#data-only-result-delivery)
  covers two records from an already selected local callable. Eight
  captures and 16 replays on the four build variants preserve field
  order and value through normal EOF for complete-write and one-byte
  FIFO delivery.

**Public Node form correspondence.** The form-state check assumes
resolution, and the reviewed React form fixtures use Browser or Edge
bindings. The audited data-only Node check begins with an already
selected callable. [LLP 0408 B4](0408-dom-forms.explainer.md#b4)
now supplies the Node webpack-compatible bridge for two Node forms. It follows
the posted reference through application dispatch to the destination
render. The result replay alone does not supply that bridge. The
listed checks establish finite bounds and give
no cutoff or Wire all-order coverage credit.

## R-108

FINITE OBSERVATION, HINT, REJECTING ITERATOR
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
read-syntax lifts remain open. This ruling establishes no cutoff
or all-order coverage pass.

## R-109

FINITE PUBLICATION, RE-SPLIT, RETURN AND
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
claims stay open. This ruling gives no cutoff, no new runtime or
callback correspondence and no all-order coverage pass.

## R-110

FINITE ENTRY TRANSPORT CHECKS. Credit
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
All-order coverage remains unmet.

## R-153

correspondence. Final finite verification disposition of the finite profiles in
R-103–R-107. The [Flight recheck](0090-flight.explainer.md#correspondence-review-of-flight-checked-bounds) names each
landed profile, its premise and the correspondence outside its checked
scope. No claimed cutoff extends those profiles. R-104 Row 70 earns no
positive landed credit under R-100. The pinned public Node reader can transfer
a buffer that still has retained views, and no admitted check establishes the exclusive
storage premise and both actual default drains. Archive evidence earns
no landed Row 70 credit. Existing enrolled failures retain their rulings.

## R-156

correspondence. Surplus-read failure, late-pipe failure, R-093 and R-096 remain enrolled
for the same production main observations at the refreshed React SHA
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.
The public Node Flight replays in `scripts/flight/pin-refresh.mjs`
retain the third-call disagreement for surplus-read failure, second-call disagreement
for late-pipe failure, and all five Blob/FormData positions for R-096. The R-096
delivery uses the same 243-byte digest previously sealed and checks the
surviving bytes and FormData order. The surplus-read and late-pipe observations also
replay on React 19.3.1 production, as does R-096.
The R-093 collector checks both orders for both collection kinds and
three cuts per order. It returns the same split/preserved observations
at the refreshed pin. The existing production main allowances remain
exact and keep their original governing decisions.

## coverage review of earlier rulings

The baseline is `59ea39d2059772037b3c490b3513999f51d6443e`. The
[bound audit](0004-conformance-and-verification.explainer.md#bound-audit) describes the new search evidence.
The [original rulings](0090-flight.explainer.md#r-103) retain their evidence and limits.
A model run checks the declared profile. Runtime correspondence requires
the designated author, delivery path and complete observation.

### Flight scope checked-scope dispositions

| Ruling | Revisited evidence | Disposition |
| --- | --- | --- |
| R-103 | Reviewed rows 59, 61, 64, 73 and 74 against LLPs 0283, 0282, 0273, 0290 and 0262 and the [deferred-writer profile](0093-flight-wire.explainer.md#deferred-successor-measurements). The existing reservation model begins with a same-array certificate. The deferred-writer profile does not establish the cyclic writer route. The outcome and partial-slot models start at abstract lifecycle inputs. The transport envelope supplies abstract observations independently of the pinned ordinary program. | Retain finite profile credit for conditional reservation, acyclic transfer, slot outcomes and the transport projections. The public-author certificate, cyclic writer route, chunk admission, retained Node prelude and joint mixed-program comparisons are outside the finite credit. |
| R-104 | Reviewed rows 65, 66, 69 and 70. The object-stream checks cover fixed empty-text/view, queued error and post-close cancel programs. The native byte schedules cover the designated default and admitted BYOB reads, with narrower terminal evidence. Row 70 has two captured words and a 105-order abstract paired drain with an exclusive-storage premise. | Retain each narrow bound. Direct-view header cuts, full terminal repetitions, fulfilled-byte error offsets and the paired public delivery correspondence remain open. |
| R-105 | Reviewed rows 67 and 68 plus framing, callback, completion and renderer cells. The positive relay and error runs are separate. A finite FIFO partition or callback model cannot certify the producer that creates the word or the timing of native jobs. The surplus-read and late-pipe paired React traces retain their differing completed outcomes. | Keep the bounded successful, archived rejecting and separate abstract service profiles. LLP 0250 indexes those fixtures and provides no independent bound. Retain both enrolled failures, and keep final-empty dispatch, wider writer/service correspondence and the original rejecting renderer bridge open. |
| R-106 | Reviewed rows 52, 54, 55 and 81 against the [four producer dispositions](0098-flight-wire-constructors.explainer.md#finite-verification-dispositions-for-producer-rows-52-54-55-and-81). The checked registered-home runs fix the admitted constructor or owner roles. R-093 and R-096 retain their exact enrolled failures. | Keep the stated finite profiles. Fresh owner registration, unregistered constructor admission, shared slot agreement, authored metadata and joint rejecting publication remain separate obligations. |
| R-107 | Reviewed the pinned ordinary reply, release multipart, multi-build reply values, three-slot invocation and two-form checks against LLPs 0294–0298. The 1,183-state invocation profile has five named faults, including the previously omitted settlement fault. The data-only result replay begins with a selected callable and the form-state model receives a trusted resolved action. | Retain those exact finite profiles. Public Node action selection through pre-hydration submission and destination render remains open with Node webpack. |

#### R-104 Row 70

[LLP 0259](0259-flight-paired-stream-isolation.explainer.md)
records an archived Everystate 0.4.7 check with 243,750 distinct states,
ten controls and six witnesses. The two captured 156-byte words and the
105 abstract orders use one fixed author, successful service, two fixed
windows and two ordered object effects. The model erases native
allocation and default-read segmentation. Three writer positions
times 35 merges gives the order count within that grammar. A larger
grammar or a delivery path that can detach a retained backing store
can change the verdict. The finite enumeration therefore supplies no
cutoff. The archived module names six properties at
`fa03a8e249271bb8256c00141fed70f5611c3215`, which is outside landed
ancestry. Because that executable profile is outside landed ancestry, the
landed corpus has no executable Row 70 checker; it retains the historical
report and prose premises as archival evidence.

[R-100](0259-flight-paired-stream-isolation.explainer.md#r-100) records the runtime verification obstruction.
Automatic safety review stopped the delegated runtime check.
The older isolated positive replays support the two captured words only.
An admitted public delivery path enforcing the isolation premise and a
completed same-program native drain of both streams are outside the
recorded evidence. Row 70 earns no positive runtime correspondence credit.

### Remaining earlier rulings

| Ruling | Audit reference and scope |
| --- | --- |
| R-108 | Twelve named observation, hint, rejecting-controller and scalar-return configurations. The standalone liveness credit is restricted to the specific successful and failing profiles in LLP 0152 B14. The broader scalar-return induction and liveness remain open. |
| R-109 | Configured hint flush and re-split, scalar and record return, publication block and surplus-induction profiles. The generator-gap configuration belongs to the separate script profiles. The record/text alternates change the return kind. These checks give no arbitrary-length publication or caller cutoff. |
| R-110 | Two configured entry-transport profiles, including alternate generator gap and accepting service. The separately checked pressure-handoff witness establishes reachability within its profile. Archived layout and transport proof output supplies no finite verification coverage. |
| R-111 | Fabric surface primary, alternate and zero-budget caller. Ordered application and single-surface premises remain. The two-child native trace does not establish coalesced or out-of-order offer correspondence. |
| R-112 | Fabric scalar key primary, alternate and zero-budget caller. Pin trace distinguishes an unpublished reset from the subsequent non-empty patch that omits the key. Concurrent multi-key and detached-target paths remain open. |
| R-113 | Fabric fixed and legacy priority profiles and the two-request lane caller. The runtime trace covers targeted events and actual React request lanes. Arbitrary listener routes and event queue composition remain open. |
| R-114 | Fabric unique queue primary, alternate and zero-budget caller. Pending arrivals during batch drain are model coverage. Longer queues and overlapping beats remain open. |
| R-115 | DOM listener primary, alternate and zero-budget caller. The 21-registration trace is restricted to the witnessed container, portal, owner-document and scroll cases. |
| R-116 | DOM extraction primary and alternate. The seven deliveries cover the listed click, focus, scroll and input/change cases. Arbitrary plugin and host histories remain open. |
| R-117 | DOM dispatch primary, alternate and zero-budget portal caller. The observed routes and first-handler stops do not cover arbitrary trees or nested dispatch. |
| R-118 | DOM admission primary, alternate and zero-budget caller. The schedule inputs separate explicit flush opportunities from priority selection for one root. Cross-root concurrent scheduling remains open. |
| R-119 | DOM hydration handoff primary, alternate and zero-budget caller. The four traces cover the stated mouse slot and click paths with one retained boundary. Additional blockers and replacement markup remain open. |
| R-120 | class parity class coverage disposition. LLP 0023 B1–B5 supply the modeled boundary seam. Class parity remains package. |
| R-121 | class parity correspondence disposition for view transitions, gestures and Compiler runtime. |
| R-122 | class parity correspondence disposition for unmodeled runtime families, including Fragment. |
| R-123 | class parity partial API coverage disposition. The linked LLP rules provide existing finite profiles, and the uncovered dispatcher, lifecycle and other API facets remain correspondence work. |
| R-124 | class parity metadata and diagnostics disposition. correspondence owns API behavior under coverage audit and DevTools owns the optional DevTools scope DevTools integration. |
| R-125 | class parity Flow declaration disposition. The static shapes are tracked outside runtime finite verification coverage. |
| R-126 | class parity renderer events map to the existing Fabric and DOM profiles of R-113–R-119. Broader paths remain correspondence work. |

R-108–R-119 identify checked profiles. R-120–R-126 identify coverage
dispositions. Their numbers provide no additional search or bound credit.

## correspondence review of Flight checked bounds

The [coverage review](0090-flight.explainer.md#coverage-review-of-earlier-rulings) reviews the same
rows. This recheck compared the landed configurations,
finite search records, adapter boundary and pinned decoder implementation.
State counts below are distinct Everystate 0.4.7 states from the checked
[ledger](../conformance/baseline-bound-evidence.ndjson). Each finite search earns final finite verification
credit within its stated premises. correspondence reran 18 of the named profiles
and their 128 targeted mutants. All profile counts matched and each mutant
failed at its designated property. The remaining correspondence items are outside the final checked scope.

| Ruling | Final checked scope | Items outside checked scope |
| --- | --- | --- |
| R-103 | Row 59 starts from a supplied reservation (3,962 states). Row 61 checks acyclic writer transfer (48 and 25 states). Rows 64 and 73 check abstract outcomes and lifecycle inputs (3,330 and 240). Row 74 checks ordinary and envelope transports separately (36, 1,134 and 144,896). | Public-author reachability, a cyclic writer route, producer chunk admission, the Node prelude and a joint mixed-program observation. |
| R-104 | Rows 65 and 66 retain the fixed empty-text, empty-view and error programs (990, 221 and 35). Row 69 retains the successful LLP 0257 default and admitted BYOB profiles. | Direct-view header cuts, repeated terminal reads and fulfilled-byte error offsets remain under R-101/R-102. Row 70 earns no positive model or public correspondence credit under R-100. |
| R-105 | Successful relay, separate conceptual dispatch and service, and archived rejecting profiles. The landed framing and two callback models contribute 100, 43,614 and 64,140 states. | Final-empty dispatch and agreement with wider producer/writer/service histories and rejecting renderer bridge. Surplus-read failure/late-pipe failure remain enrolled failures. |
| R-106 | The finite registered-home profiles in the [producer review](0098-flight-wire-constructors.explainer.md#finite-verification-dispositions-for-producer-rows-52-54-55-and-81) stand. Binary owner, metadata and joint production searches reach 10,519, 4 and 721,345 states. | Fresh-owner registration, unregistered constructors, shared-slot agreement, metadata from the authors and jointly rejecting publication. R-093/R-096 remain enrolled failures and R-097 retains observation-only status. |
| R-107 | Ordinary reply (20), multipart (4), value-domain reply (21), invocation (1,183), and form program (3,600). The form model begins with a resolved action. | End-to-end public pre-hydration selection and destination rendering for a real submission. Binding-specific manifest resolution remains excluded with Node webpack/shared Flight scope. |

### R-104 Row 70 (correspondence)

The public Node path sends each `data` chunk to `processBinaryChunk`
(`packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:79–84`).
At the pin, `ReactFlightClient.js:6287–6335` passes a view for a byte
payload ending at the chunk boundary or a partial payload continuing into
the next chunk. Enqueue can detach its backing buffer. The same file at
5484–5511 can retain an incoming buffer for aligned typed-array payloads
and at 5877–5886 can retain the original unsigned-byte chunk. A prior live
view of that allocation therefore invalidates the exclusive-storage premise.
The same-process copy path at 6167–6169 does not supply a public Node
contract. Neither the general Node wrapper nor the admitted runtime harness
guarantees frame-aligned delivery of fresh allocations.

The landed [LLP 0259](0259-flight-paired-stream-isolation.explainer.md)
records two 156-byte producer words, 105 abstract orders and a historical
243,750-state search. That search erased buffer ownership and individual
default-read segmentation, and its executable profile is outside landed
ancestry. Historical isolated replays cover the captured words. The missing
evidence is an admitted public path enforcing isolation at the parser
callback and a paired trace of both complete default drains on that path.
The obstruction is a boundary of the checked evidence within the Flight scope. The
checked schedules for the other R-104 rows earn their own finite credit.

## Pin refresh evidence

The pre-refresh gate at `9637fcccd3b7f5898644af5338f4bc4d245b8778`
(React `f732f2ad70f3334c7631b4cf7da413b0471521ea`) and the new one at React
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0` both graded 10,629 checks with
zero unexpected, unused or drift. React 19.3.1, reconciler 0.34.0 and
scheduler 0.28.0 covered both release labels. See R-156 for the retained
Flight failures and [R-157](0327-flight-lone-surrogate.explainer.md#r-157)
for the U+FFFD difference. Of 475,981 runs over 54,241 queue words per
mode and host, main matched and each release axis added one final
publication on 382 runs. [R-158](0010-update-queue.explainer.md#r-158)
covers the identity no-op and the replacement counts.

Both gates allowed eight R-002 render-adjustment retention witnesses
(one per source, mode and host combination) and five main production
mutation witnesses (one each for surplus-read failure surplus next, late-pipe failure late pipe,
R-093 Map alias, R-093 Set alias and R-096 Blob/FormData alias).
The pre-refresh total was 13 witnesses in 13 rows. The refreshed gate
also allowed 382 R-158 generated queue witnesses per release mode and
host, adding 1,528 occurrences for 1,541 witnesses in 17 rows.

The added ReactSuspenseThrottle module reads shared feature flags.
The noop loader supplies the experimental and profiling constants.
The element and compiler checks load both JSX runtimes and compiler-runtime.
The DOM build supplies the inventory's server entry.

## Flight A–M mutant coverage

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

The targeted run passed 2 baseline configs and 51 mutants. Pairing verified
1,225 properties and the reference check verified 1,431 LLP references.
The exhaustive model suite was outside this targeted run.

## Flight N–Q mutant coverage

The audit at `e39247c3` covered 39 checker configs for 26 module basenames in
`tree/l4/flight-wire`. It resolved each existing registration to the checked
module and config in the same order as [the checker](../scripts/check.mjs),
using the explicit config first, then the primary config of the explicit
module or of the edited source.

Twelve distinct module/property pairs had no named registration. All twelve
qualified for the runner's named-invariant exemption and appeared in both the
primary and alternate configs of their respective modules. Another 46
config/property pairs already had a named registration through the other
config of the same module. Coverage here follows the runner's module/property
rule, with at least one mutant exercised against each alternate config.

Each new [registration](../tree/l4/flight-wire/flight-n-to-q.mutants.mjs)
produced the named invariant violation with everystate 0.4.7 (exit 12).
The checker selected only the listed property for each mutant.

| Config (without `.cfg`) | Property | Mutant | Distinct states at violation |
| --- | --- | --- | ---: |
| FlightOrderedCompletion | Framed | `ordered-completion-premature-frame` | 41 |
| FlightOrderedCompletion | ProducerOrder | `ordered-completion-reorders-inline` | 17 |
| FlightOrderedCompletion | Writers | `ordered-completion-ignores-writer-debt` | 19 |
| FlightOrderedCompletion | StreamPrefix | `ordered-completion-bypasses-predecessor` | 205 |
| FlightOrderedCompletion | Slots | `ordered-completion-reuses-first-slot` | 584 |
| FlightOrderedTerminal | StreamPrefix | `ordered-terminal-skips-predecessor` | 131 |
| FlightOrderedTerminal.alt | IteratorSlots | `ordered-terminal-settles-unready-result` | 1044 |
| FlightOrdinaryIdentity | ContentOracle | `ordinary-identity-drops-result-content` | 29 |
| FlightOrdinaryIdentity | RoleBinding | `ordinary-identity-rebinds-roles` | 13 |
| FlightOrdinaryIdentity | OrdinaryEnabled | `ordinary-identity-blocks-root-after-reservation` | 5 |
| FlightQuiescentRender.alt | FinalTree | `quiescent-render-fixes-arity` | 5121 |
| FlightQuiescentRender | SameTree | `quiescent-render-retains-reveal-order` | 1234 |

All eight clean models and seven existing mutants selected by this focused
run also passed. The registration audit found zero uncovered module/property
pairs in the partition after the additions.

## Flight R–Z mutant coverage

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

### Existing coverage across configurations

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

The offline, lock-matched run selected the 16 primary and alternate
configurations for the nine affected modules. All 16 clean models passed and
all 35 selected mutants were caught by their registered properties, including
the eight existing mutants for those modules. The partial check also validated
declarations workspace-wide. The exhaustive suite was outside this run.

## Flight audit controls

The source correspondence sweep starts at `f2e3c58a` and covers the four Flight rounds.

| Round | Gap found and checked correction | Remaining scope |
| --- | --- | --- |
| 1 · Server | Added slot-quantified reservation and abort frames, an append-only delivery check, and three named faults. Requiring the public `Offer` relation on visible work replay steps rejects an unregistered prepared value. [Server evidence](0091-flight-server.explainer.md#server-replay-evidence) | General cutoffs, nested references, callback correspondence and drain liveness still need evidence. |
| 2 · Client | Quantified offer availability and received-row retention over slots and rows. Replay now checks checkpoint labels against their events and confirms readable EOF. Named faults and replay controls exercise those boundaries. [Client evidence](0092-flight-client.explainer.md#corrective-client-runs) | The checks use finite slot, fragment and event bounds. Development idle initialization remains outside the fixture schedules. |
| 3 · Wire | Reviewed all 35 producer and observed-role rows and 78 iterator cells. Added a per-registration check that native notification consumes its own J2 job and a mutant that substitutes allocation identity for rendered labels. Corrected evidence grades and the failure tally. [Wire sweep](0093-flight-wire.explainer.md#flight-verification-runs) | The new properties cover bounded abstract schedules. Broader source and host correspondence still need evidence. Optional decoded convergence read-syntax lifts remain frozen. |
| 4 · Actions and replies | Paired the result replay with finite receipt, EOF, ordered projection and service properties. Made reply permanence and multipart content explicit in the models. Corrected the distinction between form destination preservation and state matching. [Action evidence](0294-flight-ordinary-reply.explainer.md#action-correspondence) | The result model abstracts bytes as offsets. See [R-231](0408-dom-forms.explainer.md#r-231) for public Node forms. There is no cutoff. |

The refinement shares the artifact provenance checks between the Action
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
scope. All-order coverage remains unmet, and Row 70 earns no positive runtime credit under R-100.

The registration inventory found 84 module/property pairs without a
named mutant. Everystate caught all 84 additions on the intended checks.
The integrated inventory covers 842 distinct configured model/property
pairs with no registration gaps. The three generated replay configs
retain their nine named negative replay variants.

- [Wire A–M](0090-flight.explainer.md#flight-am-mutant-coverage), 42 additions
- [Wire N–Q](0090-flight.explainer.md#flight-nq-mutant-coverage), 12 additions
- [Wire R–Z](0090-flight.explainer.md#flight-rz-mutant-coverage), 27 additions
- [Lifecycle and replay](0108-flight-lifecycle.explainer.md#lifecycle-controls), three lifecycle additions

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

## Wire schedule obligations

The audited bounds define the checked Flight scope. Coverage of all legal arrival orders remains open,
as stated in [LLP 0090](0090-flight.explainer.md).
There is no qualified pass. Decoded convergence and [R-088](0112-flight-ordinary-end-to-end.explainer.md#r-088) are unchanged.

### Quantified coverage

Fix any in-scope authored input and outcomes, and fix the Node webpack binding and
mode. Let S be its protocol-legal schedules. A schedule includes the
producer's legal publication choices, delivery of each generated channel
word in order, and legal demand and service steps. Slicing a word does not
permute its bytes. Different publication orders can give different words.
A logical row replay is not evidence that a producer can emit its order.
Use only the partial orders and interleavings justified for the particular
interface. In particular, legality does not mean that all permutations of
distinct IDs are legal. It is also not defined by whether a run succeeds
or fits the proposed source correspondence below.

The convergence obligation is for every pair in S with completed decoded
observations, including pairs with different generated words. It compares
the whole designated observation, including observed identity relations
and terminal observations, not times of publication. Under post-rejection service it includes
all serviced consumer `next()` outcomes, including beyond each reader’s
first rejection and on late calls into retained slots. The [audited
rejecting X pair](0093-flight-wire.explainer.md#post-rejection-service-rejecting-repeatable-iterable)
fails this requirement. This is separate from
proving completion when owed service is provided and from comparing to the
authored input under the existing round-trip projections.

To compare two schedules, establish that both refine the same
certificate instance. The full schedule set S can include other pairs. To extend to all of S, establish the producer correspondence and
refinement for every member of S, or cover remaining pairs by other proofs
or a justified finite reduction. Results for two fragments with different
certificates do not establish agreement on their union.

### Cutoff argument reduction test

A finite check of a slice represents all sizes only if it preserves the
violation in question. For convergence, every violating legal completing
pair must map to a pair checked at the bound with the same shared input
constraints, legality, completion and an observable difference. For a
progress claim the reduction must separately preserve a fair failure to
complete. A finite alphabet or a check that removes an explorer budget is
not such an argument.

The abstract certified prefix step motivates this candidate local reduction. Given the inductive invariant, stutter and grants leave
the prefix intact, regardless of the grant batch size. At a proposed
publish, first ask whether a next ordinal exists. If not, no append is
permitted. If it exists but is not ready, no append is permitted either.
Otherwise the appended entry is the fixed next certificate entry. The
next owner is either an item, which extends the proper prefix, or the
terminal, which produces the full log. The case analysis illustrates the empty-prefix, item-append and
terminal-append shapes. Its extension to arbitrary prefix lengths,
the concrete refinement and drain remains open. The fixed-graph
normal-form explanation likewise leaves arbitrary graph depth open.

Another possible reduction would connect legal orders by adjacent swaps.
For the linear extensions of one fixed finite partial order, one can
move the first event of the target extension leftwards past incomparable
events, then repeat on the remaining suffix. Predecessors of that target
event must already be fixed, and a successor could not stand before it
in a legal extension. This is a candidate connectivity argument for that schedule
family. A convergence proof by this route still needs every swap to
preserve both legality and observations in context, including remaining
service, and a correspondence between compared words. There is no such
round-wide argument here. For example, treating two occurrences as
interchangeable merely because their payloads agree forgets their distinct
owners. Treating all IDs as symmetric does not preserve dependency shape,
shared identity, or terminal roles. Bounds on cyclic fixture size,
successor count or demand positions therefore remain regression coverage.
No stabilization theorem for those dimensions is established.

### Independent byte and sequence obligations

<a id="independent-abstract-obligation-discharged"></a>

A byte observer can be composed with the sequence view at a disjoint
interface. Fix an independently certified finite byte sequence B and
expose bytes in order. Require each successful positive read to return
exactly the next unconsumed slice, of a length allowed by that read,
and advance a single consumed offset. Zero-length observations do not
advance the offset. A successful completed drain observes done after
consuming all of B. Induction on reads motivates a proposed invariant equating the
concatenated slices with the prefix of B at the consumed offset. That
invariant would compare the bytes of completed drains, including for
empty B, while retaining the boundary distinction in R-089. The
general transfer to concrete drains remains open.

If each joint step projects to certified sequence steps and these byte
observer steps or to stutters, the product of their prefix invariants
is the proposed invariant for the joint schedule. Its general scope
remains open. Require
joint completion to include both local completion predicates. This
would establish agreement of the projected pair. The full comparison still needs to account for
other state or cross-component identities. It does not assume independent
scheduling. [LLP 0104](0104-flight-byte-object-product.explainer.md)
instantiates this product for one authored family on a single main
response. The family argument describes a common certificate even when the
generated words differ. Response close supplies neither component's
service, and this is not an independent sideband close theorem.

### Round-wide obligation ledger

The [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix) maps the producer
and observation roles to their separate delivery, readiness and
completion arguments. It records the shared ordinary installation,
retention and service argument and its limits at the framing and
shared-error abort boundaries. Its
[iterator family ledger](0093-flight-wire.explainer.md#iterator-family-ledger)
separates source explanations, model-only theorems, finite checks, counted
FAILs and open cells for LLP 0126, LLP 0130 and the iterator
families of LLPs 0136–0154, surplus calls included. It
neither changes the pair quantifier nor supplies a new cutoff.

The sequence bridge has SHA256SUMS digest
`2a9e8e0a17cf8fb73a697d9bc4237bd01cc6f404dd908e7fdc79a3ddbf148b52`.
The separate decoded convergence run has recorded digest
`dc4022560ea60bd19bacce76db6eaf2ae65bd0b0836ba198986d86bfc8463138`.
Its manifest remains unlocated. Neither supplies a round-wide cutoff.
