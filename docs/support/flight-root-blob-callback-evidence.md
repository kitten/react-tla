# Bounded callbacks on a root-Blob iterator

This Q69 ruling closes one bounded LLP 0159 attachment/callback cell.
[LLP 0159 B38](../../llp/0159-flight-blob-root-fields.explainer.md#b38-deliver-callbacks-at-the-second-yield-of-the-bounded-root)
uses the two-item, one-window B37 fixture at local base `7ad0398` and
React pin `f732f2ad70f3`. The production webpack Node root holds the
same one-reader X fixture, one direct Blob and one exact native
Promise-of-Blob, with ledgers on and no authored ledger use. The
iterator yields `{n: 0}` then `{n: 1}`, with absent terminal payload.
The callback program selects only ordinal two.

## Model and correspondence

The model exhausts the logical receipt prefixes of the B37 author
after projecting out sender actions. X and the root holder come
first. The direct Blob block (one definition then its model) can
come anywhere after them. The Promise holder precedes its own Blob
block, and the two item rows and C retain their relative order.
The two blocks cannot interleave internally because each is queued
as a unit by B37. EOF requires all ten rows. Model traces may merge
different prefixes with identical receipt sets and program states.

The eager direct Blob dependency gates entry. The other Blob model
does not write the selected cell or gate iterator demand. Only Y2
changes the selected cell from pending to a recipe or an initialized
result. The separate callback driver preserves the direct listener
list, inline reentry and native jobs of LLP 0126 B13. The receipt and
program abstraction permits cuts between actions, but not inside a
synchronous direct wake. It does not claim every model interleaving
is concretely reachable under the Node job scheduler.

Public Node API replays use the B37 producer and actual whole logical
rows. They check the second iterator result's own fields, exact
argument count and receiver, retained result identity across direct,
nested and native callbacks, the first result's distinct identity
and payload, and decoded Blob brand, MIME and bytes. The Promise
handle stays a handle at root grant and returns the observed result
Blob, distinct from the direct field's Blob. These observations are
asserted before trace projection. The recipe tag and job cut are
sampled separately from application-visible delivery.

## Verification

Use lock-matched offline dependencies and the existing stamp-matched
React artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRootBlobCallbacks --only FlightRootBlobCallbacks.alt
pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-iterator-callbacks.mjs --root-blob <new-report-dir>
NODE_ENV=production pnpm --config.verify-deps-before-run=false --offline exec node scripts/check-flight-root-blob-callbacks-source.mjs <local-.react>
```

Native everystate 0.4.7 exhausted safety and liveness, each at 1,252
generated and 570 distinct states with zero left on the queue and no
symmetry or state constraints. Native action coverage included receipt,
demand, both registration routes and native jobs. The 14 controls check early root
grant, waking on the first item, lost and reversed registrations,
wrong arguments, deferred nested delivery, premature and unserved
native reaction, and six forbidden-witness variants. Six pinned
public traces conformed, including pending, split, recipe, blocked
root and post-EOF attachment routes. Trace conformance rejected
grant at a definition and reordered nested delivery.

This is not a ruling or a Q60 cutoff. Byte slicing, composition and
Q61 remain open for the B37 slice. Callbacks at other ordinals,
the other B37 author, other programs, aliases, failures, and other
root shapes are outside this candidate.
