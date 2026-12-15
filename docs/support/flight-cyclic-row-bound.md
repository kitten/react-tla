# Q69 evidence for five positive cyclic authors

At local base `c8c1f5e`, the pinned production webpack Node Flight
server and client support the following finite bound for ordinary successful
values. Each author has one immutable captured word. The completed read
compares the rooted graph with the author, including own slots, ordered
Map entries, and closing aliases. The first root Promise continuation
gives a completed read for the first four authors. For the fifth,
sample the retained graph after every reachable row has arrived, root
demand has run, and synchronous fills have drained.

| Author | Producer model row IDs in order | Replay schedules | Distinct checker states |
| --- | --- | ---: | ---: |
| Root with `knot = [knot]` and `alias = knot` | 0 | 160 | 14 |
| Root's inline home with one Map, whose leaf links back to home | 1, 0 | 8 | 30 |
| Same ring with a separate side Map on home | 1, 2, 0 | 30 | 82 |
| Two petals, left then right, with distinct Maps and leaf records sharing home | 1, 2, 0 | 30 | 74 |
| Same petals with a separate side Map on the left leaf | 2, 1, 3, 0 | 144 | 190 |

The self-row author is the positive control from
[the existing producer harness](../../harness/flight-wire-producer.mjs#L231).
The checker captures and checks the row and runs each interior single byte
cut, with first demand before input, at the cut, after the row, or after
EOF. The ring and petal harnesses check original producer bytes and
permutations of complete captured rows. Each permuted row is split before
its terminator, with first demand at each whole-row prefix or after EOF.
These delivery replays use immutable payloads. The non-original row
orders carry decoder evidence only. In particular, the off-root
side-last control delivers root, left, right, side with demand after root.
The first Promise continuation runs after right and before side and the
side Map is missing. After receipt of the side row, the *same* retained
graph has both closing aliases and the side Map. Under the captured FIFO
word the side model row precedes root. [Ring and root-side replays](flight-wire-cycle.md) ·
[Petal and off-root replays](flight-wire-multicycle.md) ·
[R-091](../../llp/0093-flight-wire.explainer.md#r-091)

## Correspondence at this bound

The pinned server visits the root record and registers its inline
`knot` or `home` allocation by the own parent path before visiting
children. The existing-entry branch emits that address for each backedge.
A Map at its fixed own field emits a constructor marker for its fresh
entry outline. The harness verifies the path markers, outline contents
and target rows from actual bytes. Thus row IDs label targets within a word
and authored locations label the allocations observed across reads.
The array position and alias field in the self-row word each select the
same inline `knot`; their destinations are distinct. [LLP 0093 B14–B16](../../llp/0093-flight-wire.explainer.md#b14-a-simple-row-cycle-drains-without-reading-a-hole) ·
[LLP 0161 B11](../../llp/0161-flight-chunk-callback-delivery.explainer.md#b11-parser-local-self-references-of-same-row-aliases)

For a row with waits, the successful ordinary parse has one owning
handler. The parse starts with an empty handler and saves and restores
it around a nested parse. Each `waitForReference` binds the current
handler, original parent allocation and key, mapper, and target path.
The resolve entry and its reject twin name one obligation. The
destination is `(knot, 0)` or `(root, alias)` in the self row. For the
ring and petals it is `(home, link/left/right)` for the root constructors,
`(leaf, home)` for the backedges, and `(home, side)` or `(left leaf, side)`
for the side constructor. In the latter four words, the directed pair
of owner row and target row uniquely indexes the destination. For a
ready target, the parse return commits the same destination directly.
These bindings follow the pinned client at 1205, 1337, 2083, 2273,
2328 and 2664, as indexed in LLP 0093 and LLP 0161.

A returned or cut root path reads the installed own `home` allocation.
A constructor reads the entry array, its pair slots, the string key and
the inline leaf allocation. Native Map construction keeps that leaf by
identity and leaves its pending fields for their original writers.
The side outline is dependency-free. Installed shells persist and each
mapper's read footprint is stable before use. The same-row aliases cut
at the completed root shell and read the installed `knot` slot. They
write their original destinations and each decrements the root handler
once. There is no external debt in this word. The size-one ring check
contracts the two same-row writes to one parser-local patch step for
publication. This contraction uses the per-key source argument and the
separate runtime assertions on both own slots. It does not equate two
concrete references with one concrete count.

For the cross-row waits, the handler records its unique chunk and
shell before the nested-list scan. The prior pending-row listeners
are detached by arrival and processed separately after parsing. Thus
each searchable reference links its target chunk back to its unique
owning handler. An unfinished handler cannot continue the search, and
the chunk-equality base test identifies the selected target shell
because each participating chunk has one shell and at most one handler.
The returning path classifies a cut through one of the stable footprints
above. A deferred reference retains its destination and debt through
reattachment. A fill consumes one obligation by writing that slot and
paying its original owner before the zero-count wake. Under LLP 0093 B16
the attached graph is acyclic at search boundaries. After delivery and
demand have reached every target, an unresolved finite graph would
have a sink with no unpaid outgoing debt. That handler would already
be ready and wake its incoming references. This gives completion at
quiescence with the driver running, independent of first root notice.
The fixed-graph checks exercise the accounting and readiness
invariants on those shapes. The source argument supplies the connection
to the two actual listener batches and to immediate returns.

## Reproduce

Use the existing lock-matched build and Everystate 0.4.7 for both runs.
For the recorded replay, run from checkout `39ba62ce` with the `.react`
directory stamped for React `f732f2ad70f3334c7631b4cf7da413b0471521ea`.

```sh
NODE_ENV=production node --conditions=react-server scripts/check-flight-cyclic-row-bound.mjs \
  <pinned-.react-directory> <everystate-binary>
```

For a refreshed-pin rerun, use the current checkout and its `.react`
directory stamped for React `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`.

```sh
pnpm flight cyclic-row-bound --mode production -- \
  <pinned-.react-directory> <everystate-binary>
```

Run the primary model checks in the corresponding checkout.

```sh
node scripts/check.mjs --only FlightWireCycle --only FlightWireBranchCycle \
  --only FlightWireMultiCycle --jobs 3 --workers 1
```

Each replay reuses the existing positive ring and petal harnesses.
Its report counts only the five matched authors, with larger ring
controls also exercised by those harnesses. Temporary specializations
check the one-row ring and the two-petal star with the left leaf as side
owner. The six applied registered faults are rejected for unstable
selection, omitted cut, attached cycle, wrong shell, lost listener, and
unpaid count. A separate reachability check witnesses root notice while
at least one debt remains. The last command checks the three primary
configurations and their ten registered faults.

This supports a Q69 ruling at the five exact authors, at the recorded
producer words and replay bounds. A larger producer comparison still
needs common authored instances across the proposed production choices.
A larger client graph needs a destination key per reference when row
pairs repeat, and a correspondence for every new mapper footprint.
Several handlers or shells per chunk would require a new justification
of the chunk-equality return test and the wake responsible for each debt.
