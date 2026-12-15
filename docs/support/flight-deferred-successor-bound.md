# Deferred Map writer and lazy successor service

Base `57df1e3`, React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
This evidence concerns [LLP 0093 B17](../../llp/0093-flight-wire.explainer.md#b17-a-deferred-selection-needs-its-writer-and-migration-does-not-pay).
The [existing acyclic producer control](../../llp/0093-flight-wire.explainer.md#multi-cycle-controls) puts
the Map writer on the anchor's own `map` field. The reader waits on the
anchor, whose readiness implies that the writer has committed. The
[fixed cyclic correspondence](../../llp/0093-flight-wire.explainer.md#cyclic-row-bound) allows cuts
through already installed allocations with stable read footprints. A
deferred selection needs the writer of each slot in its actual read
footprint, including the mapper's reads.

## Finite abstract argument

Fix the finite demanded closure, its handler identities, destinations,
and successful outcomes. Reserve one original writer per destination,
including destinations whose parse has yet to enter. A live deferred
write has a unique token carrying its owner handler, original allocation
and key, and mapper. Its current target and cursor are mutable.
Distinguish reserved, attached, detached, running and committed tokens.
Only registered unpaid tokens contribute to the owner's dependency
count. An immediate parse write commits a reserved token directly. A
deferred write enrolls it once, and stores its mapped value before
paying it once. Readiness requires completed parsing and zero dependency
count. A ready ancestor can still contain a wrapper whose payload has
its own handler and debt.

Attached resolve and reject entries serve the same token. Detaching a
batch removes its waits from the searchable graph and leaves the tokens
owed. Claim the resolve route before servicing a token and retire the
old reject route, or prove it is inert on the admitted successful path.
Running a token can commit it, or transfer it to a successor with one
new route pair. The transfer preserves the original writer, destination,
mapper and count. A new attachment may defer its service, so fairness
of a particular list entry would be insufficient. The service obligation
tracks the token across routes. A running token stays exclusively owned
through nested initialization.

Give each reference a finite semantic itinerary of own-slot reads,
lazy payload transitions and terminal mapping. Require each resume to
select the suffix of the same itinerary, including the case of multiple
wrappers before the same key. The path splice preserves the next key
while changing the starting payload, even when it removes zero keys.
For each read, require an installed immutable slot or an earlier
commit by its unique writer. The same condition applies to reads in
a mapper or a projection chosen by a cut. Tail lazy handling must
account for the value actually passed to the mapper.

Search using handler vertices and active attached waits, oriented owner
to target. A proposed attachment creates a cycle exactly when the
target already reaches the owner, including equality. A returning
candidate can run from a shell only with the footprint certificate at
that service point. Retest pending waits at activation, and test each
later attachment against the graph after all intervening fills, transfers
and nested initialization. Detachment, a committed fill and readiness
remove waits. A migration may insert another wait during the batch.
The B16 edge-deletion argument therefore needs this additional
attachment premise. A cut certificate also has to justify the identity
of the chosen shell when a handler's payload is distinct from the wire
row being parsed.

After receipt and demand are serviced for the full closure, a
quiescent state with debt would have an unpaid token. Any reserved,
detached, running or ready-target token gives parse or local service
work. Otherwise every unpaid token is attached to a parsed, non-ready
handler. Following waits in the finite DAG reaches a sink. The sink
has no such outgoing debt, so it is ready and owes a wake to its
incoming tokens. This contradicts quiescence. Require local parse and
batch work to run, and servicing enabled work to make progress in
finite time. One way to state the service premise is weak fairness
of the disjunction of productive steps once external prerequisites
are met, with bounded administrative work between productive steps.
Use the lexicographic rank of remaining demanded parses, uncommitted
destinations (including reserved ones), and remaining semantic
itinerary steps. Parsing decreases the first component, committing
decreases the second, and advancing or transferring consumes at least
one step from the third. Administrative steps cannot replenish the
rank indefinitely. The proposed service obligation is that all original writes commit
and the completed read can be serviced. Mere existence of a next step or first
root notice gives no such service conclusion.

In the pinned client, `waitForReference` enrolls the original debt
(2328–2395). `fulfillReference` reuses the reference object and splices
its path at transfer (2083–2153), while slot writes precede count payment
and the zero-count wake (2215–2274, 2016–2062). The ready wake drains its
resolve list (723–736). Parse completion classifies the nested batch,
restores deferred listeners before running cyclic fills, and removes
the classified cyclic references' reject twins (1232–1334).
The arrival path first saves the older pending-row batch (1014–1041).
Its blocked-case scan removes a cut candidate and its reject twin after
running the fill, then later reattaches the surviving batch (785–854).
The abstract rules above impose graph and route conditions at these
boundaries. They do not infer those conditions solely from the existence
of either source scan.

## Pinned production author with one possible transfer

Use webpack Node production and ordinary strong native Promises. A
fresh small root is `{anchor: pa, reader: pr}`. The anchor result is
`{node: <span data-map={m} />}`, with no children, ref, or component
evaluation. The reader result is `{alias: m}`, with the same Map
`m = new Map([['entry', 'value']])`. The producer services the root
while both Promises are pending, then serializes the anchor outcome
before settling the reader. Two native Promise gates allow this order
independently of the client. Use a fresh request, ordinary host format
context, and successful accepting transport.

In `packages/react-server/src/ReactFlightServer.js`, the strong arm of
`serializeThenable` makes a task for each Promise (1807 onward),
and the caller writes the handle marker (5027–5035). The anchor
result is a registered task root (7741–7769, 7800–7812). Before
the nested host element renders, the producer registers its first
home at `$A:node` and forwards that entry to its wire tuple
(4766–4805, 4870–4890). With no children the host arm reaches
the ordinary production tuple (3055–3076, 2827–2829).
Tuple slot 3 registers the props object with the external path name
`props` (5059–5090). Its `data-map` field registers the Map before
the constructor branch (5098–5100). `serializeMap` immediately outlines
the one entry and returns the constructor marker (4346–4353,
4216–4246). The reader's later visit takes the stored-reference
branch (5038–5057). Consequently the source-derived row inventory is
the following, with symbolic row IDs.

| Role | Model |
| --- | --- |
| Root | `{"anchor":"$@A","reader":"$@R"}` |
| W, entry outline | `[["entry","value"]]` |
| A, anchor result | `{"node":["$","span",null,{"data-map":"$QW"}]}` |
| R, reader result | `{"alias":"$A:node:props:data-map"}` |

The synchronous outline precedes A in the production word, giving
model-row order `0,W,A,R` under the specified producer service.
The decoder proof also allows each of the six permutations of the
three unchanged outcome/outline rows after row 0. Register passive
demand on both strong handles after row 0 and before the suffix.
Deliver complete rows once, then normal EOF. These additional
orders are receiver schedules over an immutable word.

In `packages/react-client/src/ReactFlightClient.js`, A's tuple revival
leaves one element scope (3055–3059, 3377 onward, 6530–6538). If W
is still missing, its `$Q` creates one debt for the actual props record
and key `data-map` (3178, 2328–2395). This scope has no prior debt
or enclosing handler. Element completion captures that handler in a
fresh blocked payload E, installs the element shell there, and leaves
the wrapper at A's own `node` (1749–1763, 1789–1824, 1860–1908,
1940–1948). A can initialize while E is blocked. W is dependency-free.
Its ready service constructs one native Map from the complete entry
array (2891–2896), commits to the props record shared by the element,
and only then pays E's debt and wakes E's listeners. With W already
received, nested initialization realizes W immediately and the parse
commits the same Map slot directly.

| Suffix order | Reader route |
| --- | --- |
| `R,A,W` | R registers on A. A's initialized wake selects `node`, transfers the same R reference to blocked E, and returns before writing or paying R. W commits E's Map and wakes the R reference. |
| `A,R,W` | R starts from ready A. The immediate walker encounters blocked E and enrolls its first wait there. |
| `R,W,A`, `W,R,A` | R waits on A. W is available when A parses, so A's ready wake reads the direct element and committed props slot. |
| `W,A,R`, `A,W,R` | R reads from ready A, through the direct element or through the initialized payload E. |

On the transfer, the cursor's next own key is `props`. The client
splices to a suffix starting with the now-unused prior `node` position
followed by `props,data-map`. Resuming on E's element selects those two
own keys (2089–2153, 2171–2181). The immediate walker uses the same
plain props and element allocations and checks their ordinary prototypes
(1815–1824, 2705–2738, 2782–2794). The Map itself is the final value
of an identity mapping. Thus the transferred reader selects the
constructor's original destination only after it commits, and fills
R's original `alias` with that same Map. The completed observation is
Map contents and identity with the committed element prop after the
two handle demands and payload service have drained.

**Cut eligibility.** The entire possible wait inventory is R to A,
R to E, and E to W. Root's strong handles are values. E is the
single synthetic payload for this element and belongs to a different
chunk from A. W has no waits, and neither A nor E can reach R, even
during nested W initialization. A never attaches a dependency on E.
The only reader transfer runs from the initialized wake for A, which
has already replaced its old queues, or the reader starts its first
wait on E. Thus no cut of the reader or writer is eligible at either
batch scan or the successor check. In `R,A,W` the registration on A
is one old pending-row resolve/reject pair. Arrival replaces those
routes and the initialized branch services the pair once. The rejected
route is inert because A has completed successfully. The newly
attached E pair is then consumed by E's initialized wake after the
original writer runs. No batch contains a second reference candidate.

## Remaining correspondence

This joins the writer and continuing reader debt on a finite acyclic
source-derived decoder bound. The FIFO word gives the direct-write
control. The transfer requires the stated decoder schedule. A concrete
cyclic extension still needs an independently produced word and a
reachable returning candidate whose exact projection is already
committed, with the correct handler shell selected at each eligible
cut. A transfer during a cut also needs a correspondence for the
surviving batch and live route pair at the next search boundary.
The acyclic word gives neither precondition for that cyclic extension.
No capture, replay or source-wide liveness claim is part of this check.

## Abstract checks

With the lock-matched Everystate 0.4.7 dependencies, the focused
`node scripts/check.mjs --only FlightWireDeferred --only FlightWireDeferred.alt --jobs 2 --workers 1 --timings`
check passed both existing configurations (48 and 25 distinct states).
The five registered faults were rejected: early writer selection,
payment on migration, skipped cycle recheck, missing wake, and cursor
rewind. Those checks concern the existing bounded abstraction. The
per-token rank argument explains the proposed extension beyond those
checked profiles under the stated service premises.
