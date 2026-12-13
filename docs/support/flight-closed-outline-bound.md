# Bounded positive Flight closed-outline composition

[LLP 0117 B4](../../llp/0117-flight-mixed-collections.explainer.md#b4-preserve-mixed-outline-writers-in-the-two-fixed-positive-words)
supplies finite evidence for the main-only production closed-outline
mixed ordinary/Map/Set DAG matrix row. This is not the simpler
[LLP 0096 B3](../../llp/0096-flight-wire-collections.explainer.md#b3-q69-bound-for-two-ordinary-result-graphs-with-collection-aliases)
slice. Here a constructor itself moves between an ordinary field and a
private pair destination, and the joint walk charges native bytes,
long text and a Promise first discovered inside the Set.

## Exact author, delivery and source correspondence

At the historical React pin `f732f2ad70f3`, root is `[A,B,A,B]`
for two independently pending native Promises. X and Y are distinct
arrays, each `[7]`. A resolves to `{map,x:X,h:H}` and B resolves to
`{set,x:X,h:H}` in those own-field orders. The Map has ordered pairs
`["set",set]`, `[X,bytes]`, `[Y,H]`. The Set has ordered members
Y, X, H and 1024 lambdas (2048 UTF-8 bytes). The byte leaf is one
standalone Uint8Array containing LF, colon and comma. H is an
independent native Promise with outcome `{message:"done",values:[null,false]}`.
It is pending until both containing results have been published.
There are no cycles, hostile payload paths, or reads of a constructor
slot in an open ancestor.

Keep A and B pending through root publication, then release both in
one turn, in each of the two orders. The synchronous outline and
native-ping argument in [LLP 0125](../../llp/0125-flight-collection-order-witness.explainer.md)
explains why changing these jobs changes the encoded word, not just
delivery of one captured word. Apply the LLP 0117 reservation/framing
and writer certificates with three Promise tokens, two constructor input
tokens and one token each for bytes and text. No ID is reserved by an
inline record, array or pair. The exact physical append order is:

| First result | Root | Text | Set list | Next | Next | Next | Next | H result |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 0 | 6 | 4 | bytes 7 | Map list 3 | A 1 | B 2 | 5 |
| B | 0 | 5 | 3 | B 2 | bytes 7 | Map list 6 | A 1 | 4 |

In A-first the Set's canonical destination is Map outline 3, pair
0, value 1. B reads this completed destination. In B-first the
destination is B's field `set`, and the Map outline reads it from
result 2. The Set list materializes Y then X in either order, but at
different IDs. The Map reads those same two arrays in the opposite
order and both ordinary results read X. The Set list can commit without
H's result. H's owner is whichever chunk the first Set visit reserved,
not a slot in a private input or an outer result.

The [fixture](../../scripts/flight/closed-outline-source.mjs)
compares every captured byte with independently specified JSON tokens,
headers and payloads. It replays each verified word as one complete
row per write to a healthy Node stream followed by normal EOF. Demand
root either before the first row or after EOF. On root grant subscribe
to A and B, and on A grant subscribe to H. Early demand checks exactly
which public owners have granted at each delivery boundary, including
A and B before H is delivered. Both programs check native brands,
ordered fields and entries, key lookup, distinct equal arrays, the
shared Set and handle references, and payloads at their owners. Each
of the four traces conforms for publication count, FIFO delivery,
normal close and the actual public grants. Hidden model initialization
steps are not asserted to be React callback boundaries.

## Checked bound and sensitivity

[FlightClosedOutline](../../tree/l4/flight-wire/FlightClosedOutline.tla)
allows every interleaving of publication, fixed whole-row FIFO receipt,
enabled retained initialization, observation and EOF for both words
and both demand programs. It overapproximates replay timing without
reordering any logical row or adding a new author or demand program.
The authored oracle is separate from private list initialization.
Its identity labels are homes in the model, not a claim that the
moved Set or handle has the same numeric wire address across words.

Native everystate 0.4.7 exhausted all four initial states, with 1,588
generated and 711 distinct states and no queued states left. It
checked eventual drain under weak progress and detected all 13
registered controls. The failure controls cover a forward outline
read, ID overlap, early observation, added settlement debt, using
the private list as a constructor destination, merged key identity,
split handle identity, reversed Map order, and loss of progress.
Exclusion controls witness grants before H in both orders and both
retention and successful late service after EOF.

Eligible scope is only this two-word, one-author positive LLP 0117 B4
slice with fixed row delivery and the two demand programs. The check
abstracts complete row framing. It does not cover arbitrary byte cuts,
alternate demand programs, other graphs or orders, empty native
definitions, other native byte types or scalar families, or the full
ordinary leaf inventory. It gives no cutoff, whole-row closure,
scope-wide Q62 pass or change to the existing counted failures.

## Reproduction

Use lock-matched dependencies and stamp-matched offline artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightClosedOutline --timings
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

For the recorded source replay, use the repository archive
`d5a96215^` (`9637fccc`) with lock-matched dependencies. Set
`react_artifacts` to the stamped `.react` directory for React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Run from the archive root:

```sh
NODE_ENV=production pnpm exec node scripts/check-flight-closed-outline-source.mjs "$react_artifacts"
```
