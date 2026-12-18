# Renderer composition for the three direct-text yield returns

**Type:** Explainer
**Status:** Active
**Systems:** Flight Node client, React DOM positional renderer

## Intent and status

Apply the actual-registration transfer of LLP 0254 to the exact five-call
profiles in LLPs 0145 B9, 0147 B9 and 0148 B12. Each uses one reader,
the two DNS hints, the nonempty and empty direct-text yields, and one
of the three outlined returns. Compare stable primary trees for a fixed
capture under the submission service in B4. B5 gives the corresponding
transfer for the four LLP 0155 B18 record-yield return profiles.

## Behaviour

### B1: Project regular dispatch at the callback boundary

Prose-only. Use the literal words and cuts of LLP 0145 B10. The authored
hints precede the stream start and have no effect on regular dispatch.
For the legal hint-erased re-split with a hint after the empty header,
the successor ID byte supplies lookahead in the corresponding callback
(LLP 0162 B13 ST). A callback without regular dispatch stutters on the
row prefix. The empty header ends at offset 4193 in the authored words.
Offset 4194 dispatches the empty item and the same byte starts the writer
ID or, for long text, the definition ID.

Advance by each callback's completed regular group. In a coalesced
callback, synchronous root-grant calls and submission project to regular
prefix two, with no intervening React job. The model also admits abstract
prefix cuts that need not coincide with actual Node callbacks.

### B2: Carry terminal and surplus routes through capture

TLA tree/l4/flight-wire/FlightDemandRender.tla#ReturnRoutes

The first two cells become readable at their actual item dispatch.
For the third cell, the optional ID 3 definition is fulfilled before
the ID 2 writer, and ID 2 is present before C. The writer alone leaves
the third cell pending. C installs the terminal result recipe and sets
the close latch. Initialization reads ID 2 and, for long text, initializes
the writer against the already fulfilled ID 3. It needs no further bytes.
No captured position designates either definition directly.

Calls four and five before C reserve distinct cells. C fills them with
undefined surplus recipes without reading ID 2 or 3. An attached list
causes initialization during fill. Without a list the recipe can first
initialize when React calls its then. Calls after C get distinct initialized
results on the fast path. Preserve both routes through EOF, including
their different own-value-key forms (LLP 0145 B4). An uncaptured call
keeps its controller obligation and adds no React observation. All calls
are zero-argument and fixed in ordinal order independently of outcomes.

### B3: Carry each actual registration to stable primary commit

Prose-only. Fix an occurrence of an actual React resolve registration
on a captured position. LLP 0162 B3 and LLP 0160 B3–B4 give the callback
and its exact delivery. Pending noop, onResolution and native settle
registrations are traversed at the position's fill, including during
the close loop. A ready recipe can deliver inside then. A fulfilled
use reads the value directly. Each grant receives the site's exact
result object once. Other returning registrations preserve the selected
entry and can be projected away. onResolution schedules work. Native
settle moves ping or retry to a later promise job. The write inventory
of LLP 0162 B4 and the EOF argument of B13 preserve the granted value.

One default root renders one Suspense sibling per captured position.
Each primary uses its own chunk and reads done and its declared text,
scalar, or the record's leaf. Surplus uses literal text. LLP 0162 B5–B7
gives the ordered visible tree under its render service. Piecemeal reads
and reveals project to one final read and commit because ready results
are stable. A queued reaction can run after another attempt has already
committed the primary. The model owes delivery for registrations that
occur. It requires neither a registration nor a fallback to occur.

### B4: Fix capture and service before comparing schedules

- TLA tree/l4/flight-wire/FlightDemandRender.tla#SubmissionOrder
- TLA tree/l4/flight-wire/FlightDemandRender.tla#StableSubmission
- TLA tree/l4/flight-wire/FlightDemandRender.tla#ExcludeMixedSubmission

Under LLP 0162 B1 and B13, one synchronous f0 registered
before receipt can capture all five calls and submit at the root row.
Both surplus calls are reserved. Using the fixed capture and later demand
boundary of B18, f0 can capture the first four and submit there, with a
fifth call in an explicitly serviced host continuation after EOF.
Existing RS covers the four-position renderer. The EOF-triggered call
uses the demand premise of this program. The fifth is fast and uncaptured. These policies yield five and four
primaries respectively.
Compare schedules with the same capture. Even in a callback containing
the root and C, f0 returns before the parser dispatches C.

The host may instead complete the full immutable list and submit it once
in a serviced continuation. In this bound the continuation can run
before C, after the C loop, or after ordinary EOF. It captures positions
by call ordinal, with the original chunk at every position, and submits
only after the list exists. It preserves the fixed read syntax of
LLP 0162 B2 and B5. Under the pinned React renderer, waiting until the
C loop or EOF permits initialized fast-path extras and reserved recipes
in the same render. The latter initialize on demand if they have yet to
be read. Actual resolve registration and delivery follow B3. The
host's service for this one submission extends the invocation point of
RS item 1 for these profiles. RS item 2 supplies eventual successful
primary render and commit. The records of the submission cut and
ordinal order are fixed once submitted. The positive profiles leave `WitnessMixed` false.
Enabling it excludes an outlined host commit for a submission made
after EOF whose reserved set is exactly the first surplus ordinal.
The expected violation witnesses that commit and reservation.

### B5: Carry the four B18 record-yield programs

Prose-only. Use the four exact LLP 0155 B18 programs and the regular
dispatch prefix of LLP 0155 B19. The first position reads the yielded
record's leaf after definition 2 and its item row. For the terminal,
definition 4, when present, precedes writer 3. The C row makes the
terminal and reserved extras readable. The writer alone supplies no
terminal or surplus wake. The terminal reads the scalar, record leaf,
or text according to its profile. The extra positions use the same
literal branch as B3. In the four-position mixed case the third call
reserves its cell before C and the fourth takes the fast path after C
or EOF. The three-position root capture treats the fourth call as an
uncaptured controller obligation. Apply B2–B4 with these ordinals and
the B18 route and service premises. React's registrations in this
transfer are the actual registrations of B3. The separate B18 resolve
witnesses establish the controller result and writer ownership.

## Boundary contract

Use the pinned webpack Node production client and the exact programs,
receipt and ordinary EOF of the [shared controller bound](0145-flight-iterator-scalar-return.explainer.md#finite-verification-finite-ruling-for-llps-0145-0147-and-0148).
For B5 use the [B18 controller bound](0152-flight-iterator-record-yields-scalar-return.explainer.md#checked-bound-ruling-for-llps-01520154).
Use the hint dispatcher, stable receipt and re-split premises of
LLP 0162 B13 and the read, write, job and container sample premises of
LLP 0162 B1–B8. Later host demand and submission use B4.

## Sources

LLP 0145 B4 and B6, LLP 0147 B4 and B6, LLP 0148 B5 and B7–B8,
LLP 0155 B2–B7, LLP 0160 B2–B4 and LLP 0162 B1–B9, B13 and B16–B18.

## Invariants

`ReturnRoutes` checks the empty-item dispatch landmark for direct-text
words, selected row tags and IDs at fixed landmarks, the set of reserved
surplus ordinals and pending status before C. The row sequence is
authored by the two slice models. Payload resolution and the distinct
own-value-key forms of the surplus routes are source and replay
observations. The final reads and commit of LLP 0254 B3 range over the
captured positions. LLP 0254 B2 tracks ordinal tokens for all calls and
a selected registration at a captured position.

## Model

[FlightDemandRender](../tree/l4/flight-wire/FlightDemandRender.tla)
uses the regular landmarks from FlightTextYieldSlices and tracks all
five calls and one arbitrary registration at a captured ordinal. B5 uses the landmarks
from FlightRecordYieldSlices and four calls.
The host policy admits demand across close and submission when all five
positions exist. The two root policies submit before later rows.
The four-position policy owes its fifth call after EOF. Readability
tokens abstract recipe initialization. The source explanation carries object
identity and distinct registrations.

## Rulings

The shared LLPs 0145/0147/0148 Composition cell closes for the
three bounded profiles under B4. The four full-list B18 programs have
the compatible transfer in B5 under the same service. This closes the
three LLP 0152–0154 composition cells at those profiles under
[R-095](0093-flight-wire.explainer.md#r-095). For each, the
comparison fixes the capture size and read syntax. A prefix root capture
has its own observation. The source argument carries each actual
registration. The replay observes wake paths and DOM service at the
checked cuts.

## Verification and completion

[demand-render implementation](../scripts/flight/iterators/demand-render.sh)
runs the finite checks with everystate 0.4.7. The alternate config
selects only `scalar`. Use `pnpm flight demand-render` with the
lock-matched worktree, a new report directory and
`--text-yield-returns` or `--record-yield-returns` for the two bounds.
All seven graphs exhausted. Each profile reaches the mixed-route
post-EOF submission witness. The reordered-submission fault runs
on the last profile of each mode (`text` and `b18-text`) and violates
`SubmissionOrder`. In archive `9637fccc` invoke
`pnpm exec sh scripts/check-flight-demand-render.sh` with the same
arguments. For the pinned source runs use the replay from that archive
with its matched runtime artifacts as in LLP 0254.

The [pinned renderer replay](../conformance/flight/flight-demand-render/replay.mjs)
passed 108 direct-text and 72 record-yield cases. The nine policies
cover full and prefix root capture, intermediate demand, pending
terminal after the writer, all-fast demand at C and after EOF,
mixed reserved and fast demand at C and across EOF, and coalesced root
receipt. The direct-text runs cover authored prefix hints, their
erasure, and the relocated empty-header successor pair. The record-yield
runs cover the authored prefix hint and its erasure.

The harness supplies the original frozen list of distinct chunks to the
unchanged positional renderer. It checks the creation status and
own-value-key form for reserved and fast extras. V8 coverage observes
actual wake registration before fill, native settle during C, and ping
or retry outside the Flight write. Ready submissions commit without a
new renderer wake registration in the tested schedules. The harness
checks exact regular dispatch and stable result and primary node identities
across the post-commit sample. It installs no application iterator
listener. V8 counts identify paths and cuts. B3 explains the per-entry projection beyond the selected model
registration and the sampled runtime paths. The general correspondence
remains open.
