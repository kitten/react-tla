# Q69 finite bound for the addressable acyclic Map/Set row

Revision of the candidate at `7261c7d`. This evidence uses the pinned production webpack Node
producer and consumer in [react.sha](../../react.sha), the registered-home
criterion of [LLP 0096](../../llp/0096-flight-wire-collections.explainer.md),
and the binary window and identity relation of
[LLP 0097](../../llp/0097-flight-wire-binary.explainer.md). The admission analysis
in `6bb4da4` distinguishes a completed constructor result from a source
registration. Here every Promise fulfills with a fresh ordinary record. The
Map and Set have fixed homes in their respective records. A nested Set, when
present, always has its home at a Map value slot in a private pair list. This
bound concerns the addressable row of the coverage matrix. The mixed
closed-outline ruling in [LLP 0117](../../llp/0117-flight-mixed-collections.explainer.md)
keeps its existing scope.

## Finite author and producer schedules

The root exposes three independent pending native Promises P, Q and R, with
a second path to P. P's record is `{holder:[map],path:{a,c}}`. Q's is
`{holder:{set},path:[b,c]}`. R's record is
`{copies:[set,{map}],path:[a,b,c]}`. Pipe on an accepting Node writable,
publish root while all three are pending, then settle one Promise per
completed batch, in P,Q,R or Q,P,R order. Each collection has two iteration
profiles. The base Map sequence is `[[a,value],[b,"second"]]` and the base Set
sequence is `[b,a,member]`. The reverse profile reverses its sequence before construction. The two
choices vary independently. The selector names in the table below are
relative to the named home row.

| Shape | Map value / third Set member | First binary homes |
| --- | --- | --- |
| Root anchor | c / c | Root slots `anchor:0:a`, `anchor:1:0`, `anchor:2:tail:0` |
| Direct outline | c / c | First pair list's key and value slots, or first member list's member indices |
| Nested outline | `new Set([{branch:[c]}])` / `{branch:[c]}` | a and b in first list. c in the nested Set's member list at `0:branch:0` if P retries first, or under the third authored Set member's `branch:0` if Q retries first |

Every author has three distinct binary objects of the same kind. The
window inventory is the 13 LLP 0097 tags, each at exactly 16 bytes. a and b
have equal windows and share backing for view kinds. c has a separate backing
and changes the first byte. View storage has an element-width
guard on each side, while ArrayBuffer owns exactly its bytes. The
windows include LF, comma and colon. These are successful binary window
profiles. Byte offset, backing identity and outside-window data are outside
the public relation. The product has 156 authors and 312 phased settlement schedules. Each word
has nine or ten rows.

## Source registration, wire and public observations

The [word recipe](flight-addressable-collection-row/words.mjs) reserves
IDs for root handles, outlines and binary definitions. It installs ordinary
homes before dispatch, starting at the registered root, an ordinary result
root, or a fresh synthetic outline root. Each extension follows a record
field or dense array index. This is the LLP 0096 source induction through
retry, outlined roots and ordinary descent, including registration before
native dispatch. The binary definition IDs provide input values for their
defining ordinary slots. Later reads reference the slots that retained
those identities. In particular, R's reads end at P's and Q's registered
constructor slots. The underlying pair and member lists have distinct
IDs. All strong reads refer to strictly earlier physical rows. Moving the
first leaf visits between outlines only changes the retained paths and
the numeric IDs. The positive production check compares every byte of every
captured phase with this independent recipe, including the actual
constructor and later path tokens. It checks that binary definitions
precede their model reads.

The [public replay](flight-addressable-collection-row/replay.mjs) passes
the unchanged bytes through the pinned Node client. It covers live bytewise
delivery with prefix grant checks, live offset slices, no subscription
until normal EOF, and early alias-only result demand followed by both
sibling demands after EOF. The alias-only route sends complete rows and
checks that R can grant before either sibling is subscribed. With all
results demanded early, neither sibling waits for the other sibling's
result, even when its outline needs the earlier sibling's private list.
Root grants the handles without result debt. Every demanded owner grants
exactly once. The public graph comparison checks own field and array order,
native collection brands and ordered lists, lookup, binary prototypes and
exact windows, and a bijection of authored and revived allocations across
root and all three outcomes. The bijection tests sharing and separation
even when payloads coincide and when the same constructors are reached
through R.

The proposed byte-to-row correspondence for FIFO cuts of these exact
words uses the framing explanations of LLP 0100 B1 and LLP 0097 B2. Every binary row carries 16
payload bytes and completes when its last payload byte arrives. A transport callback can span several modeled
receipts. Partial bytes with no complete occurrence project to stuttering.
The ordered-window and allocation relation of LLP 0097 applies at each
binary definition. With these leaves installed, induction on the
backward row dependencies uses LLP 0096 B2 for retained initialization and
destination writes, then the B1 ordered constructor step. This explains the proposed transfer to other FIFO partitions of the fixed
words. The row model checks service at whole-row milestones, and the public
replay checks authored observations up to allocation renaming on the
listed schedules.

## Completion check

The [checker](flight-addressable-collection-row/check.mjs) projects each
exact recipe to physical positions, strong reads, binary installations
and public owner roles. Five distinct graphs result. Kind, bytes and order
remain in the concrete replay and source argument. The
[TLA model](../../tree/l4/flight-wire/FlightAddressableCollectionRow.tla)
checks the scheduling projection. It permits independent publication of
successive rows, FIFO receipt, initialization in any dependency-ready
order, and demand and grant, including after EOF. Enabling eager
initialization anywhere in that order overapproximates the decoder's
demand-driven initialization. Binary receipt means installed occurrence.
The initial graph fixes the chosen valid producer schedule and completed
word. Each grant requires demand and a ready row. The dependency checks
exclude result debt at the root and between siblings and require both
sibling writers for the alias result. With fair transport and service and eventual demand of all four public
owners, all four grants and EOF must occur. The model gives separate weak
fairness to transport (publication, delivery and EOF), service
(initialization and grant), and demand. Every step strictly advances finite monotone state. The terminal state
is intentional and the invariant checks for enabled progress elsewhere.
This assumes successful delivery and fair service of enabled work, with
no bound on latency.

[LLP 0243](../../llp/0243-flight-addressable-collection-bound.explainer.md)
pairs the configured properties. The checker verifies that the checked-in
graphs equal the recipe projection, then runs the default config and three
single-fault controls. Receipt past the published prefix violates
`Publication`. Initialization with unavailable dependencies violates
`Readiness`. Removing service fairness while retaining transport and
demand fairness admits stuttering and violates `Finishes`.

On the successful bytewise run of each word, the observation controls reverse
Map iteration, reverse Set iteration, and replace R's path to a with a
same-kind, byte-identical fresh allocation. Each perturbation is applied
independently and rejected by the corresponding order or identity assertion.
The controls operate on decoded values from unchanged successful words.

Native everystate 0.4.7 exhausted 27,461 generated and 7,972 distinct
states with zero queued. Node v24.22.3 completed 1,248 positive replays and 936 oracle controls.
The aggregate SHA-256 of the 312 lowercase per-word SHA-256s in runner
order, each followed by LF, is
`d66b2bba349d3b2dab0c60a1dce52076de62612a4df4801000884576daf7adde`.
The replay verifies the build stamps and resolved production bundle hashes
against the existing [pin manifest](flight-date-roundtrip/pin.json).

## Proposed exact Q69 ruling

> Admit a finite Q69 producer witness and W bound in pinned webpack Node
> production for precisely the 312 phased schedules above. Preserve the
> ordered Map/Set constructors, their registered destinations and path
> identities, and the thirteen binary kinds at the single 16-byte window size
> in the specified key, member and value roles. Every shared identity has
> an actual retained registration in each compared walk. Each of the
> corresponding words has checked FIFO receipt at whole-row boundaries
> with normal EOF and fair completion of the four grants. The replay
> covers the concrete byte cuts and demand schedules listed above.
> The transfer to arbitrary byte cuts remains proposed. This extends the
> finite evidence for the LLP 0096/0097 addressable acyclic row. Retain the
> LLP 0096 B3 and LLP 0117 B4 rulings, the bare-result admission boundary,
> and existing Q62 outcomes.

Ordinary zero-width binary definitions remain open for this Q69 collection
family, including a transport cut immediately after the length comma and the
resulting installation timing relative to later model rows and normal EOF.
This applies to ArrayBuffer, typed arrays and DataView in the ordinary
root/result and private-outline placements. Empty native Map/Set inputs have
their existing rulings, including LLP 0096 B3.

Further residuals include other collection lengths and permutations,
nesting and sharing topologies, mixed binary kinds within a word, other
positive window sizes, broader scalar or nonbinary key/member/value
inventories, and different settlement, batching or writable service
profiles. Bare constructor results require their own admission argument.
This family establishes a finite bound with the listed premises.

## Reproduction

Set `repo` to the evidence checkout and run from the existing lock-matched
dependency and artifact checkout.

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  "$repo/docs/support/flight-addressable-collection-row/check.mjs"
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec \
  node --conditions=react-server \
  "$repo/docs/support/flight-addressable-collection-row/replay.mjs" "$PWD"
```
