# Store composition pilot

**Type:** Explainer
**Status:** Active
**Systems:** Hydration ownership, StrictMode replay, store publication and commit windows

## Intent and status

The pair keys are listed in the
[assessment](0459-composition-assessment.guide.md) and
[directional inventory](composition/pairs.tsv). The claims below apply to
the stated callers and observations. A caller using React must separately
establish the read, write, listener and commit mapping on the same execution.
The rules for [joint profiles and exact matching](0458-joint-profiles.guide.md) retain their existing scope.

| Pair | Discharge | Claim |
| --- | --- | --- |
| HN | argument | An isolated text leaf uses the same measured first reading for shell matching and the hydration observation. The three branch derivations and the listener ownership witness are in B1. |
| KN | joint | StoreReplay#RefreshHandoff, StoreReplay#ReplayObservations and StoreReplay#ListenerOwnership connect the measured write while the left listener is absent to the refresh request, seen mount and actual replacement edges. |
| KO | joint | StoreReplay#ReplayBatch and StoreReplay#ReplayPublications bind the next ordinal and both actual reader slots to the replay write. A coherent stale pair fails StoreReplay#ReplayBatch. |
| NO | joint | StoreCut#SampledAndReviewed, StoreCut#PublicationFresh and StoreCut#BatchOnMutation bind the two registered reads through review and any blocking reread to the coherent publication at the next ordinal. |
| NR | joint | StoreCut#PublicationFresh and StoreCut#RootSteps bind the same final cut to the two ordered root store reads and the supplied root receipt. |
| OR | argument | Project the root frame's ordered storeReads into the batch at the same ordinal. Reverse acceptance also needs an authentic two-slot inventory and eligible root metadata. Both width controls preserve BatchOnMutation and violate RootSteps. |
| OW | joint | StoreCut#BatchOnMutation checks consecutive coherent batch publication on the same screen assignment as RenderCommit Mutation, with the other commit turns preserving the batch. |

## Boundary contract

| Caller | Shared observations and writers | Input provenance and interference |
| --- | --- | --- |
| HydrationOwnership | One region owns the retained or replaced shell. The store reading supplies the text observation and its settled word. Subscription tracks the committed client attempt. | Supply the emitted text, an independent first successful hydration reading and the live client reading. Server and client stores are isolated. Only this leaf's branch and owned registrations may change during the handoff. |
| StoreReplay | The store owns `version`. The left reader's installed snapshot and listener log enter the K mount and N refresh. Both slots in `samples` enter the same O `batch`. The left slot supplies both K publication values. | Development, a strict root, a selected left component and one distinct write during the cleanup gap. Supply a genuine getter for each slot with stable equality tokens. The right subscription may remain attached, with any resulting publication coalesced into the common follow-up. |
| StoreCut | The store owns `version`. Two ordered samples belong to one attempt. RenderCommit owns `ticket` and `screen`. O's `published` is that same screen. R's `visible` is `Frame(screen)`, retaining the ID and ordered store reads. | Only the store write action changes the common source. It can interleave through the post-review state. The final gate's sampling and the interval from gate to Mutation exclude writes. Supply a completed, fixed two-position chain and one eligible root request, with an empty keyed child list. |

The store models use one token per distinguishable snapshot with a
stable meaning for the lifetime of the observed binding. StoreCut
increments a source revision and maps it injectively to a snapshot
token. StoreReplay supplies one changed token that remains current
through the follow-up. Getter failure, write-back with token reuse,
selector effects and additional publishers would need their own mapping.
Neither pilot extends the automatic audit exemptions.

## Behaviour

<a id="b1"></a>
### B1: Derive shell disposition and the realized store word

For HN, write `shell`, `first` and `live` for the emitted text, the
first hydration getter's projected text and the current live getter's
projected text. Supply successful reads and a stable text interpretation.
Use the one-leaf markup decision that compares `first` to the emitted
`shell`. In the split branch the recovery reads the unchanged live
client value. No sibling or racing producer rewrites this region in
the initial hydration and refresh word.

Start from the H initial view with one available server region, no
work and no deliveries. N's hydration word starts empty. H's
`begin` reserves that region. The markup comparison chooses the next
action independently of either contract's output predicate.

- Equal initial client reading and shell retain the server node.
  H's `reuse` stages server origin; `settle` simultaneously publishes
  that origin and marks the region ready. The store's initial
  publication is the live text and refresh leaves the word unchanged.
- A transferred server reading equals the shell with a different
  live client reading. The same H steps retain the node. The first
  store publication is the shell text. The subsequent comparison
  uses the independent live getter and appends that text. H keeps
  the settled origin and ready bit during this text update.
- A mismatched first reading comes from the client store in the
  split fixture, so `first = live`. H's `replace` stages client origin
  and `settle` publishes it with readiness. The recovered attempt
  publishes the live text once. Equal server and client local
  counters have no role in the decision.

The preconditions of `begin`, the decision and `settle` follow in
that order from the initial view and the preceding action. The resulting
retention bit and one- or two-entry word satisfy N's `Hydrated`.
H's other observations are preserved through the store-only refresh.
A separately offered H delivery is legal once ready. For a delivery
whose callback is framed from this binding, the store projection
stutters. The two checked HydrationOwnership profiles exercise the
handoff through refresh and disposal.

Subscription transfers the retained attempt's registration or installs
the recovered attempt's registration and clears the abandoned provisional
ownership. The retained path has owner 1. The split path may provision
owners 1 and 2 before committing just owner 2. A subsequent store
notification observes the committed owner, and disposal clears it.
This relies on the caller's ownership and disposal policy. H supplies
no registration identity and neither initial state needs the other
side's conclusion. [The existing ownership check](0447-store-attempt.explainer.md#b3)
and its counter-equality, skipped-refresh and abandoned-reader mutants
exercise these premises and observations.

Prose-only.

<a id="b2"></a>
### B2: Connect a replay write to the refresh, next batch and listener replacement

For KN and KO, StoreReplay assigns the source token at the write,
after the selected left cleanup and before its second setup. The
alternate preserves the right subscription during the gap. Only the gap
write may change the source token. It must choose one of the supplied
values. The installed mount snapshot stays fixed for the comparison,
even if all later observations agree on a different value. Getter
outputs are collected by position, current cache is taken from the
first installed publication, and the later refresh compares that cache
with the source. The N observation and K replay window share those
operands. Operational refresh requests the update on change. The K
mount row is constructed after refresh from the trace accumulated by
the mount read, publication, setup, cleanup and replay setup. K's
expected ordinary list has one passive callback and no layout callbacks.
The mount must report a seen store write with the installed value and
the actual mount log. At each turn, compare the trace extension with
the source at render, the published batch or the actual listener identities
before cleanup and after setup. The replacement setup must name the new
listener even if the expected callback list also names the old listener.
A hand-written effect reporting the same result cannot substitute for
the store reader. The recorded mount and refresh remain unchanged
through the update.

The next read collects both source results. The next publication
uses those actual render results and forms the update's publication
entry from its left value. Replacement supplies the update's ordinary
passive cleanup and setup log. K's expected update, including the
required value from the previous seen mount, is checked against this
history. The update must preserve both mode flags and report the full
trace and left value. O's rule checks both publication edges independently. Each
publication must carry the exact ordered pair sampled during that read,
including the initial mount. The installed cache comes from its left slot. The K
successor's value constrains the other slot only through the shared
O batch and the common getter history. The stale-pair control keeps
both values equal and the ID consecutive while losing the measured
value.

Active identities are tracked separately from reported N listener
rows. Replay removes and restores the same left subscription identity.
The follow-up atomically removes the old left identity and adds a
different one. Right ownership stays distinct. The edge checks match
the reported left before/desired identities against actual active
membership and check the corresponding removal/addition with N's
relation. An independently visible removal-to-add gap on this
replacement or a late callback from a retired registration would need
a finer protocol. The model admits at most one live registration per
identity.

TLA tree/l2/composition-store/StoreReplay.tla#RefreshHandoff
TLA tree/l2/composition-store/StoreReplay.tla#ListenerOwnership
TLA tree/l2/composition-store/StoreReplay.tla#ReplayObservations
TLA tree/l2/composition-store/StoreReplay.tla#ReplayBatch
TLA tree/l2/composition-store/StoreReplay.tla#ReplayPublications

<a id="b3"></a>
### B3: Recheck the registered reads at the final store gate

For NO and NR, StoreCut reads slot 1, then slot 2, with a yield
permitted between them. Each successful sample is registered. Review
compares the returned tokens to actual getter results. The observation
is a set of comparisons, so duplicate rows can collapse there. The
ordered sample inventory still contains both occurrences. Appending the
second sample preserves the first even if the source changed between
reads. Check the review against both recorded positions independently
of the driver's comparison set. Keep the samples and review through
layout and clear them at passive service.

A failed review takes the blocking path. An accepted review allows a
later write up to the final gate. At that gate a comparison to the
current source also takes the blocking path if either sample is stale.
The blocking path reads both getters at the gate with no write
interleaved. The fast path uses the saved samples. Mutation consumes
that ticket with the source fenced from the gate through publication.
A source change is a separate bounded increment in the read, review
or seal phase. The service turn itself cannot change the source.
These scheduling premises concern who can write and when. The
publication comparison checks the resulting two actual values against
the independent source at Mutation.

For NO, the two-slot inventory is projected intact into the next O
batch. For NR, it is projected intact into R's ordered store reads,
alongside the independent receipt and context inputs described in B4.
The checks catch incorrect review, a changed write between review and
gate, and a write admitted after sealing. The stale pair from trusting
review still satisfies O.

The [prepare-stage write probe](0464-composition-resource.explainer.md#r-408)
runs this slice with and without Suspense. The pin checks both saved
snapshots before selecting the commit. The renderer can still change
the live source in `prepareForCommit`, while the old screen remains
installed. The next mutation publishes both saved values, violating
`PublicationFresh` while satisfying O's coherence rule. Deferring the
same requested write until after that publication restores the fence
for this schedule. React's review and the caller's fence are separate
premises.

TLA tree/l2/composition-store/StoreCut.tla#SampledAndReviewed
TLA tree/l2/composition-store/StoreCut.tla#PublicationFresh

<a id="b4"></a>
### B4: Project the root publication to a coherent batch of exactly two readers

For OR, initialize both observers at ID zero with no store values.
Project each noninitial root frame to `[id |-> frame.id, values |->
frame.storeReads]`. Root Publication advances exactly once. Its
`Consistent` guard requires domain `1..2` and at most one distinct
value, hence O's nonempty sequence and pairwise equality. Request,
Layout, Passive and Paint preserve the root frame. Under this map they
stutter in O. This induction establishes the forward implication for
the direct relations without a history bound. It uses one shared
frame source, with no independent O writes on that stream.

For the synchronized reverse edge the actual inventory must supply
both ordered slots. With that inventory, O supplies coherence and the
next ID if the preceding IDs agree. The caller separately supplies the
settled phase, receipt eligibility, matching children and context,
continuity, retired-name exclusion and valid callback inputs. In
StoreCut these follow from one submitted request with an empty keyed
child list, fixed provider value zero with two context observations,
the previous receipt retained, empty attachments and retirement set,
and a fixed callback schedule. Check the combined root action on the
actual target frame. W's Begin stutters in R. W's Layout, Passive and
Paint project to the corresponding R actions.

R-397 exposes the missing reverse width premise. The
[archived counterexample](composition/tlc/Fits.log) offers a singleton
that O accepts but R cannot accept, even with the other inputs fixed
and valid. The pilot also offers three equal entries. Both width
controls satisfy O's full publication property with consecutive IDs,
and both fail the R projection. Fitting one publication or raising
an explorer bound cannot supply a second actual read or eliminate an
extra one. Padding or truncating would change the observation.

#### A caller with a fixed positive reader width

Let the caller supply a finite positive integer `n` and an ordered
inventory of distinct reader positions `1..n`, fixed for the stream.
Each completed attempt supplies one successful read occurrence for each
position. A getter may be called more than once. Select the occurrence
associated with the published sample at that position and retain its
identity and token. The read-to-publication map preserves position and
token. Other inputs to a root-shaped observation, including the context
read inventory, retain their own premises.

For an empty prefix the store batch and caller start at the same zero
ordinal. On a publication, projecting the `n` selected rows to their
tokens preserves the ordered domain `1..n`. It is nonempty. If every
selected token equals the independently observed source at publication,
then any two entries are equal by transitivity. The next ordinal and
that coherent sequence satisfy O's direct `Publish`. The caller's
nonpublication steps preserve the projected frame and stutter in O.
Induction over steps gives this projection for any history of this
caller and any finite positive `n`, with no transfer from an explorer
bound. For the reverse check, O supplies only the next ordinal and
coherence. Require `DOMAIN batch.values = 1..n` and for every position
`i`, `batch.values[i] = selected[i].token`, where `selected[i]` is
the actual recorded read for slot `i` of that attempt. Establish
freshness separately, together with the other caller metadata. Four
fresh zero reads and a coherent batch of four ones would otherwise
satisfy the inventory and coherence checks independently.

The literal R relation still requires two store positions and two
context positions. For any positive `n` distinct from two, `n` copies
of a single token at the next ordinal satisfy O and fail the literal R
store domain guard. At width two, the synchronized reverse check still
needs the other premises above. The parameterized claim concerns the
caller's store projection. It adds no public root action or guarantee.

The trace test ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `conformance/observations/store-width/trace.test.mjs`) observes
`useSyncExternalStore` in a development mutation host with the
prepared build (runtime probes disabled) on pin `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
(React reports `19.3.0`) and black-box release `19.3.1`. At widths
1, 2, 4 and 6, both versions published ordinal 1 with every slot at
zero, then a write to one notified the installed listeners, and
ordinal 2 contained one for every slot. At width four, the host rows
at the two publications matched getter event indices
`[0, 2, 4, 6]` and `[18, 20, 22, 24]` respectively, on both versions.
The independent source comes from the store write log. Each recorded
index points to the first getter call inside the corresponding hook.
At the pin, `ReactFiberHooks.js:1738–1742,1822–1826` takes the snapshot
from that call and uses the second call to check caching. For 19.3.1
the first call witnesses the same slot and token. The host observations
cannot distinguish which equal call supplied React's value. The trace
control substitutes the second getter call without changing the token and
the correspondence check rejects it. This covers mount and
one quiescent notified update. It does not establish a mapping for
concurrent render or a write after the final gate.

On each width-four runtime trace, the checker rejects altered copies
with an extra row, missing row, repeated read identity, wrong coherent
values, or reused stale mount rows. These controls alter the proposed
correspondence and fall under R-405. No React implementation
divergence was observed. The source checkout records the raw traces with this case.

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
STORE_WIDTH_EVIDENCE=1 pnpm exec vitest run conformance/observations/store-width > "$output/store-width.log"
```

TLA tree/l2/composition-store/StoreCut.tla#RootSteps

<a id="b5"></a>
### B5: Align the store batch with the commit mutation

For OW, StoreCut makes the two completed fixed-chain positions the O
reader slots in the same order. The caller allocates the next ID
when sealing the W ticket from the final store cut. W's Begin saves
that ticket. Mutation assigns the ticket to the shared screen and
replaces the callback log. O sees that assignment as its sole
publication. Read, review, write, Begin, Layout, Passive and Paint
preserve the shared screen. Paint may occur after layout while passive
work is still owed or after the window becomes idle. A skipped
generation is a legal W offer that violates O on the ensuing Mutation.

The checked chain has two positions with no deletion, an empty
mutation log, layout setup at position 2 then position 1, and passive
setup at position 1, using one slot per position and a fixed passive
debt. The caller supplies the complete log for that chain and
schedule. The root projection checks the two layout setups and the
passive setup independently of the supplied logs. W checks the callback
order for the supplied log. The StoreCut property establishes the additional O rule on W's actual
screen transitions.

TLA tree/l2/composition-store/StoreCut.tla#BatchOnMutation

<a id="b6"></a>
### B6: Service the finite histories under explicit weak fairness

For KN and KO, `WF(Write)` represents delivery of the one external
write in the enabled gap. Inside the caller, `WF(Service)` services the
mount, reconnect, comparison and linked update and replacement turns.
The current internal action is continuously enabled while it is
owed, except in the gap where the supplied write is enabled. The
script fixes the successor of every phase through replacement. The
service check requires that successor, and the observation check rejects
any additional step that skips a phase. The terminal state can stutter. The safety facts are next-operation and completed
batch constraints. Eventual completion comes from these service
premises. Omitting write supply permits a fair internal history stuck
in the gap.

For NO, NR and OW, `WF(Service)` services the prescribed sequential
work through sampling, review, sealing, mutation, layout and passive
flush. At most `LastVersion` writes can interleave, and every such
write leaves the current service turn eligible. Each completed
passive turn either ends the script or strictly increases the completed
commit count before a new attempt. `WF(Paint)` services the final
visible frame once layout has run. Earlier frames may be superseded
before paint. Omitting paint service leaves an otherwise completed
history able to stutter before final paint. No strong fairness is used.

For HN, the branch argument is safety over supplied actions.
Settling, delivery and refresh need external host and store service.
With the selected one-region attempts and explicit service of each
continuously enabled turn, the modeled script advances through its
finite sequence. No HN fairness property was checked. For OR, the
frame projection preserves safety on every step. It carries a
specific R publication to the corresponding O publication but supplies
no obligation to initiate a root publication. The finite StoreCut
caller provides that service and its layout, passive and final paint
turns under the premises above.

StoreCut checks the successor of each prescribed service turn through
both the fair action and the driver. Every actual step must also match
that progression, a write or a paint. Completion requires exactly
`MaxCommits` publications and a final matching paint. Writes remain
possible during sampling, review and sealing until the version bound. An unpainted screen in an idle or passive window
admits paint. Each check requires one successor that also satisfies
`Next`. A fairness assumption on detached service previously allowed
a one-state search after service was removed from the driver.

TLA tree/l2/composition-store/StoreCut.tla#StoreCutEnabled

TLA tree/l2/composition-store/StoreCut.tla#CutServiced
In the cleanup gap, the driver must offer each configured write value
and advance to setup. Every other nonterminal step owes a service turn
that advances the replay. Removing the write used to leave a passing
five-state prefix.

TLA tree/l2/composition-store/StoreReplay.tla#StoreReplayEnabled

TLA tree/l2/composition-store/StoreReplay.tla#ReplayServiced

## Sources

- [Hydration and readiness](0076-hydration.explainer.md),
  [external store observations](0019-external-store.explainer.md) and
  [hydration ownership and disposal](0447-store-attempt.explainer.md).
- [StrictMode replay and reader interleavings](0024-strict-mode.explainer.md#b6)
  and [paired store work](0043-external-stores.explainer.md).
- [Public root observation](0060-reconciler.explainer.md#b1) and
  [public commit window](0040-render-commit-cycle.explainer.md).
- [Composition proof rule and archived TLC width check](0459-composition-assessment.guide.md#sound-proof-rule-for-an-llp).

## Invariants

INV-CUT keeps the observed source and both published slots aligned at Mutation. TLA tree/l2/composition-store/StoreCut.tla#PublicationFresh

INV-LISTENER keeps the actual left/right owners aligned with mount, replay gap, reconnect and replacement. TLA tree/l2/composition-store/StoreReplay.tla#ListenerOwnership

## Model

The two models use the existing observation operators and
StoreWorkBoundary's sample storage and RenderCommit's commit actions.
The profiles and existential write sites are part of the caller model.
No state constraints discard overflow. The primary and alternate are
separate configurations.

| Caller and profiles | Bounds of the admitted history | Generated / distinct |
| --- | --- | ---: |
| StoreCut | One request, two reader slots, two context slots, one shared source, one changing write, two publications. | 158 / 114 |
| StoreCut.alt | Same inventory, two changing writes, three publications. | 1,000 / 652 |
| StoreReplay | Two slots, two consecutive publications, one gap write to `v1`, zero active listeners at the write. | 11 / 11 |
| StoreReplay.alt | Same shape, one gap write chosen from `v2` and `v5`, one right listener active at the write. | 17 / 17 |
| HydrationOwnership | One region, one leaf, equal, transferred and replaced shell words. | 22 / 22 |
| HydrationOwnership.alt | Same region and leaf, transferred and replaced words. | 15 / 15 |

Bound transfer follows the actual operand and trace maps.

- **HN.** The H image has one region and three operations through
  settlement. These dimensions fit both H explorers. N's shell-text
  predicate consumes one or two initial publications as a direct
  call. Its event explorer does not exercise that predicate. The
  ownership evidence is the three named fixture histories.
- **KN and KO.** The primary K explorer has one value and cannot
  exhibit a changed replay write. Its alternate has two values,
  enough to encode an initial/changed pair in each individual
  StoreReplay history. The replay alternate has three possible
  values across its two branches, and the supplied effect and
  subscription IDs come from the pilot. K's direct event relation
  accepts caller lists and tokens independently of `MaxEffects` and
  `Values`. N's alternate sizes cover the union of three source
  tokens and three subscription identities, and the relevant
  refresh and listen rows are direct predicate calls. O's work
  explorers have width two, with respectively two/three tokens and
  three/two commits. Count agreement does not give an explorer
  trace mapping for replay or listener replacement.
- **NO and NR.** Each N review set has at most two rows, over
  two/three possible snapshot tokens in the two profiles. The O work
  bound admits two slots, but its use of notification work and its
  mutation-time write fence differ. The StoreCut alternate has three
  commits and three values together. No single O work explorer has
  that tuple. Both R explorers stop after one publication, although
  the direct action can be called repeatedly. R's two context and
  two store positions are relation requirements in both profiles.
- **OR and OW.** O's direct rule accepts any nonempty coherent
  sequence. Only the common two-reader mapping can be used for the
  synchronized reverse check with R. W's direct actions have no
  exploration budget. The two-position, one-slot caller has at most
  two/three tickets under the respective StoreCut profiles. The
  standalone W work profiles have sizes two/three, slots two/one and
  attempt ceilings three/two. The pilot checks its own assembled
  turns and projections with direct calls to `Begin` and `Mutation`.

## Rulings

The unconditional reverse inference in R-397 is refuted. The conditional
OR result uses evidence for the two actual slots. The checked freshness
guarantees also require the final write fence. Applying the claim to
React or to a caller that allows reentrant writes in that interval,
additional publishers or unrelated replay writes requires additional
evidence or a separate scope ruling. B4 checks the indicated runtime
observations at fixed widths.

## R-405

MODEL-CORRECTION. Width and coherence alone cannot certify
correspondence. At width four, an extra or missing row still leaves a
nonempty coherent batch. Repeating one position preserves the width
while omitting other occurrences. Replacing every token with the same
wrong value preserves both width and equality. The trace controls also reject a second
getter identity with the same value and a stale row from the previous
publication. Check the ordered occurrences
against the recorded history and their tokens against the source at
publication. R-397 continues to rule on acceptance by literal R.

## Verification and completion

The focused test ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/contracts/composition-store.test.mjs`) checks both
configurations of each model, including the existing hydration witness.
It checks 38 negative controls. Suppressing submission service or the
mount publication fails at the initial state. The two wrong-width root
offers and both stale pairs still satisfy O. For the replay pair the test
isolates the direct O rule and separately confirms that the stronger
sampled publication rule rejects the same stale values. The registered
model runner additionally checks the existing hydration model's other
two mutants when selecting its profiles.

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only StoreCut --only StoreCut.alt --only StoreReplay --only StoreReplay.alt \
  --only HydrationOwnership --only HydrationOwnership.alt --workers 1 --timings \
  --timings-json "$output/composition-store-runs.json"
```

Source checkout only.

```sh
pnpm exec vitest run test/contracts/composition-store.test.mjs
```

The timing report distinguishes four store profiles and two reused
HydrationOwnership profiles. Each negative control names the profile
it mutates.
