# Render the bounded successful Flight Blob programs after capture

**Type:** Explainer
**Status:** Active
**Systems:** production webpack Node Flight and React DOM

## Intent and status

Apply R-095 to the bounded Composition and [Q61](0003-sources-and-rulings.explainer.md#q61) cells of LLP 0158 B35
and LLP 0159 B37 at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Each program retains every returned iterator chunk and submits its
complete list once in a serviced host continuation after the root
callback. The conclusion is the stable primary container under the
existing declared reads.

## Behaviour

### B1: Carry each holder's readiness through receipt

TLA tree/l4/flight-wire/FlightBlobRender.tla#HolderReadiness

Use the two LLP 0158 B35 profiles with one whole Blob yield, one whole
Blob return, and one or two positive windows per Blob. The root grants
the reader before either Blob is needed. The yield row supplies its
recipe. The return outline can arrive before C, but only C installs
the terminal recipe. Parsing either recipe waits for the model of its
own Blob. A binary definition supplies a part, and the model consumes
the already received parts and releases the holder. Where the model
precedes the first parse, that parse can fulfill inline. The return
dependency has no edge into the close loop's surplus cells.

Use the two LLP 0159 B37 profiles with a direct root Blob, a native
Promise of a second Blob, and one X reader. The pairs of item count
and windows per Blob are (1, 2) and (2, 1). The direct Blob model
grants the eager root. The Promise holder row and its own Blob
model supply the independent result. C and the item rows can arrive
while the root is blocked. After root grant the reader uses their
retained cells. The Promise result can still wait while those
ordinals fulfill.

The model generates FIFO words by ordering the holder jobs and complete
Blob retry blocks subject to these dependencies. It receives each word
in row order. LLP 0158 B37 and LLP 0159 B39 supply the byte-to-row
boundary. At a coalesced cut, a root callback runs at its grant and
returns to the dispatcher. A React job or independent host continuation
runs outside the write. This correspondence uses the actual regular
dispatch order, including the outline immediately before C in the
sender's word.

### B2: Retain every position through C and EOF

TLA tree/l4/flight-wire/FlightBlobRender.tla#RetainedRoutes

Each fixed program calls `next()` with zero arguments through the
terminal and two surplus positions. A surplus call before C reserves
a cell, and the close loop fills that exact cell. A call after C and
its loop returns a fresh fulfilled chunk. For a program straddling C,
both routes can occur in the one submitted list. A serviced final call
may also follow EOF. The controller keeps the reserved result across
EOF. The two surplus routes have different own-value-key forms but
both give `done: true` and the same literal surplus rendering.

The application freezes the list after its last call, retains each
original chunk and passes the chunk at ordinal i to the corresponding
Suspense position. The test checks the actual objects supplied to
React and the stable result each provides. For the root profile the
renderer also reads the ready direct field and uses the root's
original Promise-result chunk in its own boundary.

### B3: Deliver actual React registrations and commit

TLA tree/l4/flight-wire/FlightBlobRender.tla#DeliveryAndTree
and TLA tree/l4/flight-wire/FlightBlobRender.tla#OwedCommit

Fix an arbitrary registration occurrence at a captured ordinal or at
the Promise-result boundary. LLP 0160 B3–B6 and LLP 0162 B3–B7 carry
the individual entry of the waiting list. A pending recipe begins
parsing on attachment or on fill of the cell. If the Blob dependency
is missing, the listener remains pending through that parse. The
release fills the Blob position before successful initialization and
grants the stable value to each returning entry once. React can also
receive the value inside a late `then`, or read an already fulfilled
chunk directly. Other registrations preserve the selected entry and
its result. In the pinned renderer, `trackUsedThenable` can register a
noop or resolution callback and `attachContextPreservingListener`
can register a native settle callback. Resolve schedules the
corresponding ping or retry in a later job. That job can run after
a primary is already readable.

Each iterator primary uses its own captured chunk and reads `done`
and its declared value. Blob primaries and the two root Blob positions
use `instanceof Blob`, `size` and `type`. The root profile's yielded
records use the scalar field `n`. Terminal and surplus positions with
undefined payload use literal text. The final tree preserves the
declared positional order. Under React service each required ready
value is eventually read and all positions commit. Intermediate
fallbacks and reveals project to the final read and commit because
the values and the captured inputs stay stable.

### B4: Exercise the mixed surplus route and fault controls

TLA tree/l4/flight-wire/FlightBlobRender.tla#ExcludeMixed

The reachability control excludes a commit containing the two surplus
routes in the same list. Both families refute that exclusion. The fault
controls expose premature terminal Blob readiness at C, premature
Promise-result readiness at its holder, a substituted captured chunk,
and a dropped pending grant. These checks run against the model.

## Boundary contract

Use the successful finite authors of LLP 0158 B35 and LLP 0159 B37
with stable FIFO receipt, ordinary EOF, retained root and chunks,
and serviced demand, host continuation and renderer. Use one default
React root and returning callbacks. The close loop and dependency
release are atomic at the projected dispatch boundary, as the
application makes no reentrant calls. The renderer uses LLP 0162 B8
syntax and the stable primary projection of B5–B7.

## Sources

LLP 0158 B2–B7 and B35–B37, LLP 0159 B2–B9 and B37–B39, LLP 0160
B3–B6, LLP 0162 B3–B9 and B14, and the R-095 entry in the
[rulings](0093-flight-wire.explainer.md#r-095).

## Invariants

Holder and input readiness are owner-local. The submitted list matches
the call list by ordinal and route. Each modeled registration grants
the correct stable value, and serviced receipt and rendering reach
ordinary EOF and the fixed primary tree.

## Model

[FlightBlobRender](../tree/l4/flight-wire/FlightBlobRender.tla) projects
transport and controller steps to complete-row receipt, ordinal tokens
and recipe readiness. It explores independent call and submission cuts,
one selected slot and registration kind, native reaction service and
final commit. Registration is optional in the model. Once selected,
`OwedCommit` requires its grant, and a settle grant owes a reaction.
The model allows a commit as soon as all captured values are readable. It abstracts internal render attempts, object allocations and
byte offsets. B3 explains the projection for the selected registration. General
concrete delivery across registrations remains open. A call made before C has the same abstract
buffer route whether its cell is already written or must be reserved.
The replay checks the concrete surplus distinction.

## Rulings

R-095 covers the serviced full-list submission for both bounded cells.
Completed schedules at each stated profile agree on the primary tree.
The comparison uses the existing kind, size and type projection and
the established record and iterator reads. The scope is the four
profiles above.

## Verification and completion

The recorded run used lock-matched offline artifacts for the React pin above,
Everystate 0.4.7, and archived evidence commit `7f3295c9`:
`7f3295c9:scripts/check-flight-blob-render.sh` for the model suite and
`7f3295c9:docs/support/flight-blob-render/replay.mjs` (under
`NODE_ENV=production`) for the pinned replay (archived before `docs/` was emptied
under Q81; on `HEAD` the replay script lives at
`conformance/flight/flight-blob-render/replay.mjs`).

| Profile | Generated states | Distinct states | Depth |
| --- | ---: | ---: | ---: |
| Outcome, one window | 316,386 | 165,921 | 20 |
| Outcome, two windows | 719,294 | 377,671 | 22 |
| Root, one item and two windows | 960,581 | 504,083 | 22 |
| Root, two items and one window | 4,030,624 | 2,115,554 | 22 |

The ordinary configs select outcome with one window and root with two
items and one window. The standalone launcher uses all four profiles
above. All queues exhaust. Two reachability controls exhibit a mixed surplus
commit, and four fault controls violate their named properties. The
[positive replay](../conformance/flight/flight-blob-render/replay.mjs) checks
54 production runs across the existing source fixture words. The
policies cover early demand with host submission, mixed demand with
submission after C or EOF, all-fast demand after C or EOF, and C before
root grant. Complete-row dispatches are replayed with a cut immediately
before each final byte. Pending renders check the position of fallback,
React's actual wake registration, settle during eligible dispatch and
ping or retry outside the write. V8 coverage witnesses the production
paths. The per-registration claim uses B3. The replay samples each
stable primary container before unmount.
