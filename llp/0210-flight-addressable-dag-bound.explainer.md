# Addressable ordinary DAGs with two Promise roles

**Type:** Explainer
**Status:** Draft
**Systems:** Flight producer, Node FIFO delivery and ordinary reader
**Date:** 2026-12-11

## Intent and status

Compare two fixed authors for the addressable ordinary DAG matrix row.
One makes the shared allocation's first address depend on which task
publishes first. The other fixes that address in the root. Both require
identity and role observations that a content-only comparison misses.

## Behaviour

### B1: Publish the root and exactly one model per successful Promise

Use the experimental webpack Node production build at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, with two fresh native
Promises, normal Node transport, an accepting sink, and no other writer
or diagnostic output. In both authors `handles = [p, p, q, q]`. The
fresh records `local` and `shared` both contain exactly
`{value: '$🍐'}` but are distinct. The fixed fulfillment for each
Promise is a fresh `{label, items: [shared, shared]}` with label
`'p'` or `'q'` respectively. The two authors are:

| Author | Root | Ordinary shared address |
| --- | --- | --- |
| Floating | `{handles, nodes: [local, local]}` | First result's `items:0` |
| Rooted | `[handles, [local, local, shared]]` | Root's `1:2` |

The root walk reserves task 1 for `p` and task 2 for `q`, independent
of the publication order. Repeated handle tokens add no result writer.
Each of the four words starts with row 0 and then has rows 1 and 2 in
one of the two publication orders. A second occurrence of the local
record points to its inline root site. In the floating author the
first result creates the inline shared site, the second position in
that same result points to it, and both positions in the later result
point to it. In the rooted author all four result positions point to
the root site. All four complete words fit below a single 4096-byte
Node view. The ordinary sink can offer a prefix in one flush or
extend it by a later flush. Normal close follows the offer of all three rows and client EOF follows
complete FIFO receipt.

TLA tree/l4/flight-wire/FlightAddressableDAG.tla#FIFO

### B2: Read by authored role and preserve the identity partition

Demand the root once and register one subscription through each of
the four exposed handle positions. The two occurrences of each handle
are identical and the handles for different tasks are distinct.
Each subscription gets its role's result, not the first result to
finish. Two subscriptions to one task receive the same outer result
record, and distinct tasks have distinct outer results. All four
result item pairs refer to the same shared record, distinct from the
equally valued local record. The two local sites in the root retain
one identity. The rooted case also retains the shared identity across
the root and both results. Plain record fields and dense indices
preserve their shape and the escaped scalar retains its code units.

TLA tree/l4/flight-wire/FlightAddressableDAG.tla#Roles

TLA tree/l4/flight-wire/FlightAddressableDAG.tla#Identity

### B3: Complete the designated observations across normal EOF

Service both native settlements and the offered FIFO stream. The root
and result demands can be early or late, with individual result
demands allowed only after root exposure. Successful service includes
normal EOF and every designated callback. EOF cannot erase an
undemanded complete recipe and is not itself callback delivery.

TLA tree/l4/flight-wire/FlightAddressableDAG.tla#Complete

## Sources

[LLP 0107](0107-flight-ordinary-certificate.explainer.md) and
[LLP 0112 B2](0112-flight-ordinary-end-to-end.explainer.md#b2-proposed-ordinary-source-correspondence)
give ordinary producer and reader correspondence, including registration
before later references and authored allocation naming across schedules.
[LLP 0100](0100-flight-row-completion.explainer.md) supplies the byte
framing boundary. The public replay uses the pinned production loader
and checks the exact words, model results and identity against the
stamped build without adding source hooks.

## Invariants

- INV-ADDRESSABLE-FIFO TLA tree/l4/flight-wire/FlightAddressableDAG.tla#FIFO
- INV-ADDRESSABLE-ROLES TLA tree/l4/flight-wire/FlightAddressableDAG.tla#Roles
- INV-ADDRESSABLE-IDENTITY TLA tree/l4/flight-wire/FlightAddressableDAG.tla#Identity

## Model

Settlement and publication are separate. Either settlement can precede
root publication, and either successful retry can publish first once
settled. Root discovery is one abstract step. The ordered word fixes
both the task IDs and the inline destination addresses. Recipes encode
ordinary alias destinations as row/site pairs. A matching self-address
denotes materialization. A non-self address must select an inline
allocation, not a chain of patched slots. The same-row case uses a
ready inline identity within the recipe being revived. In the
cross-row case the allocation is in an earlier retained recipe and
no previous user demand of that owner is required.

Receipt counts complete rows, not bytes. Erase deliveries that complete
no row and replace each other FIFO delivery with its positive row-prefix
extension. These words contain only untagged newline-delimited models. The
proposed parser transfer uses LLP 0100 to explain split independence,
including cuts within the UTF-8 scalar. The model admits each
row-prefix extension, including coalescing all rows. Partial parser-buffer states,
flush microsteps and synchronous callback segmentation are not separate
state. The pinned replays test the concrete seam for all two-piece
partitions and selected other partitions, not every concrete partition.

The model compares opaque handle and outer result owners by row ID
and inner identities by inline address. Canonicalization of runtime
chunks and outer result objects, exact fields and payloads, and
escaping are source-replay observations, not independent machinery
in this model. Several grants at one callback boundary can instead
interleave in the abstraction. Service uses weak fairness of the
disjunction of changing actions. Every changing step advances a finite
one-shot flag, publication or prefix, settlement, demand or grant. A
non-complete maximal prefix has an enabled successor in the checked
graph. This is an owed-service premise, not a proof of Node queue
fairness or arbitrary user callback behavior.

`FlightAddressableDAG.cfg` checks `Rooted = FALSE`. The standalone
launcher also checks `Rooted = TRUE` with the same properties.
`FIFO` compares the receipt, offer and publication prefixes and
requires each non-root publication to be a fresh settled task.
`Roles` checks the root's handle vector and the owner of every grant.
`Identity` checks the root's inline addresses and each granted result's
two item addresses. Both result publication orders and grants before or
after EOF are reachable. In the floating case, a later publication can
grant first once the earlier recipe is visible. In the rooted case,
the root supplies the shared address before either result is published.
`Complete` requires EOF plus all five grants under `Spec`.

## Rulings

[Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) records bounded producer and observed-role closure for only the two authors and four words
above, their FIFO row-prefix schedules, and the five designated
observations under normal accepting Node service. This is separate
from a cutoff for the matrix row. It neither changes the shared ruling
nor proves the general producer and reader composition. In particular
other author shapes, counts, leaves and paths, nested new Promise
discovery, pressure and stopped lanes, other modes and hosts, abnormal
end, and arbitrary consumer or renderer demand are residual. The replay
does not observe internal task counters or model host microtasks.

## Verification and completion

```sh
pnpm --offline --config.verify-deps-before-run=false flight addressable-dag -- <new-report-dir> <native-everystate>
pnpm --offline --config.verify-deps-before-run=false flight addressable-dag-source --mode production -- <stamped-.react-dir>
pnpm --offline --config.verify-deps-before-run=false check llp-refs
pnpm --offline --config.verify-deps-before-run=false check pairing
pnpm --offline --config.verify-deps-before-run=false check --only FlightAddressableDAG
```

Everystate 0.4.7 exhausted 4,653 generated and 1,334 distinct states at
depth 21 for each author, including the temporal check, with all
positive actions exercised. Five separate mutations are rejected:
split shared and merge equal by Identity, swap roles by Roles,
premature close by FIFO, and denial of the fourth callback by Complete.
Five witness counterexamples demonstrate the two opposite
publication/first-grant combinations, publication before pipe,
all result demands pending at the root prefix, and EOF before any
demand. The witness runs do not substitute for the exhaustive checks.

The pinned source driver ran eight productions and 726 reader replays.
For each order it compares early and late pipe against the whole
expected word, then replays all two-piece cuts with mixed demand,
bytewise and coalesced delivery with early demand, and coalesced
delivery with all demands after clean EOF. The floating words are
82 + 58 + 52 bytes and the rooted words 79 + 44 + 44 bytes.
EOF, callback readiness and count, ordered shape, labels, handles,
and both outer and inner identity partitions are checked.

Use [the historical launcher recipe](0188-flight-dense-promise-alias.explainer.md#historical-source-replay)
with `check-flight-addressable-dag-source.mjs` for the following
production bundle SHA-256 digests. They were
`4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc`
for the server and
`a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076`
for the reader. The selected shared check ran the floating config and
all five registered mutations. Reference and pairing checks passed.
