# Flight production synchronous distinct iterable

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

At React `f732f2ad70f3334c7631b4cf7da413b0471521ea`, certify an
unkeyed synchronous iterable whose selected iterator is a different
object. For finite scalar yields and object yields with earlier
ordinary homes, the client observes one retained dense array at the
iterable's field, including through a later alias. The array is a
repeatable iterable, not the native cursor of
[LLP 0131](0131-flight-sync-self-iterator.explainer.md) or the
controller-backed sequence of [LLP 0130](0130-flight-repeatable-iterator.explainer.md).

## Behaviour

### B1: Select the branch and preserve its order

Prose-only. The ordinary root task reserves ID 0 and registers its
root. In the root's own-field walk, visit an ordinary data prefix,
then the fresh iterable at `sequence`, then the ordinary tail. The
prefix walks each new ordinary object before moving to the next field,
registering stable paths and reusing existing entries. Thus each
admitted object yield already has a home at its first materialization
in the prefix, not at another alias or an unfinished writer.

At `sequence`, the ordinary object path registration records
`$0:sequence` for the iterable before method dispatch. The earlier
special-value branches do not apply. `getIteratorFn` selects its
callable native-symbol method and the server calls it once with the
iterable as receiver. The different result takes
`renderFragment(request, task, Array.from(iterator))`. Array.from
calls the selected iterator's own iteration method with that iterator
as receiver, then calls next exactly n+1 times for n yields. Only
not-done values enter the fresh dense snapshot, in order, including
undefined as an actual element. The first done result's value is
not read by Array.from and does not enter the wire. No next call
recursively renders a yield under the protocol premises.

In production with null key path and no implicit-slot context,
renderFragment returns the snapshot itself. There is no element
tuple, extra task, or iterator marker. The ordinary walker takes the
returned array and resolves each index with **the snapshot as parent**.
It builds a separate JSON-ready array and embeds it in the root.
Neither array is made a task root, and the walk does not re-enter
object registration on the returned snapshot. The iterable keeps
its own `$0:sequence` entry. A later direct field alias reuses that
entry without calling the iterator method again.

### B2: Discharge every index without a new object home

Prose-only. Each scalar index takes the ordinary scalar path. Each
admitted object index takes the existing-entry return before the
parent-path test. The object is not the model root and takes no
thenable or special-reference branch. The marker names the object's
prefix home (for example `$0:prefix:record`), never an address inside
the snapshot. Repeating an object at different indices repeats its
reference, not its fields or its leaf-definition emissions.

First-seen object yields do not satisfy this certificate. The
snapshot has no written-object entry, so the ordinary parent-path
test cannot register a first-seen object at its index, even though
the index is numeric and the enclosing iterable has an entry. In
particular, a fresh plain record with only scalar fields, yielded
twice with no independent prefix visit, is walked twice and yields
two inline records. Decoding allocates two shells, so the admitted
alias-reflection statement would be false on that extension. A
single first-seen yield without an identity comparison is not shown
to fail, but is outside the stable-home premise. No subsequent
ordinary registration retroactively changes an already walked
index. No deferred or open writer rule or identity waiver is used.

### B3: Count reservations and derive the byte word

Prose-only. Follow the full root walk in order, inserting the scalar
index slots at `sequence`. Induct over this walk using the ordinary
registration and leaf rules of
[LLP 0107](0107-flight-ordinary-certificate.explainer.md). Count B,
the distinct binary identities first materialized in the ordinary
prefix or tail, and L, the actual text slots with at least 1024
UTF-16 code units, including long scalar yield slots. An ordinary
alias or object yield adds no new slots, while equal long strings
in separate materialized slots each count. Every scalar not
outlined as text spends zero, as do the iterable and its alias.
There are no other reserving branches in this profile.

The inventory has 1 + B + L IDs, with maximum B + L. The root
costs one main pending unit, each binary or long-text definition
one reservation plus one header unit, for total charge
1 + 2(B + L). The regular FIFO contains the prefix definitions,
the long yield-text definitions in index order, the tail
definitions, and then the root model. Each group follows its walk
order, skipping already materialized identities. A definition is
hex ID, colon, tag, hex byte length, comma, and exactly that many
body bytes. The root is `0:` plus JSON and a newline. There is no
fragment row, start, item, C or return row, including at n=0.
Regular flush consumes exactly one unit per model and two per
atomic definition pair. Fully servicing the queue leaves zero debt.

Bound each ID and declared body byte length by 2^31−1. Each
definition is installed before the root that refers to it. A
zero-byte binary body always has later nonempty input from at
least the root row, so the comma-cut case of
[LLP 0100](0100-flight-row-completion.explainer.md) dispatches it
without spending the first succeeding byte. Apply that byte
framing induction to the derived inventory for every complete
FIFO byte partition. The Node entry point's string callback route
is not part of the claim.

### B4: Publish the array and all its aliases from the root

Prose-only. The only foreign inputs demanded by root revival are
the already installed fresh text and binary definitions. No prior
model or user lookup can name their fresh IDs before receipt.
The JSON parser allocates a fresh array in the root at `sequence`.
Array revival writes each index in place, even for undefined, and
returns the same array. No admitted element can revive to the
element-tuple sentinel. There is no constructor mapper at this
field and no private outline to initialize. The result is not
a client version of the selected server iterator.

For a same-row marker the reader temporarily waits on the blocked
root being initialized. At parse completion the handler records
that root and its revived value. The direct same-chunk check in
the ordinary local patch argument of LLP 0107 releases the wait
against that value. At a yielded object marker the source path
runs only through prefix materialization shells and ends at such
a shell or an already installed native binary object. For a later
`$0:sequence` marker the source is the revived array itself, not
one of its indices. In both cases the own path exists and its
identity is final before any patch, even if the referenced object's
contents still have local patch destinations. The ordinary
`createModel` mapper returns that exact object. The patch fills
its own destination and pays one dependency without touching any
source path. In particular the alias need not wait on any index
patch or inspect an unfilled index. No observer gets the partially
filled array: all local patches finish before root publication.
This uses neither a foreign cycle grant nor a deferred writer.

An early public subscription owns a pending root that resolves in
place, with initialization when the model is received. A late
subscription can initialize the retained root recipe after normal
end, or read the initialized value if already serviced. There is
no controller on these entries and close neither erases their
recipes and values nor supplies any missing input. The proposed comparison requires the same ready home graph in both
routes and allows iteration without further transport once ready. Receipt or EOF alone is not a drain.

### B5: Preserve and reflect the complete observation

Prose-only. Associate each authored ordinary object with the
decoded shell or binary value of its first materialization.
Associate the iterable with the array in the revived field. These
homes are distinct for distinct authored identities. Registration
and the reuse test are by object identity, not contents. Each new
inline shell is allocated separately, each binary identity has its
own definition value, and the iterable's field has its own array
even if its elements equal those of an ordinary authored array.
The proposed walk and patch correspondence tracks the home at
every observed object position, including yielded occurrences
and the later iterable alias. The target comparison equates reference observations exactly when
their authored identities agree.

The result has n own indices in order. For each fresh native
array cursor, induction on k shows that its first k not-done calls
have read exactly indices 0 through k−1, with the ordinary scalar
projection or corresponding home at each index. The call at n
returns done/undefined from local array exhaustion. A separately
obtained cursor through the alias starts at zero and reads the
same retained array, not an independently reconstructed iterable.
Neither drain re-enumerates the producer. Cursor and result-wrapper
identity are not compared to server protocol internals.

For example, put distinct equal-content records a and b in the
prefix and yield a, undefined, b, a, then return a separate value.
With a later alias to the iterable, both fields hold the same
length-four array with an own index 1. Indices 0 and 3 share
the prefix a and differ from index 2, which shares prefix b.
Each full drain ends with done/undefined. This follows from the
source walk and is not a replay.

Pair complete early and late observations by authored identity,
not JS equality across responses. The proposed pair comparison requires agreement of the ordinary data
projection, array shape, actual drain and alias partition. LLP 0131 B6
provides the finite author and replay evidence. The wider concrete
transfer across slicing and service remains open. This is
a completed data observation, not an elapsed-time or renderer
statement.

<a id="b6"></a>
### B6: Drain independent synchronous cursors through the same aliases

TLA tree/l4/flight-wire/TraceSyncDrains.tla#DistinctCursor

Change [LLP 0131 B7](0131-flight-sync-self-iterator.explainer.md#b7)
to a source whose iterator method returns a separate cursor. Require
one factory call and one iteration method call on that cursor. All
three client paths now share one array placed inline. Opening two
iterators yields distinct cursors. After one step of the first, the
second drains the full snapshot. The first then drains its own suffix
and a third traversal delivers the whole snapshot again. Check the
same seven lengths, terminal getter trap, producer and demand cuts.

## Boundary contract

Use LLP 0107's main-only nonprofiling production profile, ordinary
own-path restrictions, ordinary scalar/binary projection,
immutable aligned binary windows and eventual successful service.
Exclude Promises, other constructors and iterators, ledgers,
diagnostics, tee, registration, contextual work and custom
serialization. The sole exception to the ordinary object profile
is the designated noncallable iterable and its private protocol.
The ordinary data form a finite acyclic graph without edges into
the root or iterable, except for the designated later direct
iterable alias. The root is a fresh plain record with an ordinary
prefix before `sequence` in actual enumeration order. The prefix
may be empty for scalar-only yields. All yielded objects have
stable first-materialization homes in this prefix. Ordinary tail
data may share those homes. Keep the chosen field and alias names
ordinary and unambiguous.

Use unmodified relevant intrinsics and stable protocol methods.
The iterable has a callable native `Symbol.iterator` whose
result is a distinct noncallable object. That result itself has a
callable native `Symbol.iterator` returning itself and a stable
synchronous next protocol, such as an unmodified generator.
These conditions ensure both method selection and Array.from's
iterator consumption, not an array-like fallback. The outer iterable takes no earlier special branch. The selected
iterator is input to Array.from, not a separately visited model. No reentry, external enumeration,
mutation, or observable protocol effects beyond private cursor
advancement. Neither protocol object's private state nor the done
result is an authored data site.

Require representable dense arrays (length at most 2^32−1)
and successful allocation, walking, framing and decoding,
including stack, buffer and string capacity. Feed intact ordered
main bytes to the Node client's byte-input branch, with no
encoding conversion or string chunks. Require full flush, receipt,
normal non-partial end, a retained response or published root,
successful root service and actual fresh-cursor drains through
first done. No failed, interrupted or resumed runs are covered.
These premises do not restrict all-order coverage's schedule quantifier.

## Sources

- OBSERVED B6, `Source packages/react-server/src/ReactFlightServer.js:5205@bd1b10d8245d`.

- Method selection, path registration and the distinct branch are
  `Source packages/shared/ReactSymbols.js:57@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5001@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5175@f732f2ad70f3`.
  Fragment return and array traversal are in that server file at
  `Source packages/react-server/src/ReactFlightServer.js:2656@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:3657@f732f2ad70f3`.
- Root accounting and FIFO service use LLP 0107's audited sites,
  including `Source packages/react-server/src/ReactFlightServer.js:3505@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`.
- Node byte input is
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`.
  Revival, ordinary reference mapping and local publication are
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3367@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2974@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:1234@f732f2ad70f3`.
  Normal close uses the sweep at
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`.

## Invariants

One producer enumeration, one dense retained root destination and
one home per admitted authored identity. All reference destinations
are filled before root publication. Complete drains preserve index
order, scalar data and the alias partition in both directions.

## Model

The finite walk, reservation accounting, byte-framing composition,
local patch argument and native cursor induction are a source explanation.
There is no cutoff for that broader source claim.

[LLP 0131 B6](0131-flight-sync-self-iterator.explainer.md#b6-exhaust-the-finite-synchronous-iterator-pair)
adds bounded shared model and public API evidence for three exact
distinct authors. They retain a dense array at the root's iterable
field and reuse it for a later alias, with two fresh native drains
through done. The only checked object yields are the two equal-content
records already homed in earlier root fields. This is a finite slice
and does not give first-seen object yields a home or extend B1–B5.

## Rulings

Finite verification records the six exact [B6 profiles](0131-flight-sync-self-iterator.explainer.md#b6-exhaust-the-finite-synchronous-iterator-pair)
only. Both broader producer rows stay open.

Surplus-read failure remains a counted FAIL with its exact allowance. All-order coverage is open without a
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the counted
failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight sync-drains` checks 28 distinct-iterator deliveries. Missing factory, shared cursor and lost suffix violate `DistinctCursor`. These are R-129 observations.

Use the exact committed archive and scoped pinned React blobs for
the source audit, and scoped static LLP reference and pairing checks.
See the [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
for remaining producer, decoder and renderer obligations.
