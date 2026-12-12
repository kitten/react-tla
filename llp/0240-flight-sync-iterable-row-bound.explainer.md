# Successful synchronous iterable producer row bounds

**Type:** Explainer
**Status:** Draft
**Systems:** Q69, pinned webpack Node main production Flight

## Intent and status

Propose bounded producer and observed-role credit for the synchronous
self-iterator and distinct synchronous iterable rows. This extends the six
[LLP 0131 B6](0131-flight-sync-self-iterator.explainer.md#b6-exhaust-the-finite-synchronous-iterator-pair)
profiles. The bounds include binary and text definitions, competing ordinary
identity sites, and a positive first-seen record control for the distinct
branch. The control does not extend the identity-preserving row.

## Behaviour

### B1: Compare exact ordered producer words

Prose-only for repository pairing. The standalone
[model](../tree/l4/flight-wire/FlightSyncIterableBound.tla) checks
`Inventory`. The [fixture generator](../scripts/flight-sync-iterable-bound.mjs)
uses the following orders, where adjacency means successive yields.

| Parameter | Values |
| --- | --- |
| Yield order | empty, `u`, `zus`, `ab`, `aba`, `baa`, `ubuab`, `tata`, `efafe` |
| Scalar tokens | `u` undefined, `z` negative zero, `s` dollar-prefixed non-ASCII text, `t` repeated dollar and pear text (1026 UTF-16 units) |
| Object tokens | `a` and `b` distinct equal-content records, `e` empty Uint8Array, `f` a three-byte Uint8Array subwindow |
| Self layout | All nine orders, first root field is the iterator. Objects have later ordinary fields. |
| Distinct homed layout | All nine orders, all object homes before the iterable. |
| Distinct fresh and mixed layouts | Fresh covers the six orders containing a record and gives neither record an earlier home. Mixed covers the four orders containing both records and gives only `b` an earlier home. Non-prefix objects have later ordinary fields. Binary objects in these layouts remain prefix-homed. |

Every root has a later direct iterable alias and a fresh one-byte tail
definition. Every producer has a nonempty discarded return. Require the
exact factory/self-call sequence followed by n+1 next calls, including the
first done. Require the self outline at ID 1 and its constructor marker in
root ID 0. The distinct branch embeds the array at root ID 0 with no
outline. Both branches emit the ordinary alias to the root field. Binary
headers and bytes and long UTF-8 text definitions must match exactly, not
just the decoded payload. In particular the repeated long scalar consumes
two text slots. The self tail definition follows the outline even though
its ID exceeds the outline's. Distinct prefix binaries precede the root and
yield references do not emit them again. Neither branch emits item, terminal
or return rows.

### B2: Compare actual destinations, not equal contents

Prose-only for repository pairing. The standalone model checks
`Publication` and `Reads`. The public reader checks ordered root keys,
dense own indices for distinct, exact scalar and binary values, and the
complete ordinary alias partition at yield and root sites. In self, use
the alias after the first read, exhaust the one cursor and check that it
stays exhausted. In distinct, two fresh cursors over the one array have
independent indices. Both run through done/undefined. Draining does not
rerun the server protocol.

A distinct first-seen plain record has no registration at its synthetic
index. Compare `aba` and `baa` across the layouts. Repeating a fresh
record yields separate shells, also distinct from its subsequent tail
materialization. An earlier-homed record in the same array still shares
its root object. The replay requires this mixed partition explicitly.
Neither equality by content nor a blanket waiver for all distinct-array
identities would distinguish these cases.

### B3: Service a complete FIFO word before or after EOF

Prose-only for repository pairing. The standalone model checks
`Completes`. Offer the derived word in one producer job. Allow pipe before
or after offer, demand before or after receipt and EOF, and drain before
or after EOF. No publication is possible with a partial root or missing
definition. Close cannot substitute for root service or a read. The
bounded programs finish only after normal EOF and all designated reads.
For distinct the two cursor orders may interleave, with each cursor
advancing independently. For self the extra exhausted read follows the
first done.

## Sources

[LLP 0131 B1–B5](0131-flight-sync-self-iterator.explainer.md#behaviour)
gives the self snapshot and outline induction, definition accounting,
local patches and native cursor argument.
[LLP 0132 B1–B5](0132-flight-sync-distinct-iterable.explainer.md#behaviour)
supplies the distinct producer and reader steps and identifies the
unregistered snapshot parent. Its B3 charge applies to the homed
profiles, not a claim about all fresh object layouts. For these fresh
controls the unregistered objects have only one short scalar field.
Each visit adds an inline occurrence, not an ID or pending chunk. The
tail field is an ordinary first registration and does not change any
already emitted occurrence.

## Invariants

The exact FIFO word is offered only after the snapshot finishes. The
installed recipes are its dispatched prefix, and publication retains
one branch-specific destination with the correct identity partition.
Every serviced read observes its cursor's next expected step. Normal
EOF and completion of the read programs are separate obligations.

## Model

For a fixed word, classify receipt by dispatch frontier: before the
next complete row, or at/after its dispatch and before the following
row. The model has an optional partial state in each such interval and
allows jumping across any number of frontiers in one delivery.
[LLP 0100](0100-flight-row-completion.explainer.md) supplies the byte
framing induction. Use actual dispatch, not header end, for a zero-byte
body. At a cut after its comma the next nonempty bytes dispatch that
definition before consuming the succeeding row. All such bodies here
have succeeding bytes. Partial receipt never exposes a recipe or
changes a completed observation. End requires all rows. The checker
can interleave at abstract boundaries inside one concrete callback,
so some checked interleavings need not be concretely realizable.

The word oracle supplies row IDs and symbolic slot recipes to the model.
The latter compares slot identities with the independent expected role
partition. It does not execute the pinned serializer, parse JSON or
prove concrete flush accounting. Public replay compares bytes, parser
publication and actual JS identities. Whole words are 58–3535 bytes
under accepting Node service. There is no pressure stop or resume in
the bound. In the model every nonstuttering step advances a bounded
frontier, one-shot flag or cursor. Weak fairness of their union rules
out stopping with a successor enabled. This abstracts successful
service, not Node scheduler fairness.

**Reduction and limit.** The ordered snapshot reduces locally to an
append step or the first done, and the native reader to a present index
or exhaustion. The corresponding induction explains a candidate extension to other
lengths that would keep authored objects distinct and retain every
read. The checked composition remains at the fixed bound below.
For the admitted ordinary graph, LLPs 0131/0132 separately lift the
writer and patch arguments using registered paths and row rank. The
dispatch-frontier reduction above removes byte-split detail at each
fixed word. None of those is a Q60 cutoff for the full concrete
composition. Removing yields need not preserve the first registration,
leaf reservation and byte word, and removing a read need not preserve
a liveness failure. The finite check rules only the family it checks.
More strongly, no length reduction can turn first-seen repeated plain
records in the distinct branch into lawful examples of authored
identity preservation. The positive public run already exhibits the
different partition.

## Rulings

Proposed Q69 wording, separate from the shared ruling and counts.

1. **Successful synchronous self-iterator producer and observed-role
   row.** Eligible for bounded credit for the nine self authors in B1,
   at the pinned webpack Node main production public API, under the
   full accepting FIFO and normal-end service and designated drains in
   B2–B3. The exact checked scope includes the ordinary yield-to-tail
   identities and aliases, ordered binary/text definitions, and one
   retained non-restarting cursor. The broader admitted source explanation
   remains LLP 0131. Other object graphs, leaf shapes, placements,
   protocol effects, pressure, configurations and arbitrary client work
   are not closed by this check.
2. **Successful distinct synchronous iterable producer and observed-role
   row.** Eligible for bounded credit for the nine homed authors in B1
   under the same service, with distinct native cursors over one
   retained dense array. The other ten authors are checked positive
   materialization controls, not credit for expanding the
   identity-preserving row. In particular a first-seen plain record that
   recurs in the yields can split into several shells even when it later
   receives a tail home. The unrestricted identity-preserving extension
   is obstructed, not merely awaiting a longer run. Other graphs,
   placements, writer families, pressure and configurations remain open.

Neither bounded credit is a Q62 qualified pass, a Q64 allowance or a
change to R-088. No abnormal or malformed input is needed.

## Verification and completion

```sh
pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-sync-iterable-bound.mjs <new-report-dir> <everystate-binary>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node \
  scripts/check-flight-sync-iterable-source.mjs <stamped-.react-dir> --row-bound
```

Everystate 0.4.7 generated 6,258 states and exhausted 2,260 distinct
states with fair completion. Nine isolated controls rejected encoded
return, reversed FIFO, lost recipes at EOF, early publication, rebuilt
alias, invented distinct index homes, restarted self cursor, shared
distinct cursor state and denied post-EOF reads. Six witnesses reached
staging before pipe, a partial root with pending demand, a self drain
before EOF, first distinct demand after EOF, first distinct read after
EOF, and a second cursor advancing ahead of the first.

The stamped production server and reader matched 56 productions and
1,092 decoded replays. Pipe timing crosses early drain, post-EOF demand
and post-EOF drain for each sampled split. Coalesced, bytewise, and
selected cuts on and around row boundaries include the zero-body comma.
The bundle digests match LLP 0131 B6. Replays are samples, not
exhaustive executions of the JS implementation.
