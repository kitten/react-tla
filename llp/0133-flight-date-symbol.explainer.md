# Flight Dates and registry symbols in ordinary production results

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Extend the ordinary DAG of [LLP 0107](0107-flight-ordinary-certificate.explainer.md)
at React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. For the
placements below, successful completed pairs agree across independent
Promise publication orders, including on Date aliases between all
observed sites. This is **not** preservation of authored Date aliases.
A Date is decoded once per materialized slot, not once per authored
Date object. Registry symbols instead retain their registry-key identity,
even when the allocating definition moves between producer walks.

## Behaviour

### B1: Distinguish a Date's slot from an ordinary object home

Prose-only. In a record or dense array, `resolveModel` calls the
Date's native `toJSON` before rendering the value. For a valid Date
this is an ISO string ending in Z. The string branch checks the
original parent slot and prefixes the string with `$D`. The Date
never reaches the object lookup or parent-path registration for that
slot. The ordinary JSON walk visits each materialized container's
own slots once and a reference to that container never visits its
children a second time.

At a task result, the destructive render sees the Date itself.
Registration at task creation can apply to the initial root Date,
but a strong Promise task registers the handle, not its eventual
payload. The native reaction replaces the task model and pings it
without registering the payload. In this grammar no other walk
has registered that Date. The initial root's own-entry exception
allows its one materialization (and a root Date has no descendant
data). The Date branch returns the primitive marker `$D` plus
native `toJSON`, so the retry's object-only registration does not
install a home for a Date result. The retry writes the JSON string
at the existing task ID. Neither placement reserves a Date
definition. In particular, serializing a Date as a bare result
does not turn later occurrences of the same Date into references.

Name each Date allocation by **result owner** or **container identity
and own slot**, without using its epoch or producer address. Revival
of each token constructs a new Date from the parsed ISO string. The
epoch equals the authored epoch, including ISO extended years.
Re-reading the same result or the same slot through a shared
container reads that same allocation. Different slots allocate
separately, whether they were authored with one Date or two, and
whether their epochs agree or differ. There is no path *through* a
Date and no ordinary marker that targets a Date slot directly.

A native Date with a nonfinite time value is covered by B8, not by
the valid-Date theorem. Its native `toJSON` returns null, which becomes
plain null in a nested slot, but a bare result goes through string
concatenation and emits `"$Dnull"`, parsed by the Date branch. This
is an additional location-dependent round-trip issue, not a claim
that changing the publication order changes either encoding. No
conclusion about host-specific parsing of the non-ISO string
`null` is necessary to see that the nested slot loses its Date kind.

### B2: Reserve one symbol definition per key and account for both queues

Prose-only. For an ordinary registry symbol the destructive symbol
branch tests the request's `writtenSymbols` map. On a miss it
checks `Symbol.for(description) === value`, reserves one ID and
one pending unit, queues an import-priority row, and records that
ID. On a hit it only returns the same by-value marker. The row is
hex ID, colon, JSON.stringify of `"$S" + key`, and LF. It has no
import tag or declared length. The regular model contains the
ordinary hex by-value marker, even when the whole result is a
symbol. The definition is not a module, a directly installed
native leaf, or a second write at a Promise's ID.

Charge each first visit against a set S of distinct reachable
ordinary registry keys, separate from LLP 0107's Promise, binary
and eligible long-text tokens P, B and L. Traversal by authored
container identity discovers every needed slot, including bare
result slots. Sharing changes who visits a slot first, not
whether that slot is visited. Every distinct key is spent exactly
once. Symbol text is JSON-quoted directly in the definition, even
for long keys. Embedded newlines and lone surrogates are escaped
by JSON.stringify and the `$S` prefix is consumed only once.
Thus the maximum reservation ID is |P| + |B| + |L| + |S| and
the total main charge is 1 + |P| + 2(|B| + |L|) + |S|.
Import emissions debit one each. Regular definitions debit two,
and the root and each result model debit one each. Date markers
cost only the containing model's existing charge.

In each flush the import queue is visited first, in FIFO order.
But a false capacity return breaks **only that loop**. The local
destination remains available for the regular loop even though
the request destination is cleared. The Node writer keeps the
false capacity bit until writing completes, so the regular loop
can still consume its first entry (an atomic pair counts as one
entry) before stopping. A later drain restores flow. Therefore
a freshly reserved symbol can appear either before its first
reader or after it. Neither FIFO *within* a queue nor producer
enqueue-before is a global installation-before-use argument.
This fallthrough does not permute regular entries or split an
atomic definition pair with another row. Staging and eventual
drain preserve the accepted byte order, including the final
buffered write. For example, let a single first result contain two
new keys and let the first key be long enough to take the Node
writer's direct-string branch (row string length times three
exceeds 4096). With the earlier root already drained, this
result can be first in the regular queue. If the first import
write fills the writable, it is accepted with a false return,
the second definition stays queued, and the first regular
entry is still written or staged and flushed. The next drain
can deliver the second definition. With capacity throughout,
both definitions precede that same result. These are queue
consequences, not transport probes.

Feed each resulting ordered word independently to LLP 0100.
The maximum ID above and the unchanged exact B/L byte lengths
must fit its signed-fold range. The symbol definitions and
Date-containing models are nonempty newline rows. Binary and
text definitions stay earlier in the regular FIFO than their
first referring model. In particular an empty binary definition
still has later nonempty input that triggers its dispatch.
Complete byte partitioning preserves each row and its actual
position in that word. It does not impose a priority rule on
already accepted bytes.

### B3: Discharge symbol debt, including when an earlier model is blocked

Prose-only. The untagged symbol row follows ordinary model
dispatch. If no reader has created a chunk, the row installs
a retained model recipe. A read initializes it to `Symbol.for(key)`,
with no dependencies, and reads the initialized value thereafter.
If the row is late, ordinary by-value lookup creates a pending
chunk and queues a reference with its destination and handler.
The placeholder is null, not undefined. In particular revival
keeps the existing plain-record field in its original order
and retains an array index. Receipt resolves the pending chunk,
initializes the dependency-free recipe and wakes its references.
The ordinary mapper supplies the same registry symbol, and the
write replaces the placeholder in place. A bare result has
the empty-key wrapper and the handler-value update fills the
result itself. Each wait pays one dependency. There is no
native-definition listener assumption in this step.

Order the regular models by their producer FIFO. Aside from local
aliases, every by-value read that is not a native or symbol
definition targets an earlier regular model. Delay on a symbol
may keep that earlier model blocked, but the symbols themselves
have no outgoing dependencies. For a local alias, its source
path ends at an inline ordinary shell or an already installed
binary leaf, never a pending symbol placeholder or another patch
destination. The direct same-chunk cycle check uses the recorded
revived value and fills the alias without waiting on unrelated
fields of its referent. This neither releases the whole model
early nor exposes a partial result to a later model. In the
listener graph no cross-model cycle can reach a later reader
from one of its own prerequisites. After local patches are
detached and serviced, foreign readers remain pending until
publication. Their own paths contain only materialized own
slots. On wake the ordinary mapper gives the same result as an
already initialized lookup, and its write satisfies just that
destination. Strong handles are values, not edges to wait on
the handle's outcome during revival.

For an early subscriber, model receipt initializes the pending
owner when it has listeners. It publishes only after all its
writes are ready, and delayed symbol and foreign model writes
can wake multiple destinations without changing their contents.
For late service, received model recipes are not missing
chunks. If nothing initialized them early, demand expands their
finite prerequisites on the retained response, including after
normal EOF. A partially serviced root or result resumes by the
same reference wake path. Once receipt is complete, no required
symbol recipe or ordinary predecessor is absent. Dependency-free
symbol initialization and induction in regular model order
discharge all demanded owners under successful service. Close
does not synthesize definitions or supply service. A retained
recipe or a transport end alone is not a completed observation.

### B4: Compare the completed pair separately from the authored graph

Prose-only. The ordinary container, binary and handle allocations
of [LLP 0112](0112-flight-ordinary-end-to-end.explainer.md) keep
their old keys. Add a Date allocation per logical slot from B1
and a registry value per key from B2. Every observed site has
the same fixed scalar, allocation key or registry key in both
runs. No reference path, row ID, rank in the import queue or
service time is itself a key. By the write and publication
induction, the two observations agree on result ownership and
status, own field presence and order, dense indices, native kind
and data, and the entire alias partition. Two equal epochs do not
identify two Date allocations. No Date identity comparison is
discarded from the completed-pair observation.

For example, let distinct Dates d and e have equal epochs, H be
the shared record `{d}`, and s and t be distinct ordinary
registry symbols. The root is `[P, Q, P, Q]`. Fix P's result
to `{h: H, d, s}` and Q's to `{h: H, d, e, t, s}` with fields
in the indicated order. Discover P and Q while pending. The
two successful work orders are realizable as in
[LLP 0125 B1](0125-flight-collection-order-witness.explainer.md#b1-hold-the-author-fixed-and-vary-only-settlement-order),
with FIFO native reactions pinging the two reserved tasks in
opposite orders before work. Keep the same outcome assignment.

| First result walk | H's physical home | Symbol definitions in reservation order | Regular result order |
|---|---|---|---|
| P | `$1:h` | s at 3, t at 4 | 1, 2 |
| Q | `$2:h` | t at 3, s at 4 | 2, 1 |

The other walk refers to H and does not rewrite its Date slot.
Both decodes have one H and four Date allocations (H.d, P.d,
Q.d and Q.e), all with equal epochs. Both preserve the repeated
handles and the shared symbol s. In the author H.d, P.d and
Q.d are the same Date. In both decodes they are distinct, while
the two reads of H.d through P.h and Q.h still coincide. Likewise
two distinct strong Promises fulfilling with bare d produce
distinct Dates in their respective result slots, in either work
order. This is a source-derived **authored round-trip loss**,
not a completed-pair disagreement. Distinct authored Dates never
merge. Symbols preserve and reflect equality by registry key.
[R-092](0133-flight-date-symbol.explainer.md#authored-date-round-trip-historical-r-092) qualifies only
authored shared Date identity across separate materialized slots
in the ordinary production domain. It changes neither this
completed-pair observation nor the source explanation.

### B5: Check the joint producer and service seam at a finite bound

The checked input has dense root `[P, Q, P, R]` and three distinct
strong Promises which fulfill once. The root row has been written before
any result retry. Let `H = {d, s: t}`, with `d` a valid Date, `s` and `t`
distinct ordinary registry symbols, and `e` either `d`, a distinct Date
at the same epoch, or a distinct Date one millisecond later. The ordered
results are `P → {s, h: H, d, again: t}`,
`Q → {s: t, h: H, d, e, again: s}` and `R → d` or `R → s`.
The six author profiles check every retry permutation, both physical
homes for H, both key reservation orders, queue cuts, FIFO row receipt
and demand before or after receipt/EOF. At the bound each completed word
has four regular model rows and two symbol definition rows.

- TLA tree/l4/flight-wire/FlightOrdinaryDateSymbol.tla#ProducerAccounting
  checks unique row IDs, first-key charges, pending conservation,
  both queue orders and normal close.
- TLA tree/l4/flight-wire/FlightOrdinaryDateSymbol.tla#OrderedObservation
  checks ordered own slots, row routing, designated result values and
  the unmodified slots during pending-symbol and foreign-path writes.
- TLA tree/l4/flight-wire/FlightOrdinaryDateSymbol.tla#AliasObservation
  checks the shared H and its one Date slot, Date identity loss across
  distinct materializations even for shared authored d, and no merge
  of equal-epoch, distinct Dates. Symbol equality is checked by the
  fixed key at each occurrence in OrderedObservation.
- TLA tree/l4/flight-wire/FlightOrdinaryDateSymbol.tla#Completes
  checks fair drain, EOF and publication of all designated owners.
- The deliberately false coverage probes `NoAdversarial`, `NoLate`
  and `NoImmediateReverse` require a result with a
  pending symbol after import fallthrough, a clean EOF before demand,
  and the reverse H home with both symbols available at receipt.

The same ordered-role and allocation-slot oracle applies independently
to each schedule of a fixed author. The physical home of H is not part
of the equality claim. See the [checked-bound evidence](0133-flight-date-symbol.explainer.md#date-and-symbol-traces)
for the abstraction, control verdicts and pinned source replay.

### B6: Check the fixed B4 author and ordinary whole-value and root roles

With an accepting writable, check the exact B4 author and six additional
profiles. The same dense handle layout also admits two bare Date results
sharing an authored Date, or two bare results with the same registry
symbol. The standalone roots are a Date, a registry symbol, the element
sentinel itself, and a dense array with two Date slots, two ordinary
symbol slots and a non-head sentinel. The sentinel evidence is limited
to these two public placements. It does not extend B2's key reservation
law or admit a sentinel at an array head. All Dates are valid.

TLA tree/l4/flight-wire/FlightOrdinaryProfiles.tla#Accounting checks
one writer per reserved ID, independent symbol and result charges,
regular order and the exact completed FIFO row orders.
TLA tree/l4/flight-wire/FlightOrdinaryProfiles.tla#Observation checks
ordered slots, retained handle and shared-record roles, Date allocation
keys and epochs separately, and registry and sentinel identity.
TLA tree/l4/flight-wire/FlightOrdinaryProfiles.tla#Completes checks that
all designated sites publish under fair service, with independent
demand through the repeated handle positions.

See the [exact profiles and replay](0133-flight-date-symbol.explainer.md#five-ordinary-profiles)
for the explicit service seam and remaining bounds. This adds evidence
apart from B5 and does not change the B5 ruling or R-092.

### B7: Close the bounded producer and observed-role row

Use B4's completed-pair oracle and combine the B5 pressure and B6
whole-value checks with the [shared-shell family](0133-flight-date-symbol.explainer.md#shared-shell-measurements).
This family moves the first materialized shell between the root and
either result, uses both same-row and cross-row references to that
shell, and places Date and registry-symbol values in record and dense
array slots. A stopped import can leave the root itself waiting for
the second key. A result demand can require service of a different
result's retained recipe before that result is separately demanded.

- TLA tree/l4/flight-wire/FlightDateSymbolRow.tla#Accounting checks
  per-key and task ownership, unique IDs, pending debt, queue
  order, backward foreign references and normal end.
- TLA tree/l4/flight-wire/FlightDateSymbolRow.tla#Observation checks
  the ordered slot projection, shared-shell and handle identities,
  Date epochs and distinct allocation slots, and registry keys.
- TLA tree/l4/flight-wire/FlightDateSymbolRow.tla#Completes checks
  normal EOF and full designated publication under fair demand and
  service, including all four repeated-handle positions.

Normalize the physical H home to H, and the Date slot in H to H's own
Date slot. The other Date slots are already named by their logical
owner and position. Hence the observation oracle has no retry-order
argument after normalization. B5 checks distinct reservation orders and
pending writes that B7 abstracts to grants. B6 covers whole values that
the shared-shell family does not contain.

<a id="b8"></a>
### B8: Revive a nonfinite Date by placement

`toJSON` on a nonfinite Date returns null. In a record field or a dense
array slot that null stays JSON null, so the revived value is null and
the Date kind is lost. A bare result calls `serializeDate`, which
concatenates `"$D"` with that null and emits `"$Dnull"`. The client Date
branch parses that marker with `Date.parse` and returns a Date whose
time is nonfinite. NaN, Infinity and -Infinity take the same branch.
A finite Date at epoch 0 revives as a Date at that epoch in all three
placements, with marker `$D` plus the ISO string.

Read the marker from the authored position in root row 0 before
decoding. The fixture allows only that model row and an optional
development time origin. A reference to an outlined null can revive
to the same value as inline null. The wire check rejects that control
even when the decoded value agrees.

The nested kind loss is the checked failure. The pin and React 19.3.1
agree in development and production. R-183 records it. Valid-Date alias
loss in R-092 is unchanged.

TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#NestedNull
TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#BareMarker
TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#FiniteEpoch
TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#LocationSplit

<a id="b9"></a>
### B9: Compare valid Date slots and two registry imports across writes

TLA tree/l4/flight-wire/TraceDateKeys.tla#SlotDates
TLA tree/l4/flight-wire/TraceDateKeys.tla#SymbolUses

On the production Node pin bd1b10d8245d send a record with a repeated
epoch Date, the registry key å and two pending Promises. One result
repeats the epoch and adds the Date `+010000-01-01T00:00:00.123Z`.
The other repeats that second Date. Both reuse å and add registry key
b. Wait for the root write, then for the first settled result's write
before settling the other. Capture both settlement orders. Check all
five row bodies. Import 1 precedes root 0. Import 4 precedes results
2 and 3 in either order.

Read before input or after normal EOF, with one write or one byte
at a time. Check every revived ISO value, fresh allocation per slot,
stable result identity on reread, and registry identity at each use.
The five Date allocations retain the R-092 loss of authored sharing.
B8 covers nonfinite Dates separately. Other schedules and general service stay open.

## Boundary contract

Keep LLP 0107's finite, addressable plain-record and dense-array
DAG, native strong Promise behavior, main-only nonprofiling
production mode with ledgers disabled, and its scalar, binary,
capacity and retention premises. Extend the leaves only by
ordinary same-realm valid native Dates with no added properties
and by registry symbols as values, with unmodified relevant
intrinsics. Date epochs are immutable during transport. Include
plain fields, dense indices and bare root or result values; no
Map, Set, stream item, constructor input or contextual task is
added. Require intact FIFO byte delivery to the Node byte route,
normal non-partial end, and successful demand of the full
designated result closure.

The symbol `Symbol.for('react.transitional.element')` is the
pin's explicit React element sentinel, not an ordinary definition
key in B2. The server emits the bare `"$"` marker without
reservation. The client returns the symbol for that marker but
also opens element initialization at key `0` and checks for
the sentinel at the head of arrays. Thus a blanket theorem for
all registry keys in all ordinary slots would need the special
element behavior, not the source explanation above. B6 checks completion only for
the exact bare sentinel root and the non-head dense-array sentinel
profile. Local and well-known
nonregistry symbols are not admitted. These restrictions mark
the proved scope, not exceptions to all-order coverage.

## Sources

- COMMENTED B8, `Source packages/react-server/src/ReactFlightServer.js:3569@bd1b10d8245d`.
- COMMENTED B8, `Source packages/react-server/src/ReactFlightServer.js:4085@bd1b10d8245d`.
- COMMENTED B8, `Source packages/react-server/src/ReactFlightServer.js:5235@bd1b10d8245d`.
- COMMENTED B8, `Source packages/react-server/src/ReactFlightServer.js:5294@bd1b10d8245d`.
- COMMENTED B8, `Source packages/react-client/src/ReactFlightClient.js:3254@bd1b10d8245d`.

- OBSERVED B9, `Source packages/react-server/src/ReactFlightServer.js:4089@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-server/src/ReactFlightServer.js:5393@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:3115@bd1b10d8245d`.
- OBSERVED B9, `Source packages/react-client/src/ReactFlightClient.js:3250@bd1b10d8245d`.

- Date conversion, registration and terminal result handling use
  `Source packages/react-server/src/ReactFlightServer.js:3567@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4083@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5197@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5257@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1846@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7800@f732f2ad70f3`.
- Symbol reservation and the two queues use
  `Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6203@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4103@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactServerStreamConfigNode.js:195@f732f2ad70f3`.
- Dispatch, revival and delayed writes use
  `Source packages/react-client/src/ReactFlightClient.js:6129@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`.
- The sentinel uses
  `Source packages/shared/ReactSymbols.js:16@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4755@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`.

## Invariants

One Date allocation per materialized Date slot and one symbol
definition per ordinary key. Pending reference writes preserve
own presence and discharge exactly once before publication.
Completed observations preserve the decoded alias partition,
including Date identities, across the admitted schedules.
INV-NONFINITE A nonfinite Date is null in a record or array slot and a nonfinite Date when bare. A finite Date keeps its epoch in every placement. TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#NestedNull TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#BareMarker TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#FiniteEpoch TLA tree/l4/flight-wire/FlightNonfiniteDate.tla#LocationSplit

## Model

B1–B4 give source correspondence by task walk, FIFO framing, destination
ownership and retained dependency service. B5 gives the checked
producer and service model for queue cuts. B6 checks seven exact accepting
profiles and independent repeated-position demand. B7 checks the bounded
shared-shell family and supplies no general cutoff.

## Rulings

R-092 applies standing ordinary-record projection to the scoped authored Date round trip. Surplus-read failure remains a
counted FAIL with its exact allowance. All-order coverage is open without a qualified pass. The
[failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted failures.

The existing B5 ruling accepts the checked seam at the six exact B5
profiles without closing the row by itself.

Proposed checked-bound ruling for the ordinary valid native Date and registry-symbol
producer and observed-role row: **close at the bounded scope** consisting
of B5, B6's ordinary profiles, and B7. For these families, accept pinned
main-production producer accounting, intact FIFO delivery and full
successful observation under fair demand and service, including
normal-EOF retained service. Completed pairs preserve Date epochs and
the decoded alias partition and preserve registry-key identity. The
two B6 sentinel controls are separate and do not extend this ruling.
R-092's authored Date alias loss remains unchanged. This is a
meaningful finite bound, not a cutoff or a certification of larger
ordinary DAGs, arbitrary key populations, other leaves composed with
these profiles, other modes, or other observation contracts.

## Verification and completion

Run `pnpm exec vitest run conformance/flight/cases/residuals/check.test.mjs -t 'flight residual date'` after
`pnpm build react` and `pnpm build flight`.

Run `pnpm check --only FlightNonfiniteDate --only FlightNonfiniteDate.alt`
and the [Flight residual tests](0262-flight-transport-envelope.explainer.md#verification-and-completion)
for B8. Each of the twelve observations per build and mode must conform
to the TLA+ placement model. Replacing a nested null with a Date is
rejected. The pin production observations ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/residuals-pin-production.ndjson`)
include the marker, kind and time class.

At bd1b10d8245d, `pnpm flight date-keys` checks eight deliveries under R-129. Merging two Dates, replacing the future timestamp, moving import 4 after its first use, changing a key or dropping an import fails the corresponding property.

Run the bounded model profiles together:

```sh
pnpm check --only l4/flight-wire/FlightOrdinaryDateSymbol.cfg \
  --only l4/flight-wire/FlightOrdinaryDateSymbol.alt.cfg \
  --only l4/flight-wire/FlightOrdinaryProfiles.cfg \
  --only l4/flight-wire/FlightDateSymbolRow.cfg
```

The B5–B7 evidence reports give the witness and replay commands. The
B6 and B7 public runners require the historical
artifact manifest ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`)
for React `f732f2ad70f3`. Evidence revision `d5a96215^`. The runners stop before capture if the repository pin and
manifest disagree. Audit the cited React blobs and run static LLP
reference and pairing checks on the scoped repository archive. The
[coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
records the remaining producer, decoder, round-trip and renderer work.

<!-- Ruling records -->

## Authored Date round trip (historical R-092)

Flight, standing ordinary-record projection. CONTRACT QUALIFICATION for the authored
round trip in the ordinary production webpack Node domain of
[LLP 0133](0133-flight-date-symbol.explainer.md).
When one ordinary same-realm valid native Date with no added
properties occupies distinct materialized slots, the decode can
give each slot its own Date. Omit only the requirement that those
separate decoded slots alias. The covered slots are plain-record
own fields, dense-array indices and bare successful native Promise
results, including comparisons between these placements. Repeated
routes through one retained ordinary container still read the same
Date from the same slot. Date kind and epoch must survive, and
distinct authored Dates must remain distinct even at equal epochs.
A bare root Date is a single-slot kind and epoch control, not a
separate alias exception.

This is not a projection of completed decoded observations. Compare
every decoded Date identity in completed pairs as before. Decoded convergence's
completed-model and history-free rendered-tree obligations, all-order coverage's
all-orders requirement and post-rejection service's observation are unchanged. Surplus-read failure
remains a counted FAIL with only its existing allowance, and all-order coverage
remains pending. No invalid Date, other placement, development mode,
or other transport is added.

### Evidence

The replay ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/replay.mjs`) uses only
`renderToPipeableStream` and `createFromNodeStream` from the public
webpack Node entry points. It holds authored epochs and fulfillments
fixed, waits for successful producer completion, and gives the
client the intact captured chunks in producer order through a
default Node readable. It awaits delivery, the decoded root and all
four designated Promise results. There is no alternate delivery or
settlement schedule in this check.

The pin ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`) and
React 19.3.1 ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/release.json`) agree in production.
The results enumerate the authored and revived equality partitions
independently of the epochs. Reusing one Date in two fields, two
indices and two bare Promise results does not preserve its alias
across those slots. Neither the distinct equal-epoch control nor
the distinct changed-epoch control merges with any other slot. Both
routes through the shared record retain one record and one Date
identity. All observed Dates retain kind and epoch, including the
bare root. These are authored round-trip controls, not an all-orders
test. The pinned slot-allocation argument is in LLP 0133 B1 and B4.

Replay from the repository root with the existing pinned Flight
build and release workspace dependencies installed. Run once per
target (`pin` and `release`) with a separate output directory.

```sh
NODE_ENV=production node --conditions=react-server \
  conformance/flight/flight-date-roundtrip/replay.mjs "$PWD" pin .react/date-replay-pin
```

The reports hash the resolved entry points and loaded production
bundles, and record the exact complete producer bytes by digest.
The pin uses the existing instrumented build stamped for
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, without enabling probe
callbacks. The source explanation archive is based on repository commit
`dc9e40ae8a09bcaec554e0c02478642ebf76e786` and its manifest has
SHA-256 `7ce2e6f6986c783ff469feb5aa827950ef88a1f0ad10aa8eed85a6b45bf427a6`.

## Sealed replays

The manifest ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`) fixes React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, Node, platform and bundle
hashes. The Date/symbol row, ordinary profiles and addressable and mixed
collection readers compare it with the **proof checkout's** react.sha.
On the refreshed tree they must refuse even when supplied old bundles.
The original pre-refresh observations were recorded at archived commit
`9637fccc` (`d5a96215^`) with its own lockfile, source stamp and artifacts,
running `9637fccc:docs/support/<family>/check.mjs` and
`9637fccc:docs/support/<family>/replay.mjs` (under `NODE_ENV=production` and
`node --conditions=react-server`) for each `<family>` in
`flight-date-symbol-row`, `flight-ordinary-profiles`,
`flight-addressable-collection-row` and `flight-mixed-collection-row`
(archived before `docs/` was emptied under distribution review).

For the corresponding model checks in the current tree use
`node "conformance/flight/$family/check.mjs"`. The ordinary B5 shell below
uses the current build independently of the sealed profiles.

## Date and symbol traces

```sh
conformance/flight/flight-ordinary-date-symbol/check.sh <workspace-with-pinned-Flight-build>
```

Omit the argument to run only the model and controls. Existing deps
were used with offline pnpm and dependency verification disabled.
Both safety and unsymmetrized fair completion exhausted the same
graph on everystate 0.4.7, with 91,944 generated and 30,666 distinct,
depth 22 and an empty queue. Exploration and final liveness each took
under a second on this machine. Safety used 28 automatic workers.
No symmetry reduces the two result roles or the long and short keys.
The liveness config preserves all safety checks and uses weak fairness
on progress. Nonstuttering actions consume finite obligations
(including at most one drain per nonempty stopped flush), so fairness
rules out settling on a state with progress still enabled.

| Coverage action | Distinct | Generated |
| --- | ---: | ---: |
| Init | 6 | 6 |
| Retry | 450 | 10,248 |
| Flush | 654 | 15,315 |
| Drain | 108 | 11,127 |
| Close | 168 | 6,144 |
| Receive | 6,390 | 18,726 |
| End | 228 | 2,256 |
| Demand | 7,272 | 7,272 |
| Parse | 15,390 | 18,138 |
| Wake | 0 | 2,712 |

Wake reached no globally fresh states first in this coverage run, but
its transitions are reachable. The three reachability probes failed
at their named invariants, as intended. The unpaid reservation,
Date-allocation collapse and wrong-symbol-key mutants failed
ProducerAccounting, AliasObservation and OrderedObservation,
respectively. Removing fairness failed Completes. Blocking regular fallthrough kept the
safety laws but lost the adversarial witness (the false reachability
invariant then passed at 20,226 distinct states).

On Node v24.22.3 the 24 native source traces all conformed with eight
hidden steps allowed between observations. For each of six authors the
replay exercises early subscription on each physical H home (one
accepting, one backpressured) and late subscription after clean EOF on
both homes. In the adversarial case the accepted order is root, long
definition, P model, short definition, Q and R. The first long write
returns false, P is still written, and the already attached observer
of P remains pending until the short definition is delivered. The
accepting reverse order publishes Q immediately on receipt. Own keys,
shared H, repeated root handle, separate results, original registry
keys, Date kinds and epochs, alias loss and reread identity are
asserted on the concrete results. Native conformance compares
normalized wire/recipe observations and publication milestones, not
the client's private pending object. The existing R-092 pinned
Date-only replay including a bare Date root also matched its committed
manifest exactly.

The focused workspace checker reported PASS for the existing
FlightSymbolReserveRefine baseline and its seven mutants. Its global
coverage audit still rejects the pre-existing FlightHintDemand.alt
configuration for a missing alternate mutant. The local reproduction
above and the LLP reference and pairing checks passed independently.

The audit reproduced the exhaustive 30,666-state model and 24 native
traces. Six traces show a pending result before its delayed symbol
definition. The twelve post-EOF subscriptions are separate schedules:
EOF follows receipt of every row, so those subscriptions do not wait
on an undelivered definition. The model permits cuts not separately
shown reachable in the native fixture. Neither the native fixture
nor the model covers the full ordinary DAG row.

## Five ordinary profiles

See the model ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-ordinary-profiles/check.mjs`)
and sealed replay ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-ordinary-profiles/replay.mjs`).

Let `d` be a valid unmodified native Date at epoch 253402300800000 (extended ISO year +010000), `e` a distinct Date at the same epoch, and `d1` a Date one millisecond later. Let `s = Symbol.for('sym-ordinary-λ')`, `t = Symbol.for('$Sline\n\ud800')` and `u = Symbol.for('react.transitional.element')`. All object own fields and array indices are in the displayed order.

| Profile | Root and outcomes | FIFO row IDs | Bytes |
| --- | --- | --- | ---: |
| B4 | Shared `H = {d}`. `P → {h: H, d, s}`, `Q → {h: H, d, e, t, s}` | `0,3,4,1,2` or `0,3,1,4,2` or `0,3,4,2,1` | 267 |
| BareDates | `P → d`, `Q → d` | `0,1,2` or `0,2,1` | 96 |
| BareSymbols | `P → s`, `Q → s` | `0,3,1,2` or `0,3,2,1` | 64 |
| DateRoot | Bare `d` | `0` | 34 |
| SymbolRoot | Bare `s` | `1,0` | 29 |
| DenseRoot | `[d,s,d1,s,u]` | `1,0` | 104 |
| SentinelRoot | Bare `u` | `0` | 6 |

In B4 the first retry owns H. With P first, s reserves 3 and t reserves 4. With Q first, t reserves 3 and s reserves 4. The middle word in the table comes from flushing after P but before Q retries, not backpressure. H.d is retained across both paths. The other Date sites P.d, Q.d and Q.e are distinct from H.d and each other even though all four epochs agree. This does not preserve the authored equality of H.d, P.d and Q.d. Likewise, the two bare Date result owners each get a separate equal-epoch Date even though they fulfill with one authored object. The repeated reads of each owner keep its one allocation. The distinct bare symbol results instead share their registry value and one definition.

The two ordinary sentinel placements were sent as authored values through `renderToPipeableStream`, then read through `createFromNodeStream`. Each produces a bare `"$"` token at the value position, not a definition. The dense profile does not put the sentinel at the head of the array and never exercises element construction. The claim does not include arbitrary sentinel placements.

Everystate 0.4.7 exhausts 16,166 generated and 4,147 distinct states, depth 24, empty queue, and checks fair completion over the full graph without symmetry. Each nonstuttering action permanently consumes a finite obligation, so weak fairness on their disjunction suffices here. Deliberately false assertions reach the P-first split flush, the reverse H home, EOF before any demand, and a bare symbol result grant before EOF. Dropping the symbol charge, using epoch as Date allocation identity, swapping the registry key, dropping the sentinel, and removing progress fairness are all caught by their configured properties.

The pinned public production replay checks exact bytes and all resolved artifact hashes against the matching manifest ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-ordinary-profiles/artifacts.json` for the current pin or `conformance/flight/flight-date-roundtrip/pin.json` for the archived build). On Node v24.22.3 it runs twelve writer schedules producing eleven distinct words. It samples each schedule with eager root/result subscriptions and one-byte chunks, and again with late subscriptions after one whole-word write and clean EOF. Eager reads assert grants at every complete row boundary, and both modes assert the concrete alias partition, epochs and kinds, ordered own keys and dense indices, registry values, and fulfillment through all designated positions. Native replay checks actual publication milestones and concrete identities, not model-internal steps. Byte partitioning is sampled here, not exhaustively integrated into this model.

Only the seven exact profiles are candidates for bounded producer evidence. This is neither a cutoff nor closure of the full matrix row. In particular, the batch excludes invalid Dates (B1's location-dependent conversion is not checked), other sentinel placements, nonregistry or local symbols, other layouts and larger DAGs, cross-feature composition, non-accepting writables outside the independent B5 evidence, abnormal termination and renderer observations. R-092's authored alias loss is unchanged.

## Shared shell measurements

See the model ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-symbol-row/check.mjs`)
and sealed replay ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-symbol-row/replay.mjs`).

P and Q are distinct native Promises. The root starts with
`[P, Q, P, Q]`. The two results have ordered sites `[s, H, H, d, t]`
and `[s, H, H, e, t]` respectively. Each is independently observed
through both handle positions. These sites are the keys `s, h, again,
d, t` in a plain record or indices 0–4 in a dense array. One result
is dense and the other is a record. H is dense if P's result is
dense, otherwise it is the record `{d, t}`. Its ordered contents
are Date d and registry symbol t. In the rooted variant the root
appends `[s, H, H, d]`. In the floating variant the first retry owns
H. In both variants, the second use of H in its owning row is a
same-row path. Later rows take a foreign path. The model checks
both retry orders after root acceptance.

d is a valid native Date at epoch 253402300800000. The family lets
e be d, a distinct Date at the same epoch, or a Date one millisecond
later. The model quotients the first two cases because the Date walk
does not record authored Date identity, and replays both concretely.
The two distinct registry keys exercise a long direct write, UTF-8,
an embedded LF, a marker-like prefix and a lone surrogate. All
artifacts are pinned Node main production, with no authored ledgers.

The unsymmetrized model exhausted 61,080 generated and 15,960
distinct states, depth 23, with an empty queue and fair completion
checked. Four false assertions reached a demanded root with a late
key, a foreign read needing an undemanded earlier owner, publication
at the reverse H home, and EOF before demand. Removing import
fallthrough eliminates the late-root witness. The checker rejects
unpaid key reservation, epoch-based allocation identity, a wrong
registry key, publication without a required recipe and loss of
progress fairness.

On Node v24.22.3, the public `renderToPipeableStream` and
`createFromNodeStream` fixture checked 48 productions (12 authors,
both result orders, accepting and pressured writes), and 144 reads.
Every production checks the exact five-row word, including whether
the second definition follows the root or the first result. The
pressured writes sample actual false returns and drains on a normal
Node Writable. The reads exercise eager subscriptions with bytewise
delivery, demand of the foreign reader first with rowwise delivery,
and coalesced delivery followed by clean EOF before demand. Before
and at row boundaries the eager route checks exactly which callbacks
have run. All reads check native kind, epochs, the entire Date
partition, registry values, own keys and repeated reference identity.
Build stamps and all six resolved artifact hashes matched the
R-092 manifest ([source checkout](0001-project-setup.guide.md#reading-source-evidence) `conformance/flight/flight-date-roundtrip/pin.json`).

B5 reran at 91,944 generated and 30,666 distinct states, with all
24 native traces conforming. B6 reran at 16,166 generated and 4,147
distinct states and 24 successful reads. These are complementary
slices of the same ordinary producer and observed-role contract,
not a product construction or a cutoff for unbounded DAGs. Mixed
constructors, streams, other symbol kinds, abnormal
close, renderer demand and untested compositions remain outside
the bounded ruling. B8 checks the nonfinite Date placement on its own.

## R-183

UNDOCUMENTED location-dependent loss for a
nonfinite Date. Nested record and array slots revive as null. A bare
result revives as a Date with a nonfinite time, from the `$Dnull` marker.
NaN, Infinity and -Infinity agree. A finite Date at epoch 0 keeps that
epoch in all three placements. The primary checks one step over 6 cells,
7 generated and 7 distinct states. The alternate checks 3 edge cells,
4 generated and 4 distinct states. Four mutants were rejected: the nested
null kept as a Date, the bare marker dropped, the finite epoch dropped,
and the location split collapsed. The pin and React 19.3.1 agree in
development and production. No release divergence was observed.
