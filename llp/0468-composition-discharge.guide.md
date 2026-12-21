# Pair composition and publication cuts

**Type:** Guide
**Status:** Active
**Systems:** Conditional contract composition

## What a row establishes

A pair ID in the [assessment](0459-composition-assessment.guide.md) selects **both**
rows in its contract key, both residual input columns of the
[matrix](composition/pairs.tsv), and the bridge in its disposition below
or in the cited family. A row proves safety for that caller. It gives no
automatic exemption to someone importing those two modules. The [public audit](0458-joint-profiles.guide.md) checks exact groups including the selector adapter, private steps and scoped directional bindings.

The [projection checks](0480-composition-proofs.explainer.md) enforce the
structural obligations shared by these rows. Assign ports in pair order.
The 47 separate rows have no publishing members. All other rows use
both ports as members, with zero writers for the 12 host observations,
one named writer for the 49 single-writer installations and two for the
24 atomic dual installations. Use the matrix writer column in every case.
The gate checks this partition against the rows and runs both profiles.
The typed payload, independent inputs, stuttering and progress conditions
below still have to hold for a use of this construction.

## Independent projections

Use a private copy of every mutable variable, external input stream and
configuration for each endpoint. Bind the two to separate owners, or prove
that neither can affect the other's observations. In particular, keep
tokens in separate namespaces. Even on the same root, an instruction to run
a callback, a getter changing between samples, an alias to a ref, an update
enqueued by cleanup, or a scheduler decision that changes the selected work
must be included in the affected projection. Reject this construction if
such an edge crosses the proposed partition. Immutable constants can be
copied. The D rows give the two observations to separate. No edge between
them is inferred from an indexed witness. For instance IL does not order an
attach against a layout and EP does not pass a finished render to an effect.

Take the two initial states independently. A pure relation has empty state
and is evaluated only on its own input. A local action writes only its own
variables and consumes only its own input. It preserves the other invariant
and input cursor by equality. If two actions coincide, their disjoint reads
and writes make either serialization give the same result. Induction on
prefix length therefore projects every finite prefix onto two legal prefixes
with stutters. In each direction this proves the whole interference premise.
All the local value, identity, ordering and provenance assumptions in the
assessment still have to be met by the two callers independently. For D
there is no production of inputs across the boundary, even at unequal
bounds. A length or state cap applies to each projected prefix separately.

For every D row, try a left-only step that also consumes the next
right input while leaving the right contract variables unchanged.
Its right projection increments the input cursor. It is neither a
stutter on the extended right state nor a right-labelled consumption
and is rejected. Repeat with left and right exchanged. This tests
the frame even for a predicate with no mutable contract variables.

## One publication on a root

For the 61 nonpilot rows marked F and for the 24 nonpilot P rows whose only shared field is
frame, use the following caller. The property is that **both observations
belong to the same single publication and obey their local safety rules**.
The observation is a logical cut. It need not be a physical instant during
which React runs all layout callbacks.

Use an **offline replay** of an immutable, ordered host record. A cut
below is an action in the replay. Record the actual mutation ordinal,
samples and callback positions at the time they occur. No live operation
may consult a future callback. Before replay, associate later evidence
with its original ticket. For each observed prefix, replay only through
the longest consecutive prefix of tickets for which all required evidence
is complete. Buffer the oldest incomplete operation and everything after
it. Pending evidence contributes no success, failure or progress claim.
Appending evidence can extend the replay but cannot rewrite its completed
prefix. A malformed completed operation fails its predicate.

Replay intervening events in their original local order. For K, fold
Offer over **all** complete operations, selected or otherwise, exactly
once each, at their own publication markers. Check Follows against the
previous offer, including its window. Keep later callback records as
evidence within their operation, without issuing another offer. For N,
associate all positions of the finished Hydrated word with their own
actual ordinals. Check that entire word once, then select by position.
A two-commit word blocks replay at its first position until the second
is recorded. Intervening unrelated actions keep their original positions.
Use successful server and live getters on one text leaf outside Suspense.
In NS, observe S on a separate boundary on the same root. A suspended
N leaf or a K callback that changes the other slice fails this mapping.

The recorder closes each interval from its own event stream **before**
evaluating any contract. Require a lossless, ordered source with owner
and operation IDs and an end marker after all producers have delivered
through that point. Count every owned event exactly once. Gaps, reordered
ordinals or a late insertion into a closed interval invalidate the record.
Neither a matching prefix nor silence certifies the end. In particular:

- For [N](0019-external-store.explainer.md#b6), start at hydration of the
  server text, stop immediately before the first recorded notification
  and retain every commit of the observed leaf in between, including
  repeats. Require the notification boundary in this replay. If a
  retained shell differs from live, the two-token word is still pending
  until that boundary. An extra live commit before notification makes
  the word length three and fails Hydrated, including in NS.
- For [K](0024-strict-mode.explainer.md#b5), require the completed host
  operation with its full ordinary and development replay callbacks.
  Record the actual subscription gap, all writes and the value and
  reader outcome at second setup. Use NoWindow only in the absence of
  a qualifying change. A missed write for a store reader fails
  WindowAgrees. A seen change from 1 to 2 followed by an update to 1
  fails Follows even when the next operation was unselected. With no
  next operation the follow obligation remains outstanding.

1. Allocate a fresh, immutable root ticket on selection of a completed
   publication. Give each endpoint a private slice of that ticket's
   evidence, including its actual before state. Keep attempts, cancelled
   work and the preceding publication distinct. A read-only observer uses
   the ticket of its measured event. When both are readers the host supplies
   the event. Do not manufacture it from equal results or local counters.
2. Run private preparation steps in order. In particular, reserve the
   inputs at the points in the table. Buffer a completed log when a
   predicate observes later callbacks. Charge it to its original ticket.
   The host must serialize the two observable snapshots against other
   publications and validate any speculative input that can change before
   the cut. It may discard a reservation before exposing either result.
3. At the cut evaluate both local actions on their own pre-states and
   frozen arguments. Install both deltas in **one** replay step and append a
   single tuple (ticket, left observation, right observation) to the log.
   Neither endpoint allocates a second host event. Private completions
   retain their ticket. No publication from this root may split the cut.
   Steps for unselected tickets keep their real local transitions where
   applicable, with a stutter only on a side that sees no event. Exclude a
   prefix with an unmatched selected event, a duplicated ticket or a
   cross-slice dependency. Recheck interference after adding any adapter.
4. For a sequence, select strictly increasing matching positions in the
   two local histories. Keep every intervening local step, including debt
   repayment, retired names, acknowledged work and previous offers.
   Never reset an endpoint to make a match. For a single-cut row only the
   selected occurrence is promised.

**Proof.** Initially the log is empty. Away from a match the independent
step proof applies, preserving the selected log. At a match, each enabled
local action has a successor on its slice. The other delta cannot falsify
its guard, consume its input or change its result, so the union of the
successors exists. Projecting the step gives precisely those successors.
The only writer of the log appends once, by construction. Its two
projections append in the same order, so their selected counts and tickets
agree by induction, including when both actions write and even when the
observed values repeat. The host supplies an indivisible publication record and ownership.
The equality of histories follows from that mechanism. There is no
premise that either endpoint already proves the other's conclusion.
Allowing a visible first half would give unequal selected counts after
one step. Allowing a second allocator would admit distinct tickets at
equal counts. Neither behavior is covered.

**Bounds.** The only transmitted quantity is presence at this position
(zero or one). Local IDs are retained or obtained by local successor,
never cast to the other endpoint's ID. For example, with GH, one region
settlement advances G once even after three private hydration steps. With
FQ, a fold over many submissions corresponds to one Publish, and Finish
does not acknowledge another update. With IJ, Begin consumes a commit
budget, Mutate pairs with Publish and Layout consumes no new context
frame. Two writers thus need an order argument even though neither
multiplies the other's input. The induction is on the operator relations.
To use a finite check, keep **each** slice, including its preparation and
completion, inside its own [listed profile](composition/pairs.tsv) and
its actual reachable input alphabet. Count bounded sequence generation submissions, adjustments,
roots, slots and lanes locally. Use only profiles that
exercise the selected operator. In particular the N smoke profiles
omit Hydrated. The [all](../tree/l0/external-store/ServerSnapshot.cfg)
and [edge](../tree/l0/external-store/ServerSnapshot.alt.cfg) ServerSnapshot
fixtures give evidence for their tested hydration words. Those fixtures
still need the ticket and interference argument to compose. A replay
outside either profile cannot
borrow the larger bound. The construction gives no cutoff for payloads,
no transfer from a smoke run to arbitrary histories and no bound on an
unrelated scheduler.

**Progress.** All rows here concern finite bad prefixes. Matching can
block. Weak fairness on a local action does not force an intermittently
available partner, and fairness on a union need not service either member.
For a progress use, prove nonblocking preparation and joint enabledness,
project each required fair step or show a decreasing delay, and supply
arrival, cancellation, clock, delivery, readiness and settlement conditions
for the chosen profile. Apply conditional progress and weak fairness
per action. Weak fairness is the host and scheduler default. Strong fairness
requires the named recurring obligation. No progress conclusion is used to
enable its own premise. For three or more endpoints, repeat the write and
alias check over **all** slices and use one ticket allocator. Three
pairwise matches on different positions do not suffice.

## Endpoint map and first-occurrence witnesses

The [contract key and footprints](0459-composition-assessment.guide.md#pair-key)
supply source locations, fields, explorer limits and local assumptions.
These examples exhibit compatible first cuts at the operator level.
Combine the indicated preparations and private completions by the proof
above. They do not assert that a particular React test produced the pair.

| ID | Selected observation, preparation and private steps | Example |
| --- | --- | --- |
| A | Display on the actual enclosing mode path at publication. Changes in retained state require separate inputs. | One visible mode, shown true. |
| B | Fault's one output frame with its actual ancestor path and report. Exclude failed attempts. | One handles entry, fallback and caught at position one. |
| C | Offer the ordered visible list with its adjacent before list and exact began and ended sets. | Empty to one unique description with a fresh token. |
| E | Charge Mount, Update or Unmount and its layout list to this commit. Place precedes Mount. Passive discharges that cycle separately. | Place one layout slot, Mount with fixed deps, then Passive. |
| F | Publish the actual next target from settled. Finish at layout before the next Publish. | From clear publish a host and finish holding it. |
| G | Publish the next consistent fixed-owner provider frame. | ID one, provider and reader at index one with equal values. |
| H | Only settle changes published. Count begin, reuse or replace, and settle separately. Delivery is private. | One initially unready region, begin, reuse, settle. |
| I | Mutate after Begin on the completed tree. Layout and any required Flush precede reuse. | One allowed node, no passive debt. |
| J | Publish after Place with fixed parent and context maps. | One provider above a consumer of the same context, remaining roles plain. |
| K | Use the sole publish marker of a completed ordered trace, with actual flags, prior window and required follow-up. | Ordinary mount, no effects, NoWindow, one render and one publication. |
| N | Index one actual commit in Hydrated's ordered text word. Preserve both positions if server and live differ on retention. | Equal shell and successful first and live reads, one retained text commit. |
| O | Publish a nonempty coherent batch at the next local ID. | ID one, two equal readings. |
| Q | Publish the ordered fold at the frozen boundary. Submit, Calculate and AcknowledgeNoops alone consume no cut. | Submit ID one with empty preparations, select its class below boundary two without adjustments. |
| R | Publication on a settled root with its request prefix. Keep Layout, Passive and Paint distinct. | ID one, empty applied set and children, context zero, two zero context and two equal store readings, no callbacks. |
| S | ShowContent for a ready identity or ShowFallback for the selected view. Waiting alone has no marker. | Empty to ready content with one identity. |
| T | Sample Pending on the actual visible pending indication. Scope and action start are private. | One started and unfinished participant, shown. |
| U | Select a Dispatch batch with frames equal to one, excluding zero-frame bailouts. | One event action changing the stored token, one render. |
| V | Publish the next allowed view. Host supplies kind, completion and readiness separately. | Empty to ready transition content, both pending flags false. |
| W | Mutation of the ticket set by Begin. Layout, Passive and Paint do not advance the marker. | ID one, one node, empty logs, no passive debt. |

D-only endpoints are D (pure Children traversal), L (one ref machine),
M (default memo comparison) and P (render walk). Keep D's normalized paths,
L's instance, handle and cleanup debt, M's props, ref and selected work and
P's attempt, yield and completion inputs private. A one-leaf Visit,
an object Attach, identical props and ref with no work, and an uninterrupted
one-unit walk respectively witness nonempty independent projections.

## Behaviour

<a id="b1"></a>
### B1: Exercise a first publication on actual contract operators

[FirstPublication](../tree/l2/projection-kernel/FirstPublication.tla)
chooses one of the 85 frame-only pairs below. The alternate chooses every
three-element set whose three pairs are in that set of edges. The 19
endpoint instances use separate private variables. The two preparatory
steps and two completion steps stutter on endpoints with no work at that
turn. On turn two, conjoin the selected actions or pure observations
in one step. The host supplies one marker and the listed payloads.
For H, the three Offer calls increment steps from zero to three within
MaxSteps. A numeric key never substitutes for F's string host token.

Require a successor on every proper prefix, including the two completion
turns. The successor must advance the turn by one and keep the selected
cohort. At five the script stops. Check every stateful endpoint before
and after the shared step against its specified observation, including
preparation, layout and paint. An unselected endpoint keeps its initial
state. The stateless A, N, S, T and U predicates check their arguments
at the cut and carry no publication state. When Q participates, also check the actual published fold and
acknowledgement after the shared step. These obligations test that the
proposed local words can occur together. The caller does not infer their
provenance, link unmodelled callbacks or establish arbitrary triple safety.

TLA tree/l2/projection-kernel/FirstPublication.tla#CanFinish
TLA tree/l2/projection-kernel/FirstPublication.tla#EndpointCut
TLA tree/l2/projection-kernel/FirstPublication.tla#PublishedQueue

## R-417

Checked bound. The two [profiles](../conformance/projection-kernel-bound-evidence.ndjson)
exhaust 85 × 6 = 510 and 142 × 6 = 852 distinct states on everystate
0.4.13 with one worker. Each initial choice gives one state per turn
through five. All 19 endpoints occur in the pair choices. Only 18 occur
in triangles. R (ReconcilerContract) has a single neighbour, H, so its
completion turns are exercised by the primary profile alone. No bound
on other inputs or longer histories follows.
The counts were unchanged by skipping the store pair, advancing
context publication to preparation, losing the third hydration step,
omitting ref attachment or dropping either paint. The endpoint checks
reject each change. The reconciler paint control uses the pair profile
because no triple selects R.
Omitting Begin or replacing reuse with an early settle blocks completion.
Check both profiles with `react-tla check --only FirstPublication --only FirstPublication.alt --workers 1`.

## R-418

MODEL-CORRECTION in a proposed reachability control. Omitting Submit still
permitted all 510 states under CanFinish. From an empty queue, the
[contract](../public/contracts/UpdateQueueContract.tla#L53) admits
publishing an empty selection. A turn could finish without the example's
promised update. PublishedQueue now requires value one and exactly ID
one acknowledged. Omitting Submit and excluding its class independently
violate this property. Neither control reports a React failure.

## Dispositions by matrix ID

| Pair | Method | Independent observations or selected cut |
| --- | --- | --- |
| AG | argument | Pair mode display with provider frame under single-writer installation. |
| AH | argument | Pair mode display with region settlement under single-writer installation. |
| AJ | argument | Pair mode display with context publication under single-writer installation. |
| AN | argument | Pair mode display with hydrated text position under host observation. |
| AO | argument | Pair mode display with reader batch under single-writer installation. |
| AP | argument | Separate mode display from render walk. |
| AT | argument | Pair mode display with pending sample under host observation. |
| BD | argument | Separate boundary output from traversal path. |
| BG | argument | Pair boundary output with provider frame under single-writer installation. |
| BH | argument | Pair boundary output with region settlement under single-writer installation. |
| BI | argument | Pair boundary output with mutation phase under single-writer installation. |
| BJ | argument | Pair boundary output with context publication under single-writer installation. |
| BN | argument | Pair boundary output with hydrated text position under host observation. |
| BO | argument | Pair boundary output with reader batch under single-writer installation. |
| BP | argument | Separate boundary output from render walk. |
| BQ | argument | Pair boundary output with published fold under single-writer installation. |
| BW | argument | Pair boundary output with screen mutation under single-writer installation. |
| CG | argument | Pair sibling list with provider frame under single-writer installation. |
| CH | argument | Pair sibling list with region settlement under single-writer installation. |
| CI | argument | Pair sibling list with mutation phase under single-writer installation. |
| CJ | argument | Pair sibling list with context publication under single-writer installation. |
| CN | argument | Pair sibling list with hydrated text position under host observation. |
| CO | argument | Pair sibling list with reader batch under single-writer installation. |
| CP | argument | Separate sibling list from render walk. |
| CQ | argument | Pair sibling list with published fold under single-writer installation. |
| CT | argument | Pair sibling list with pending sample under host observation. |
| CW | argument | Pair sibling list with screen mutation under single-writer installation. |
| DE | argument | Separate traversal path from effect cycle. |
| DF | argument | Separate traversal path from target publication. |
| DG | argument | Separate traversal path from provider frame. |
| DH | argument | Separate traversal path from region settlement. |
| DI | argument | Separate traversal path from mutation phase. |
| DJ | argument | Separate traversal path from context publication. |
| DK | argument | Separate traversal path from operation marker. |
| DL | argument | Separate traversal path from held ref. |
| DM | argument | Separate traversal path from memo decision. |
| DN | argument | Separate traversal path from hydrated text position. |
| DO | argument | Separate traversal path from reader batch. |
| DP | argument | Separate traversal path from render walk. |
| DQ | argument | Separate traversal path from published fold. |
| DS | argument | Separate traversal path from selected view. |
| DT | argument | Separate traversal path from pending sample. |
| DU | argument | Separate traversal path from one-frame dispatch. |
| DV | argument | Separate traversal path from transition view. |
| DW | argument | Separate traversal path from screen mutation. |
| EG | argument | Pair effect cycle with provider frame under single-writer installation. |
| EH | argument | Pair effect cycle with region settlement under single-writer installation. |
| EJ | argument | Pair effect cycle with context publication under single-writer installation. |
| EN | argument | Pair effect cycle with hydrated text position under host observation. |
| EO | argument | Pair effect cycle with reader batch under single-writer installation. |
| EP | argument | Separate effect cycle from render walk. |
| EQ | argument | Pair effect cycle with published fold under single-writer installation. |
| ET | argument | Pair effect cycle with pending sample under host observation. |
| FG | argument | Pair target publication with provider frame under atomic dual installation. |
| FH | argument | Pair target publication with region settlement under atomic dual installation. |
| FJ | argument | Pair target publication with context publication under atomic dual installation. |
| FN | argument | Pair target publication with hydrated text position under single-writer installation. |
| FO | argument | Pair target publication with reader batch under atomic dual installation. |
| FP | argument | Separate target publication from render walk. |
| FQ | argument | Pair target publication with published fold under atomic dual installation. |
| FT | argument | Pair target publication with pending sample under single-writer installation. |
| GH | argument | Pair provider frame with region settlement under atomic dual installation. |
| GI | argument | Pair provider frame with mutation phase under atomic dual installation. |
| GK | argument | Pair provider frame with operation marker under single-writer installation. |
| GL | argument | Separate provider frame from held ref. |
| GM | argument | Separate provider frame from memo decision. |
| GN | argument | Pair provider frame with hydrated text position under single-writer installation. |
| GO | argument | Pair provider frame with reader batch under atomic dual installation. |
| GP | argument | Separate provider frame from render walk. |
| GQ | argument | Pair provider frame with published fold under atomic dual installation. |
| GS | argument | Pair provider frame with selected view under single-writer installation. |
| GT | argument | Pair provider frame with pending sample under single-writer installation. |
| GU | argument | Pair provider frame with one-frame dispatch under single-writer installation. |
| GV | argument | Pair provider frame with transition view under atomic dual installation. |
| HI | argument | Pair region settlement with mutation phase under atomic dual installation. |
| HJ | argument | Pair region settlement with context publication under atomic dual installation. |
| HK | argument | Pair region settlement with operation marker under single-writer installation. |
| HL | argument | Separate region settlement from held ref. |
| HM | argument | Separate region settlement from memo decision. |
| HO | argument | Pair region settlement with reader batch under atomic dual installation. |
| HP | argument | Separate region settlement from render walk. |
| HQ | argument | Pair region settlement with published fold under atomic dual installation. |
| HR | argument | Pair region settlement with root frame under atomic dual installation. |
| HS | argument | Pair region settlement with selected view under single-writer installation. |
| HT | argument | Pair region settlement with pending sample under single-writer installation. |
| HU | argument | Pair region settlement with one-frame dispatch under single-writer installation. |
| HV | argument | Pair region settlement with transition view under atomic dual installation. |
| HW | argument | Pair region settlement with screen mutation under atomic dual installation. |
| IJ | argument | Pair mutation phase with context publication under atomic dual installation. |
| IL | argument | Separate mutation phase from held ref. |
| IM | argument | Separate mutation phase from memo decision. |
| IN | argument | Pair mutation phase with hydrated text position under single-writer installation. |
| IO | argument | Pair mutation phase with reader batch under atomic dual installation. |
| IS | argument | Pair mutation phase with selected view under single-writer installation. |
| IT | argument | Pair mutation phase with pending sample under single-writer installation. |
| IV | argument | Pair mutation phase with transition view under atomic dual installation. |
| JK | argument | Pair context publication with operation marker under single-writer installation. |
| JL | argument | Separate context publication from held ref. |
| JO | argument | Pair context publication with reader batch under atomic dual installation. |
| JP | argument | Separate context publication from render walk. |
| JS | argument | Pair context publication with selected view under single-writer installation. |
| JT | argument | Pair context publication with pending sample under single-writer installation. |
| JU | argument | Pair context publication with one-frame dispatch under single-writer installation. |
| JV | argument | Pair context publication with transition view under atomic dual installation. |
| KQ | argument | Pair operation marker with published fold under single-writer installation. |
| KT | argument | Pair operation marker with pending sample under host observation. |
| LN | argument | Separate held ref from hydrated text position. |
| LO | argument | Separate held ref from reader batch. |
| LP | argument | Separate held ref from render walk. |
| LQ | argument | Separate held ref from published fold. |
| LT | argument | Separate held ref from pending sample. |
| LW | argument | Separate held ref from screen mutation. |
| MO | argument | Separate memo decision from reader batch. |
| MT | argument | Separate memo decision from pending sample. |
| MW | argument | Separate memo decision from screen mutation. |
| NP | argument | Separate hydrated text position from render walk. |
| NS | argument | Pair hydrated text position with selected view under host observation. |
| NT | argument | Pair hydrated text position with pending sample under host observation. |
| NU | argument | Pair hydrated text position with one-frame dispatch under host observation. |
| NW | argument | Pair hydrated text position with screen mutation under single-writer installation. |
| OP | argument | Separate reader batch from render walk. |
| OQ | argument | Pair reader batch with published fold under atomic dual installation. |
| OS | argument | Pair reader batch with selected view under single-writer installation. |
| OT | argument | Pair reader batch with pending sample under single-writer installation. |
| OU | argument | Pair reader batch with one-frame dispatch under single-writer installation. |
| PR | argument | Separate render walk from root frame. |
| PS | argument | Separate render walk from selected view. |
| QS | argument | Pair published fold with selected view under single-writer installation. |
| SW | argument | Pair selected view with screen mutation under single-writer installation. |
| TU | argument | Pair pending sample with one-frame dispatch under host observation. |
| TW | argument | Pair pending sample with screen mutation under single-writer installation. |
| VW | argument | Pair transition view with screen mutation under atomic dual installation. |

## R-395

MODEL-CORRECTION. In [loose](composition/tlc/loose.log)
the second state of [CommitPair](composition/tlc/CommitPair.tla) has
await-layout with the commit phase still idle. The free product admitted
[Publish](../tree/l1/effects-refs/EffectsRefsContract.tla#L7) without
[Mutate](../tree/l0/commit-phase/CommitPhaseContract.tla#L40).
Both components took legal steps or stuttered. Withdraw that product's
Aligned claim. Couple Mutate to Publish and Layout to Finish. Begin may
change the tree in before-mutation while the previous ref stays settled.
Only after layout must the new target be held. The linked checks at
one, two and four commits pass. This is a caller error in the model,
with no evidence of a React execution.

## R-396

MODEL-CORRECTION. [RevealPair](composition/tlc/RevealPair.tla)
guessed that complete entailed resource readiness. The second state of
[unready](composition/tlc/unready.log) publishes identity one and fails
Fits. [Allows](../public/contracts/SuspenseTransitionsContract.tla#L12)
constrains the completed view and flags. It never reads the resource.
[ShowContent](../public/contracts/SuspenseContract.tla#L14) requires
ready. In this witness the identity and content match, leaving the false
ready bit as the cause. Reject the inference and supply the selected
resource's ready sample. The guarded one, two and four identity checks
pass. No implementation trace was involved.

## R-397

MODEL-CORRECTION. [StorePair](composition/tlc/StorePair.tla)
attempted to lift every [coherent batch](../tree/l1/external-stores/ExternalStoresContract.tla#L7)
into a [root publication](../public/contracts/ReconcilerContract.tla#L29).
[Fits](composition/tlc/Fits.log) fails at ID one on a singleton.
The root requires two positions even with no children. Accept is tested
for enabledness, so the root never accepts a bad frame. Require the
actual two ordered readings and all remaining root inputs. The conditional
[Two](composition/tlc/Two.log) check passes for this fixture with widths
one through three. Duplicating a value cannot establish an actual second
read. The reverse projection from a root is proved in the assessment.

## Fairness control and replay

[Spec](composition/tlc/Spec.log) is a liveness failure without fairness.
An unfinished run can stutter forever. [FairSpec](composition/tlc/FairSpec.log)
adds weak fairness of the linked Next at bound two. Every nonstuttering
step then consumes a phase or starts one of finitely many commits, with
at most one flush per commit. No competing action can cycle forever in
this fixture. This is no general scheduler or React progress result.

The [archived results](composition/tlc/summary.txt) cover twelve cases.
