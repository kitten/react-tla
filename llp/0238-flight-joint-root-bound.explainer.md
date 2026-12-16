# Joint ordinary and single-shot Flight production root

**Type:** Explainer
**Status:** Draft
**Systems:** Pinned webpack Node Flight production server and main client
**Date:** 2026-12-11

## Intent and status

Check the **Joint Root 9** profile for the joint main-only production
root row of the [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix).
This is one authored root with cross-family identity edges, one
successful native Promise and one returning single-shot iterator. It is
not a comparison of separate family checks.

## Behaviour

### B1: Produce three FIFO words for a fixed author

Use the experimental webpack Node production build at the
historical pin `f732f2ad70f3334c7631b4cf7da413b0471521ea` or the
[checkout pin](../react.sha), an accepting writable, and no authored
use of ledgers, cache or hints. Define distinct dense arrays X and Y, each
`[7]`. Make a Set containing X then Y and a Map mapping Y to `'right'`
and X to `'left'` in that order. Define the registry symbol
`Symbol.for('q69.joint')` and two distinct valid Dates with ISO value
`2001-02-03T04:05:06.000Z`.

The root's ordered fields are `symbol, date, set, map, dag, p, again,
sequence`. Its DAG is `[X, X]`. Both handle sites hold the same native
Promise, which fulfills once with a fresh record with ordered fields
`symbol, date, set, map, node`. That record uses the second Date and
shares the symbol, Set, Map and X with the root. The sole iterator is a
native async generator. It yields one fresh record `{value: '$🍐'}` and
returns `'done'`. Neither iterator outcome reaches the ordinary part.

All three words have this fixed prefix:

| Wire ID | Row |
| --- | --- |
| 1 | Registry-symbol definition |
| 2 | Set outline allocating X then Y |
| 3 | Map outline looking up Y then X in the closed Set outline |
| 5 | Single-shot start `x` |
| 0 | Root model using both outlines and one Promise handle ID 4 |

The Promise result (ID 4) may precede the item, follow the item but
precede the return, or follow the close. The item uses ID 5. The return
model (ID 6) and its referencing close `5:C"$6"` are published in one
producer step and are consecutive in the words. All three words have
9 logical rows and 345 UTF-8 bytes. Map and Set aliases in the result
read the constructor destinations in the **closed root**, not either
private input. The symbol wins the import-first flush at this bound.
The model does not admit a cut that lets a regular row overtake it.

TLA tree/l4/flight-wire/FlightJointRoot.tla#FIFO

### B2: Grant the root, both result subscriptions and the three call roles

The Set members and the Map keys retain their ordered, distinct
identities. The DAG slots and result's node are the first Set member
and the second Map key. The root and outcome have distinct Date
allocations with equal epochs, and both use the same registry symbol.
The result's constructors, and the result itself on both subscriptions,
retain identity. The sole cursor returns the projected `(done, value)`
pairs assigned by call index to the fresh record, the explicit
terminal value, and a surplus undefined. Presence of an own `value`
property on the surplus record is not compared.

TLA tree/l4/flight-wire/FlightJointRoot.tla#Observation

### B3: Service calls and subscriptions on both sides of EOF

Each program demands root once, subscribes once through each Promise
site and makes three consecutive zero-argument calls on the same cursor
without awaiting between calls. In the two early-root programs, root
grant immediately starts either the calls or the subscriptions. The
other group is issued after clean EOF. The third program issues
everything after EOF. Service the six designated observations and
complete normal close. All three calls can grant before the Promise
result arrives. Both subscriptions can grant before the first item
arrives.

TLA tree/l4/flight-wire/FlightJointRoot.tla#Finishes

TLA tree/l4/flight-wire/FlightJointRoot.tla#ExcludeWitness

## Boundary contract

Use an unmodified same-realm runtime and successful native settlements.
Publish the boot batch before releasing the Promise or first yield
gate. Release those jobs in the three isolated schedules in B1, with
the terminal gate after the item. Use a healthy FIFO transport,
unmodified producer bytes, and successful Node EOF. No other requests,
renderer, diagnostics, side output, or external asynchronous hooks
affect the request. User callbacks only record their observations and
start the specified demands.

## Sources

[LLP 0107](0107-flight-ordinary-certificate.explainer.md) and
[LLP 0133](0133-flight-date-symbol.explainer.md) supply ordinary
registration, task ownership, Date and symbol roles.
[LLP 0117](0117-flight-mixed-collections.explainer.md) supplies the
closed-outline writer and constructor-destination rule.
[LLP 0126](0126-flight-iterator-producer.explainer.md) supplies
start, item and terminal roles.
[LLP 0134](0134-flight-producer-word-certificate.explainer.md) and
[LLP 0156 B10/B12](0156-flight-multiple-iterator-fields.explainer.md#b10-composition-with-other-families-of-the-joint-root)
supply the joint reservation argument and the scoped bridge for this
mixed author with no ledger use. The replay uses the actual flag-on
build and requires the entire word with no ancillary rows.

## Invariants

- INV-JOINTROOT-FIFO TLA tree/l4/flight-wire/FlightJointRoot.tla#FIFO
- INV-JOINTROOT-OBSERVATION TLA tree/l4/flight-wire/FlightJointRoot.tla#Observation
- INV-JOINTROOT-DRAIN TLA tree/l4/flight-wire/FlightJointRoot.tla#Finishes
- INV-JOINTROOT-WITNESS TLA tree/l4/flight-wire/FlightJointRoot.tla#ExcludeWitness

## Model

Publication chooses the enabled batches. Pipe may start at any point.
Offer and receipt extend separate whole-row FIFO prefixes. Close
requires all nine offers and EOF requires all nine arrivals. This is
a quotient that erases slices completing no row and allows any
positive row-prefix extension. It permits row cuts within a published
batch. It does not model capacity, parser buffers, or flush and
callback microsteps.

The reader may initialize a retained recipe when its named inputs
are ready, regardless of whether a public demand is active. Recipe
initialization and grant are separate, allowing more interleavings
than individual synchronous initialization and callback boundaries.
An immutable slot records the assembled value. Each designated grant
compares its projected ownership, ordered shape and contents with
the separately written authored oracle. Iterator calls are indexed
within the one fixed group, and the model abstracts grant timing
without comparing callback settlement order. The source replay checks
each indexed value and the count at every selected byte cut, then sorts
the observed indices before checking that each occurs once. An order
change confined to callbacks at the same cut remains an open observation.
Weak fairness over changing steps supplies the model's service premise.

`FlightJointRoot.cfg` checks `FIFO` over the three boot-and-suffix
words. The prefix checks reach initialization of the root's definitions,
then retained result, item and terminal recipes. `Observation` compares
each grant with the authored projection. `Finishes` requires EOF and all
six grants under `Spec`. In the passing config `ExcludeWitness` is
inert because `Witness` is `"off"`. Each of the five exclusion controls
selects a different reachable scenario. Those expected violations
show that the opposing prerequisites can be separated, that the whole
word can precede pipe, that EOF can precede demand, and that all grants
can occur in the interposed-result order.

## Rulings

Eligible for [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) bounded positive evidence only at Joint Root 9,
with these three words, FIFO row-prefix schedules and three demand
programs. No whole-row eligibility or Q60 cutoff follows. In
particular, there is no coverage here for a symbol definition after
its reader, other DAGs or constructor outline orders, shared Date
allocation across slots, nested Promise discovery, binary or long
text, other iterator outcomes or programs, the zero-iterator or
repeatable cases, other modes or hosts, or backpressure. The pinned
replay samples byte partitions and does not check arbitrary concrete
schedules. No Q61 renderer lift, Q62 grade, or change to shared
decisions or counted failures follows.

## Verification and completion

Use lock-matched offline dependencies and stamp-matched production
artifacts.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightJointRoot --timings
pnpm --config.verify-deps-before-run=false --offline flight joint-root-source --mode production -- <stamped-.react-dir>
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

Native everystate 0.4.7 exhausted 60,767 generated and 12,192
distinct states, including the temporal check. Eight registered
fault controls caught missing symbol debt, premature surplus and
close, merged key or Date identity, the wrong constructor home or
terminal value, and lost progress. Five exclusion controls witness
both first-grant groups before the opposing rows, all publication
before pipe, EOF before any observation, and joint service when
the Promise result is published between the item and close.

Use [the historical launcher recipe](0188-flight-dense-promise-alias.explainer.md#historical-source-replay)
with `check-flight-joint-root-source.mjs` to replay the original pin.

The public source driver produced each exact word twice, with pipe
before and after the gated releases, and compared it byte for byte.
It replayed all three demand programs against coalesced, rowwise and
bytewise delivery for each word, for 27 replays. It checked actual
Node client grants at the selected delivery boundaries and after
EOF, including native brands, ordered content and cross-family
identity in the same response. It installs no React hooks.
