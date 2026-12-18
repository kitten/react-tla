# Flight own-slot definitions are installed before their first lookup

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production server walk, regular queue and client chunk table (Node webpack)

## Intent and status

The [coverage matrix](0093-flight-wire.explainer.md#wire-coverage-matrix)
row for native ArrayBuffer, typed views and DataView gives its first
missing concrete premise as an inventory of all routes that can name
or reserve a definition before its install.
[LLP 0175](0175-flight-length-row-framing.explainer.md) B5 leaves the
same premise open, and
[LLP 0107](0107-flight-ordinary-certificate.explainer.md) B2 states it
prose-only.

This LLP closes that premise for one role and one configuration, at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. The role is the
**own-slot definition**: a text or binary length row whose ID the same
serializer call allocates and queues. The configuration is the
main-only production resource profile of LLP 0107, for successful
ordinary walks.

Keep these results apart:

- **Inventory (B1).** A hand reading of the pinned source. It lists
  every route that can put the definition ID on the wire or into the
  client chunk table.
- **Checked step (B2).** An inductive invariant over the server push
  order and the client chunk table. It holds for one step from every
  state of a local universe. Five direct mutants of the live operators
  fail it.
- **Transcription (B3).** A hand transcription of the inventory into
  the live operators. It is prose-only.
- **cutoff argument lift (B4).** A projection argument that maps a step violation
  at any size into the universe.
- **Composition (B5).** The completion-order premise of B2 comes from
  transport, LLP 0146 B5 and LLP 0175 B4.
- **Open (B6).** Other roles and configurations, source correspondence
  and transport.

## Behaviour

### B1: Every route that can name an own-slot definition

Prose-only. Fix the LLP 0107 main-only production profile: production
mode, profiling and Flight ledgers off, no debug destination, no tee,
no temporary references, no taint registry, and successful ordinary
walks. In this profile the own-slot definitions come from two calls:

- `serializeLargeTextString`
  (`Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`)
  for a string of 1024 or more code units (line 5269);
- `serializeTypedArray`
  (`Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`)
  for the binary tags
  (`Source packages/react-server/src/ReactFlightServer.js:5111@f732f2ad70f3`).

Each call takes `d = nextChunkId++`. It then pushes the header and the
payload as one atomic pair on `completedRegularChunks`
(`Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`,
`Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`).
Only after the push does it return the reference `$d`
(`Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`).

**Server routes that put `d` on the wire.**

1. **The returned reference.** `renderModelDestructive` returns `$d`
   to its caller. The caller is the `stringify` replacer of the current
   walk, or the root of a retry, which stringifies a string result
   (`Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`).
   The walk pushes its model row after `stringify` returns
   (`Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`,
   `Source packages/react-server/src/ReactFlightServer.js:6208@f732f2ad70f3`).
   An outline retries its own task inside the walk
   (`Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`).
   That nested walk holds only the references that it gets itself.
2. **No cache holds `d`.** Neither call stores `$d`. The
   `writeToDedupeMap` calls (lines 2824, 3512, 4799, 5034, 5085, 6199,
   6338 and 7803) store a task, Promise, outline, parent path, ledger
   or debug ID. A later visit can get the parent path entry of line 5085. That entry
   names the parent row, not `d`. If the parent has no entry, a visit
   can instead queue another pair under a fresh ID.
   A string is not an object, so it has no entry.
3. **A suspended walk drops its JSON.** A thenable that a retry throws
   sets the task back to pending (line 7855). The next retry walks
   again and allocates new IDs. The pairs that the first walk pushed
   stay queued, and no row names them.
4. **Other queues.** Import rows, including symbols (line 6205), and
   hint rows carry their own IDs from the same counter, or no ID. Error
   rows are outside the profile. Debug and ledger rows are off. So no
   row of another queue names `d`.
5. **Freshness.** The counter starts at 0
   (`Source packages/react-server/src/ReactFlightServer.js:862@f732f2ad70f3`).
   The root task takes ID 0
   (`Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`).
   Every allocation increments it. So `d` is not 0 and no other row
   has the ID `d`.

**Client routes that look up `d`.** The client creates a chunk entry
only through `getChunk`
(`Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`)
or through the row resolvers. `getRoot` reads ID 0. Every other
`getChunk` call parses an ID out of a row that the client has already
completed: outlined models
(`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`)
and the tagged references of `parseModelString`
(`Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`).
The server escapes a text value that starts with `$` in
`escapeStringValue`, so only serializer references parse as IDs.
`resolveText` and `resolveBuffer` install a new initialized entry
(`Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`).
If a pending entry is there, they release it and replace it, so a
waiter on that entry would not see the value.

So a definition is used before its install only if a completed row
names `d` before the pair completes. B2 excludes this.

### B2: The push order and the chunk table stay safe

`FlightDefinitionPublication.tla` has these live operators:

- `CreateTask`: a task takes the next ID and starts a walk.
- `QueueDefinition(t)`: a fresh ID, the pair on the regular queue,
  then the reference held by walk `t`.
- `PushModel(t)`: walk `t` pushes one model row that names every
  reference it holds.
- `Suspend(t)`: walk `t` drops its references.
- `Flush(n)`: the first `n` queued rows go to the wire.
- `Complete(p)`: the client completes the first incomplete row of the
  wire. A definition row installs its ID and releases a pending entry.
- `Parse(p)`: the client parses a completed model row and looks up
  each ID that it names. A lookup of an absent ID creates a pending
  entry.

`PushOrder` states that every definition and every finished task has
exactly one row, that IDs are fresh, and that each row names only
definitions with an earlier row in the produced word.
`InstallBeforeLookup` states that completion is a prefix of the wire,
that the installed IDs are the completed definitions, and that no
pending or replaced entry exists for a definition ID. Every conjunct
ranges over at most two IDs or rows.

The initial states are every state with at most three IDs that
satisfies both invariants. The check takes every step from these states
and checks both invariants after it.

TLA tree/l4/flight-wire/FlightDefinitionPublication.tla#PushOrder
TLA tree/l4/flight-wire/FlightDefinitionPublication.tla#InstallBeforeLookup

### B3: The operators follow the inventory

Prose-only. Each operator corresponds to one route of B1:
`QueueDefinition` to the two serializer calls and the atomic pair,
`PushModel` to the push after `stringify`, `Suspend` to the pending
retry, `Flush` to the regular loop
(`Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`),
which hands over a prefix and splices it
(`Source packages/react-server/src/ReactFlightServer.js:8186@f732f2ad70f3`),
`Complete` to the resolvers and `Parse` to `getChunk`.

The model overapproximates two parts. Any open walk can take a
definition, so nested outlines and interleaved walks are included.
`Flush` takes any nonempty prefix, so every pressure cut is included.
The model omits rows that name no definition ID, by B1 items 4 and 5.
It omits the payload, which LLPs 0097, 0100 and 0175 handle. No run
relates the JavaScript text to these operators.

### B4: A step violation at any size maps into the universe

Prose-only. Let `s` satisfy both invariants, let `s -> s'` be a step,
and let `s'` violate a conjunct. The conjunct fails at a witness set
`X` of at most two IDs. Let `a` be the acting ID: the walk of a walk
step, or the row ID of `Complete` or `Parse`. `Flush` and
`CreateTask` have none. Let `K` be `X` and `a` and the ID that the
step allocates, if any. At most three IDs of `K` exist in `s`.

Project a state to `K`. Keep the sets intersected with `K`, `held`
on pairs in `K`, and the rows with an ID in `K` in their order, with
`refs` intersected with `K`. Keep the cut between the wire and the
queue and the completion flags. Rename `K` and `next` to an initial
segment by an order-preserving map. For allocation, map `next + 1`
to the successor of the reduced counter. A step that only reserves
an ID advances the counter and preserves both invariants. The operators compare IDs only
for equality and against `next`, so the renaming is safe.

1. **The projection keeps the invariants.** Each conjunct is a
   universal statement over at most two IDs or rows. Its existential
   witness, the earlier definition row or the row of a definition or
   finished task, has an ID in the same set and stays in the same
   order.
2. **The projection keeps the step.** A walk step of `t` in `K` maps
   to the same step, since `Refs(t)` intersects to the projected
   held set. `Flush(n)` maps to `Flush` of the kept rows among the
   first `n`. `Complete` and `Parse` of a kept row map to the same
   action at its new index. The first incomplete row stays first,
   because the earlier flags stay true. `CreateTask` maps to itself,
   since the new ID is in `K`. Only a flush of rows outside `K` maps
   to a stutter. A stutter cannot violate an invariant that holds
   before it, so a violating step maps to a real step.
3. **The projection keeps the violation.** The failed conjunct has no
   witness among the rows with an ID in `X`. Deletion of other rows
   and renaming do not add one.
4. **The image is in the universe.** The projected `s` has at most
   three IDs and satisfies both invariants. The universe is every such
   state: the rows of a state that satisfies `PushOrder` are exactly
   one row for each definition and each finished task, in some order,
   and `Universe` takes every order, cut and completion prefix. The
   projected `s'` has at most four IDs and is within `Bounded`.

The candidate reduction above would extend the checked step beyond
its finite universe to arbitrary sizes, every number of walks
and every queue length. The argument depends on the operator text. A
changed operator needs a new argument. Starting at `RealInit`, the proposed induction would require
preservation of both invariants on every model step.

### B5: The completion premise comes from transport and framing

Prose-only. `Complete` completes the first incomplete row of the
wire. This is a premise of B2, and these lemmas supply it:

- **Transport.** FIFO delivery of the produced word in nonempty
  slices, each stable until parsed, and a normal end. This stays a
  premise (W in the matrix).
- **Regular FIFO.** LLP 0146 B5 gives the regular queue in push order
  on the wire, with the rows of other queues erased. By B1 item 4 the
  erased rows name no definition ID.
- **Completion order.** LLP 0146 B5 shows that in every byte partition
  the client completes regular rows in push order, because the first
  byte of a row is never its last byte. For the definition rows,
  LLP 0175 B2 and B4 give the framing of each benign length row with
  its own ID, tag and payload in every partition.
- **Empty definitions.** A zero-length definition completes at the
  first byte after its comma (LLP 0175 B4 for length-only words,
  and LLP 0143 B6 and LLP 0146 B5 for mixed row kinds). By `PushOrder`, a row that
  names it comes later in the word. So that later row supplies the
  byte, and the definition completes first. An empty definition that
  no row names can stay pending at the end, and no lookup reads it.

With these premises, each own-slot definition of the profile is
installed into a new entry before any lookup of its ID. The client
branches that enqueue on an existing stream entry are outside this
projection; fresh definition IDs and uniqueness exclude them here. A later read
of the definition finds an initialized text or buffer value.

### B6: What stays open

Prose-only.

- **Source correspondence.** B1 and B3 are hand readings. No run
  relates the JavaScript text to the live operators.
- **Other configurations.** Development, with its debug text and
  binary outlines (lines 4341 and 4454) and debug channel, Flight
  ledgers, the tee, temporary references and taint are not
  inventoried.
- **Other roles.** Length rows at a task or stream ID from `emitChunk`,
  stream items, Blob parts and byte streams are other roles. The
  second part of the matrix premise, the role and the later nonempty
  input of an additional empty placement, is not addressed.
- **Transport and revival.** The FIFO transport premise stays. The
  type, window and text decode after install stay with LLPs 0097, 0099
  and 0100.
- **Out of scope.** Failure, abort, halt, malformed words and errors.

No producer row closes. All-order coverage is unchanged.

## Boundary contract

| Boundary | Input | Output or premise |
| --- | --- | --- |
| Server walk | A successful ordinary walk in the profile | Each own-slot pair is pushed before every row that names it (B1, B2) |
| Regular queue | Push order | Wire order of the regular rows. LLP 0146 B5 |
| Transport and framing | The produced word | Rows complete in word order. Premise and LLPs 0146 B5 and 0175 B4 |
| Client chunk table | Completed rows | Each definition ID is installed into a new entry before its first lookup (B2) |

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:4332@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:4433@f732f2ad70f3`
  allocate own-slot definitions.
- `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6576@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:5602@f732f2ad70f3`
  queue the atomic pair.
- `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`
  forms the reference.
- `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7812@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7817@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7818@f732f2ad70f3`
  retry a walk and push its row.
- `Source packages/react-server/src/ReactFlightServer.js:4226@f732f2ad70f3`
  retries an outline inside a walk.
- `Source packages/react-server/src/ReactFlightServer.js:8148@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:8186@f732f2ad70f3`
  hand over a prefix of the regular queue.
- `Source packages/react-client/src/ReactFlightClient.js:1966@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3045@f732f2ad70f3`
  look up IDs.
- `Source packages/react-client/src/ReactFlightClient.js:3763@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3789@f732f2ad70f3`
  install text and buffer entries.

## Invariants

None. B2 checks a premise for all-order coverage work. It is not a pass of the
round-trip invariant.

## Model

`FlightDefinitionPublication.tla` holds the live operators, the two
invariants, `Universe` and `RealInit`. `Universe` is the initial
predicate of the check. It includes states independently of
reachability from `RealInit`. With `MaxNext = 3`, `Universe` starts
with counters through 3. `Bounded` allows counters through 4 into
the search queue, so the checker can also expand states after one
additional allocation. Everystate 0.4.7 checks the invariants on
generated successors before applying that queue limit. The check
has 2,431 initial states and 23,267 distinct states.

The mutants in `tree/l4/flight-wire/definition-publication.mutants.mjs`
change only the live operators:

| Mutant | Fault | Property |
| --- | --- | --- |
| `definition-not-queued` | The walk gets the reference, but the pair is not queued | `PushOrder` |
| `definition-id-reused` | The counter does not advance | `PushOrder` |
| `definition-flush-reorders` | A flush hands over rows out of push order | `PushOrder` |
| `definition-complete-any-row` | Rows complete out of word order | `InstallBeforeLookup` |
| `definition-parse-incomplete` | A model row is parsed before it completes | `InstallBeforeLookup` |

## Rulings

Pinned React build–source correspondence are unchanged. Cutoff argument governs B4. Historical proof policy is not used. No decoded convergence lift is
made. the surplus-read and late-pipe failures stay the two counted failures.

## Verification and completion

```sh
pnpm --config.verify-deps-before-run=false --offline check --only l4/flight-wire/FlightDefinitionPublication.cfg
pnpm --config.verify-deps-before-run=false --offline check llp-refs
pnpm --config.verify-deps-before-run=false --offline check pairing
```

The first command runs the model and the five mutants. It is a partial
check, not a `pnpm check` pass. Completion of the matrix premise needs
the other configurations and roles of B6 and a checked link from the
JavaScript to the operators.
