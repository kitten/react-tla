# Bounded Flight Date and registry-symbol row evidence

This is the checked family for [LLP 0133 B7](../../llp/0133-flight-date-symbol.explainer.md#b7-close-the-bounded-producer-and-observed-role-row).
The proposed ruling is in that LLP. The combined scope uses the source
correspondence and completed-pair oracle in B1–B4, the six B5 authors
with the [queue and delayed-write checks](flight-ordinary-date-symbol-bound.md),
the [B6 whole-value and root profiles](flight-ordinary-profiles.md), and
the family below. The B6 sentinel fixtures remain separate controls.

## Family and observation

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

The site oracle names H once and its Date once. Every other Date has
a separate allocation key, even when its epoch and authored object
are the same. The two equal-epoch author cases have the same decoded
partition but differ in which authored aliases were lost. Repeated
handle subscriptions agree on the corresponding result allocation.
No value is projected out to get equality. The two Date epoch cases
are different authors and are not required to agree with each other.
The root with a shared shell and the root without one are also
different authors.

## Checked reduction and delivery seam

The model encodes the ordered walks with logical site numbers.
Record names and decimal index spellings are mapped by the displayed
layout, without identifying two own slots. The concrete words check
this map, including path segment and home, in both layouts. By LLP
0133 B1–B3, path spelling and record versus dense slot do not change
the readiness prerequisites in these shapes. The H path ends at the
inline shell, never at the other H reference or at a symbol slot. The
walk expands the contents of H only on its first visit. The model's
reader checks its publication projection independently of the wire
row's chosen home, with H's physical address normalized to H and the
inside Date allocation normalized to H's own slot. The two key
definitions are model recipes, not direct native installations.

One FIFO for imports and one for ordinary models retain all relative
orders within their own queues. The model admits an accepting flush,
a regular-prefix stop, and an import-prefix stop that still emits
the first queued regular row. It overapproximates host write cuts
without claiming all of them occur on the fixture. The bound is
three ordinary rows (root and two successful results), two symbol
recipes, and IDs 0–4. B5 separately exercises reversed key
reservation and pending-slot write steps.

The reader observes complete row prefixes. By LLP 0100, the five
nonempty newline rows at these IDs are unchanged by intact FIFO byte
splitting. Expand a delivery that completes several rows into their
successive dispatches and erase writes that complete none. The
model abstracts client parsing, recipe retention, same-row patching
and wakes to guarded owner publication. In a same-row H reference
the inline identity is available regardless of the symbol debt, but
the owner still cannot publish until both keys it reads have
arrived. Foreign access requires publication of the earlier owner,
and demand of the later result can trigger that service without a
direct subscription to the earlier result. An uninitialized received
recipe stays available after normal EOF. EOF itself does not grant
anything. The model does not claim exact callback order or counts of
internal wakes. Native replay checks concrete grants, including one
callback through each designated handle position.

Every changing step consumes a finite obligation. Retries, row
acceptance, prefix receipt, distinct demands, publication, close and
EOF have fixed bounds; a drain is possible only after a nonempty
stopped flush. Weak fairness on the disjunction of those steps rules
out indefinite stutter at a nonterminal prefix with an enabled step.
This models owed service, not arbitrary host or application fairness.

## Reproduction and results

Use an existing pinned build and everystate 0.4.7 on PATH. From the
repository root:

```sh
node docs/support/flight-date-symbol-row/check.mjs
NODE_ENV=production node --conditions=react-server \
  docs/support/flight-date-symbol-row/replay.mjs <workspace-with-pinned-Flight-build>
```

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
[R-092 manifest](flight-date-roundtrip/pin.json).

B5 reran at 91,944 generated and 30,666 distinct states, with all
24 native traces conforming. B6 reran at 16,166 generated and 4,147
distinct states and 24 successful reads. These are complementary
slices of the same ordinary producer and observed-role contract,
not a product construction or a cutoff for unbounded DAGs. Mixed
constructors, streams, invalid Dates, other symbol kinds, abnormal
close, renderer demand and untested compositions remain outside
the bounded ruling.
