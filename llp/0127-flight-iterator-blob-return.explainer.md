# Blob-bearing returns of finite single-shot Flight iterators

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

Extend [LLP 0126](0126-flight-iterator-producer.explainer.md) by one
late-capable return dependency at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. Use
[LLP 0101](0101-flight-ordered-completion.explainer.md) for the Blob
writer precedent and [LLP 0110](0110-flight-iterator-service.explainer.md)
for indexed service. This is a source explanation, not an inference from
LLP 0101's bounded model or fixtures.

## Behaviour

### B1: Fix the authored outcome before delivery

Prose-only. Keep LLP 0126's single handle, ordinary finite yields,
fresh disjoint trees, production flags, and both in-range slot
premises. The explicit non-undefined return is a fresh native Blob
or an otherwise ordinary return tree with exactly one such leaf.
Fix its bytes, normalized type (the value of its native `type`
getter), and position before scheduling. The observation at that
position is a native Blob with those bytes and type, not reader
chunk boundaries, intermediate view identities, or the input
array. The remaining projection is LLP 0126's.

Assume the unmodified native Blob and default reader, without
subclasses or hooks, supply a successful finite list of ordinary
Uint8Array windows followed by done. Require fresh view identities
disjoint from each other and the authored data, with stable windows
until output takes their bytes. The empty list and zero-length
windows need no special writer. The host premise is that their
ordered concatenation equals the Blob's bytes, and native client
construction from those byte windows and the already normalized
type preserves those observations. No particular partition, number
of windows or read completion time follows from the Flight source.

### B2: Separate the return outline from its input model

Prose-only. Start, root and all yield blocks are unchanged. In the
done reaction the server allocates return outline `u` and retries
it synchronously before appending `C` at the handle ID. In the
ordinary task-root pass the root's own dedupe entry does not short
circuit rendering. Whether at the root or a fresh nested leaf,
the native Blob dispatch calls `serializeBlob`. It allocates a
different ordinary task `b` with model `[blob.type]`, starts the
reader, and immediately returns the marker `$B<b>` (IDs in hex).
It does not suspend the outline. A Blob at the root emits a JSON
string containing that marker as the model at `u`, not a direct
length frame. A nested marker goes in the enclosing model.
Ordinary definitions for `u` still precede it. The payload of
`C` is the JSON string of the ordinary by-value reference to
`u`, not the Blob marker.

Each non-done reader reaction pushes a window and issues the next
read. On the successful read path only done removes the abort listener
and pings `b`. Native
Promise reactions do not reenter the synchronous done reaction of
the generator. Consequently here the append of `C` precedes even
the Blob task's ping and its eventual output. This does not force
a demand or a public observation between those outputs. On retry,
the now complete dense array is an ordinary unkeyed model. Its
type is an ordinary string and its parts are walked in index order.
For each fresh part the ordinary Uint8Array branch allocates a
definition and appends its `o` pair before placing its by-value
marker in the array. The optional long-type definition and all part
definitions precede the model at `b`. Thus the regular FIFO word
has the following block order, regardless of flush batching.

```text
start, root, yield blocks, ordinary return definitions, model u, C,
optional type definition, part definitions in reader order, model b
```

Only yield occurrences and `C` assign iterator slots. The
terminal exclusively owns `n+1` even when its input has yet to
arrive. Model `b` is an independent writer, not another terminal.

### B3: Account for the completed part list and every word

Prose-only. For each admitted successful reader list of length
`m`, require `1 + m <= 2^32 - 1` so the producer can store type
and all windows as actual array positions. Let `D` and `J`
be LLP 0126's ordinary definition and direct item counts, with
the Blob omitted from `D`. Let `H` be one if the synthetic
type field takes the ordinary long-text branch (at least 1024
UTF-16 units), zero otherwise. The new maximum allocated ID is
`3 + D + m + H`: root is zero, and the handle, outline and Blob
input get one ID each, then the counts include each distinct
definition once regardless of their relative IDs. Require that
maximum and every length field be at most `2^31 - 1`. A part
length is its window byte length, not its backing length or the
total Blob size. The optional type definition has its own UTF-8
byte length and the other fields keep LLP 0126's rules. This is a
test of each possible successful word in scope, not a bound on
total wire bytes or a claim that Flight predicts the read list.

The lifetime pending charge and debit count is
`5 + n + J + 2(D + m + H)`. The five are root, start, stop,
the return outline and the Blob input task. Each item adds one,
a direct item adds one more for its header, and each definition
adds two (definition reservation plus header). Part accumulation
adds no pending units until serialization reserves definitions.
The Blob task's one unit is owed during the entire read loop,
including if the stop has already flushed. The field and array
bounds make the formula and its prefixes exact JS integers. Also
assume successful representable intermediate storage, native and
JS allocation, serialization (including host string limits),
scheduled producer work, and Node writer, drain/resume and end
service. Field representability alone does not ensure any of these.

Both parts of a regular pair are submitted in order before the
capacity cut, with no debit for the sentinel. Prefix submission,
Node staging and final flush preserve the word as in LLP 0126.
Zero debt permits normal end with an active destination, but
does not establish receipt. Under full retained, stable, in-order
byte delivery, LLP 0100 explains the proposed framing transfer across partitions.
Each empty definition has its referencing model later (`b` for
an empty part); an empty direct yield still has `C`. The next
nonempty input dispatches the zero-length frame without taking
the successor's first byte, even if the comma ended a slice.
Model JSON escapes literal LF, and normal EOF is not a delimiter
that completes a missing frame.

### B4: Install definitions before lookup and grant the model in place

Prose-only. The original start installation and yield proof are
unchanged. The return dependency graph runs from the terminal
to `u`, then to the ordinary definitions and the Blob map at
`b`, which reads only its own definitions. This graph is acyclic
by writer role, not by append rank. Neither `C` nor `u`
looks up any part ID: `$B` calls `getOutlinedModel` with
`createBlob` for the input model. The part IDs are fresh and
occur as references only inside that input recipe. Thus each
`o` dispatch (merge slices if needed, otherwise use the completed
byte view) installs through `resolveBuffer` before first lookup.
The optional text definition and the old ordinary definitions
likewise install before their readers. No pending listener relies
on replacement by a text or binary row.

Early subscribed demand may initialize the terminal recipe before
`b` arrives. The lookup of retained `u` initializes it, and
reviving `$B` in that model waits on the pending chunk at `b`.
The terminal in turn waits on `u`, not on another slot. Dispatch
of the ordinary model at `b` resolves that same pending chunk
in place, initializing and waking its attached dependencies.
Revival finds all parts installed. The reference continuation
applies `new Blob(model.slice(1), {type: model[0]})`, fills
the waiting destination (including the model-root destination
when the return is the Blob itself), and releases the dependent
handler. This allows `u` and then the terminal recipe to finish.
Without prior demand the model at `b` is retained. Demand after
its arrival can initialize the same graph synchronously from
the installed recipes, without a missing-input wait. Reserving
a slot is not by itself a subscription or a settlement.

### B5: Compose the grant with indexed demand and normal EOF

Prose-only. LLP 0110's in-range induction, with the synchronous
listener clarification in LLP 0126 B4, applies to the unchanged
controller. The return is assigned at `C` whether demand has
reserved its slot or not. Its grant needs the Blob input recipe.
Reserved extras are filled by the close loop, which does not
await that grant. Unread designated slots are still selected
before the closed-boundary fast path, whose extra invocations
need no physical index advance. No extra carries the Blob, and
one may settle while the return is blocked. A returning fill
listener can synchronously select a later slot but cannot take
the filled slot or change the close loop's remaining write work.

Normal client readable end follows full input delivery in the
assumed service. It invokes response close, not the server
destination.end().
At that point no required wire ID is still missing. The client
EOF sweep does not reject retained resolved models or fill
iterator-result slots, and its error route to the installed
controller sees the closed latch. The retained root and indexed
results therefore allow first or further demand after EOF.
Receipt, grant, settlement and ordered observation are distinct.
The observed prefix is invocation-indexed, not callback order.
Assume serviced generator outcomes, reads and task retries,
delivery without reentrant parser dispatch, retained response
and stable input, successful initialization and returning wake
listeners, and eventual service of issued subscriptions and
observations. With demand and service through `n+1`, the proposed transfer uses
LLP 0110 to characterize the full observed prefix.
Without that demand, its indexed ready and observed prefixes
remain distinct. EOF supplies neither a value nor a demand.

<a id="b6"></a>
### B6: Distinguish a terminal marker from a complete Blob return

TLA tree/l4/flight-wire/TraceMixedBlobs.tla#ReturnLeaves

Use [LLP 0159 B40](0159-flight-blob-root-fields.explainer.md#b40).
With Promise first the close is row 9 for repeated leaves or 11
for fresh pairs and the return needs the last row. In the other
order close is row 6 and the return needs row 14 or 18 respectively.
An early surplus read completes at close or
at root demand if later. Check return bytes 66 and 65, allowing only
the specific missing second alias of [LLP 0158 B38](0158-flight-blob-leaves-mixed-root.explainer.md#b38).

## Sources

- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- Return and independent Blob task:
  `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5038@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:3433@f732f2ad70f3`.
- Reservations, pair emission and drain:
  `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`,
  and `Source packages/react-server/src/ReactFlightServer.js:8261@f732f2ad70f3`.
  LLP 0126 B3 supplies the ordinary accounting and Node framing sources.
- Native row installation and ordinary model revival:
  `Source packages/react-client/src/ReactFlightClient.js:5859@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:2902@f732f2ad70f3`.
- Indexed assignment and normal close:
  `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1539@f732f2ad70f3`,
  and `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`.

## Invariants

Only the local terminal owns the return. Every replacement-style
definition installs before lookup. The late-capable Blob input
grants via an ordinary recipe without changing slot ownership.
The open service correspondence requires each demanded result to
retain its own done flag and authored projection.

## Model

Prose-only composition. No new finite model. This does not cover
Blobs in yields (see [LLP 0128](0128-flight-iterator-blob-yields.explainer.md)),
multiple or shared Blob leaves in the return, custom or
unsuccessful readers, out-of-range storage, other transports or
profiles, or the full grammar or renderer claim.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-blobs` checks sixteen deliveries. Early return and partial content violate `ReturnLeaves`. These are R-129 observations.

Run static LLP reference and pairing checks on the exact committed
archive. Seal that archive, the scoped pinned React source, check
logs and the verified LLP 0126 storage-audit evidence manifest
(SHA256SUMS digest
`d45c5e8ed95be68555777af5f5955fec9e484f45772a5a64e088b2b9ed6ca77b`).
No runtime, wire, boundary or model probes are part of this source explanation.
