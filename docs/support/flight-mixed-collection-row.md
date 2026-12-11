# Q69 mixed ordinary closed-outline collection evidence

Base `8a250ce`. The [LLP 0247 bound](../../llp/0247-flight-mixed-collection-row-bound.explainer.md)
extends the bounded positive evidence for the mixed closed-outline row.
The producer pin is `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

## Authored family

The eight products cross three independent choices.

| Axis | Choices |
| --- | --- |
| Array home | Root fields or Set outline positions |
| Promise reservation | Root fields or first discovery in the Set outline |
| Binary Map value | Uint8Array or DataView, each 16 bytes at offset 3 in a 22-byte backing |

Root holds pending native Promises A, B and Alias, with optional array and
key handle fields. X and Y are distinct arrays containing `7`. H and I
are distinct pending native Promise keys whose outcomes are separately
allocated records with equal contents. The Set iterates Y, X, H, I and
1024 lambdas. The Map iterates five pairs in order, with keys `"set"`,
X, Y, H and I. Their values are the Set, the binary window, undefined,
`"first"` and `"second"`. This uses the dense Map pair placement admitted
by [LLP 0117](../../llp/0117-flight-mixed-collections.explainer.md).
The Unicode string has its own positive 2048-byte text row.

A resolves to a record with the Map field. B resolves to a record with
the Set field and a separate array marker. Alias resolves to a record
with both collections, both arrays, both key handles and B's marker.
The marker makes the alias record read a field from B even when the
Set home is under the Map outline. Every constructor is reached through
a registered parent. Array homes are either root own fields or completed
Set input slots. In either case the Map keys read them from closed rows.

After root publication release A and B in each order, waiting for each
predicted batch. Then settle Alias, H and I in that order, each with its
own batch. The two physical append orders are:

| Competing order | Complete rows in append order | Set destination |
| --- | --- | --- |
| Map first | Root, text, Set input, binary, Map input, A, B, Alias, H, I | Map input pair 0 value |
| Set first | Root, text, Set input, B, binary, Map input, A, Alias, H, I | B field `set` |

The [independent recipe](flight-mixed-collection-row/words.mjs) specifies
reservations, append order, constructor markers, path references,
framing, UTF-8 and window bytes before capture. It distinguishes each
key handle reference from a strong read of its result. In the Set-first
word the Map input has a strong read from B. The first writer in each
word has no dependency on the other writer or on H and I outcomes.

## Model and replay correspondence

The [graph generator](flight-mixed-collection-row/graphs.mjs) derives
strong row edges from the recipe's model tokens. It preserves the
Set destination row, binary install, public owners and earliest grant
used to demand H and I. The two binary tags induce the same dependency
graph. The [model](../../tree/l4/flight-wire/FlightMixedCollectionRow.tla)
checks all interleavings of fixed-order publication, full-row FIFO
receipt, retained initialization, public demand and grants. The
transport, demand and service groups have independent weak fairness.
Every step in a group makes finite monotone progress. The modeled
key demand uses the root or first writer as the access path.

The [positive-only runner](flight-mixed-collection-row/replay.mjs)
uses the pinned production public server and client APIs. It checks
the producer batches byte for byte and replays the captured bytes
in three ways. Bytewise FIFO subscribes early and checks each row's
grant boundary, including partial binary and Unicode rows. The
retained replay starts demand after normal EOF. The alias-first
replay receives full FIFO rows and observes Alias before subscribing
to either writer. All three compare the revived graph to the
authored graph, including Map and Set iteration and membership,
undefined placement, brand, window bytes, and a bijection of
observable identities. Hidden initialization and byte parsing are
abstracted into full-row receipt and dependency-ready initialization
in TLA.

This evidence is for the exact family, schedules and ordinary roles
above. The rest of the mixed row remains open. The two exact
[R-093 FAIL enrollments](rulings.md#r-093) retain their scope.

## Verification

Everystate 0.4.7 exhausted eight initial graphs with 363,348 generated
states, 78,768 distinct states and an empty queue. Six independent
faults witnessed out-of-order receipt, early initialization, premature
key demand, spurious key settlement debt, substitution of the Set
input for the constructor destination, and loss of demand fairness.

Pinned Node v24.22.3 on Darwin arm64 matched 16 producer words and
completed 48 public replays. The observation checks rejected 48
in-memory controls covering reordered Map entries, split array aliases,
and merged key handles. The SHA-256 of the newline-terminated sequence
of the 16 word digests is
`1969e82c3c3b447fa961f48a36321a0cbf2d95f19f710871a9fe0ead51c14684`.

From a lock-matched offline dependency checkout, set `repo` to this
evidence checkout and `artifacts` to the lock-matched checkout holding
the stamped `.react` artifacts:

```sh
node "$repo/docs/support/flight-mixed-collection-row/check.mjs"
NODE_ENV=production node --conditions=react-server \
  "$repo/docs/support/flight-mixed-collection-row/replay.mjs" "$artifacts"
deps="$PWD/node_modules"
(cd "$repo" && NODE_PATH="$deps" node scripts/check-llp-refs.mjs)
(cd "$repo" && NODE_PATH="$deps" node scripts/check-pairing.mjs)
```
