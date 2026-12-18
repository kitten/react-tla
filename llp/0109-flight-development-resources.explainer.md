# Additive framing resources for ordinary Flight development renders

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node transport (Node webpack)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Extend the resource argument in [LLP 0107](0107-flight-ordinary-certificate.explainer.md)
to a proposed correspondence for ordinary development renders at
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The authored ordinary
inventory is reusable. This explainer supplies the additive rule,
while [LLP 0113](0113-flight-ordinary-development.explainer.md) derives
its ancillary inputs for a fixed main-only development profile.

## Behaviour

### B1: Charge every fresh reservation to exactly one account

TLA tree/l4/flight-wire/FlightDevelopmentResources.tla#ReservationAccounting

Ordinary value, development diagnostic, profiling and ledger reservations
share a request counter. A reservation can advance it without emitting a
row. An occurrence that uses an existing ID does not advance it.

### B2: Bound length fields per channel

TLA tree/l4/flight-wire/FlightDevelopmentResources.tla#LengthAccounting

For each channel use the maximum of its ordinary and ancillary
length-field bounds. Neither cumulative payload length nor the number of
reservations is a length-field bound.

### B3: An empty frame needs later input on its own channel

TLA tree/l4/flight-wire/FlightDevelopmentResources.tla#SuccessorAccounting

A later nonempty occurrence on the same endpoint suffices under complete
FIFO. A different endpoint, an empty input callback and EOF do not.
Frame length zero does not mean its header provides zero input to the
previous frame.

<a id="b4"></a>
### B4: Count inline work with and without a ledger capture

TLA tree/l4/flight-wire/TraceDevelopmentSource.tla#PendingWork

In the bd1b10d8245d Node development server combine a shared
record, a Promise settled with 41, an optional symbol warning and
a controlled I/O lookup. Render directly or in one bit ledger
capture without a write. Require a false total for the latter.
The build flag stays fixed. Inspect nextChunkId, pendingChunks
and pendingDebugChunks at each flush entry. The origin starts at
1, 1, 1. Before the root write the next ID is one beyond the
child. There are two main units plus one for the capture, and
three debug units for a warning. One I/O result adds one ID and
one unit per account to the last flush. Both accounts end at zero.
Other resource and length bounds remain open.

## Boundary contract

Use the successful addressable ordinary DAG and service hypotheses of
LLP 0107, now with development output. Consider inline diagnoses on main
or separate debug output, with the chosen producer destinations and
readers fixed before scheduling. Establish framing for each endpoint
being decoded using its own delivered FIFO word. Account for reservations
across the request even when the endpoint they serve is not being read.
For a certificate of *all emitted* words include an unwired destination
too. An omitted reader does not establish EOF or framing for that word.

The source explanation is about framing. To apply the ordinary result reduction,
also establish that ancillary work preserves the ordinary walk and
installation interpretation and that demanded initialization succeeds.
[LLP 0095](0095-flight-debug-sideband.explainer.md) needs complete valid
rows and fixed successful dependencies. Its narrow omission cases and
replay controls are not a way of deriving framing or erasing reservations.

## Sources

- OBSERVED B4, `Source packages/react-server/src/ReactFlightServer.js:8051@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-server/src/ReactFlightServer.js:7291@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:862@f732f2ad70f3`
  initializes the counter, and
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  reserves task IDs.
- `Source packages/react-server/src/ReactFlightServer.js:6233@f732f2ad70f3`
  illustrates a development outline, while
  `Source packages/react-server/src/ReactFlightServer.js:924@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`
  distinguish profiling metadata from the optional timing outline.
  `Source packages/react-server/src/ReactFlightServer.js:1387@f732f2ad70f3`
  gives a ledger reuse-unit reservation independent of model emission.
  These are witnesses to distinct charges, not an exhaustive reachable
  allocation inventory.
- LLP 0095 supplies destination selection and per-readable parser
  ownership. [LLP 0100](0100-flight-row-completion.explainer.md) supplies
  the framing field range and the deferred empty dispatch rule.

## Invariants

- INV-DEVFLIGHTIDS TLA tree/l4/flight-wire/FlightDevelopmentResources.tla#ReservationAccounting
- INV-DEVFLIGHTLENGTHS TLA tree/l4/flight-wire/FlightDevelopmentResources.tla#LengthAccounting
- INV-DEVFLIGHTSUFFIX TLA tree/l4/flight-wire/FlightDevelopmentResources.tla#SuccessorAccounting

## Model

### Inputs to the conditional certificate

Fix the authored DAG and an environment before considering schedules.
Require an independent source correspondence with the following facts.

1. The root reserves zero first. The projected ordinary allocations
   charge injectively to the LLP 0107 Promise identities, binary
   identities and long-text slots. The ordinary main length occurrences
   carry their corresponding definition lengths, and every ordinary
   empty definition retains its later referring model on main.
   In particular an ancillary visit cannot silently invalidate the
   ordinary first-materialization or queue argument.
2. An environment resource certificate provides three nonnegative
   bounds D, T and G on post-root diagnostic, profiling and ledger
   counter advances, respectively, across **all** compared schedules.
   Classify at the allocation site, counting a unit once even if used
   by more than one queue. A nested helper makes its own charge if it
   advances the counter. The characterization must cover every advance
   outside the ordinary projection, including reservations that never
   become visible rows. Every ID field names a reserved request ID or
   denotes zero as in LLP 0100.
3. For each relevant endpoint c, the environment supplies a
   nonnegative bound E(c) on every ancillary length field routed there
   and a later same-endpoint nonempty input witness for each ancillary
   empty length frame. This obligation is separate from IDs. A field
   can belong to an occurrence using an already reserved ID. Inline
   diagnostic output counts on main. With split output the debug word
   needs its own length and successor arguments.

For example, a way to derive the environmental premise is to inventory
reachable ancillary event families in the fixed configuration, bound
their invocations from independently bounded environmental inputs and
producer lifecycles, and multiply those counts by per-invocation
allocation bounds in each account. The inventory must include nested
work, with a finite bound for any recursion or deferred work. Derive
E(c) from the payload recipes and their allowed inputs, then prove from
the routing, queue and drain rules that the designated successors are
later on c. A mode guard can justify a zero contribution only for work
that it actually removes. This method takes no maxima over sampled
traces and does not assume that every completed word frames in order to
derive its own certificate. It specifies required evidence, not a
claim that the inventory has already been established.

### Additive accounting argument

<a id="additive-proof"></a>

Let A be the size of the disjoint LLP 0107 ordinary token sets and let
H be the maximum ordinary length field, or zero for none. For every
allocation prefix after the root, the last reserved ID is the sum of
the four counts so far. At the root all counts are zero. A fresh
reservation increments one count and the shared counter by one, and
other events change neither. Thus the maximum possible ID is bounded
by A + D + T + G, not one more. Time origin, inline timing on a task
ID and other rows that reuse IDs need no fresh charge, but still
participate in the endpoint framing proof. Row order and reservation
order need not agree.

For main the length bound is max(H, E(main)). For a separate debug
word it is E(debug). Newline-framed payload sizes are not length fields.
If the shared ID bound and each required endpoint length bound satisfy
LLP 0100's field range, the proposed transfer would use its
integer-field framing argument for the scoped schedules. No summing of length bounds is
needed, even when multiple rows share an ID. No count can discharge
an empty frame. With full FIFO and its later input witness, a split
just after the comma still dispatches the frame before consuming the
next occurrence. Consecutive empty frames can discharge each other's
predecessor via the next header, but the final empty in such a run
still needs a later nonempty input slice. Endpoint close supplies none.

### Concrete coverage limits

For the main-only development profile with profiling and ledgers off,
LLP 0113 inventories the ordinary warning seeds, transitive diagnostic
reservations and text bounds, and proves value isolation with default
client console replay off. The source explanation uses a fixed host stack capture
bound and excludes externally initiated diagnostic work. With console
replay on, separate client noninterference and service are outside this
coverage.
[LLP 0114](0114-flight-ordinary-profiling.explainer.md) adds inline
task timing with an independent host cut for async forwarding. General
async profiling, ledger counts and split outlines (including invisible
reservations) remain open. With split output, prove the actual per-destination
bounds, FIFO placement and successor before that endpoint ends,
rather than relying on a main-channel successor or the shared close
counter. LLP 0095's fixed greeting evidence is not any of those
uniform correspondences. No release parity follows.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records
the counted failures. The environmental premise is a hypothesis for this source
explanation, not a public exclusion, a new legal schedule condition, or a cutoff argument
cutoff. The explicit configuration model bounds and profiles are in the configs only.

## Verification and completion

At bd1b10d8245d, `pnpm flight development-source` compares eight captures and 32 replays. Double charge, missing ID and residual debt violate `PendingWork`. These are R-129 observations.

The finite model keeps allocation independent of occurrence append.
It checks interleavings of the four reservation accounts and the
per-endpoint length and last-empty summaries. Append abstracts just
the arrival of a later nonempty header and the next occurrence's
length classification. Pending is the worst-case obligation if input
stops after that occurrence, not a decoder state or a liveness
guarantee. The environment must separately prove no such obligation
remains at completion. Main has one reservation of each kind and up to two occurrences per
endpoint. The main length cap is 2 and the debug cap is 3. Alternate
has only main, with two ordinary and one diagnostic reservation,
up to three occurrences and a length cap of 3. An empty row on debug
followed by an append on main can leave debug still pending in the
split profile. Inline has no cross-endpoint successor case.
The ledger omission, pooled length and cross-channel successor mutations
must fail their named invariants. The model supplies no concrete producer or
decoder correspondence.

From the current tree, run the abstract profiles and controls with
Everystate 0.4.7 and a fresh report directory.

```sh
pnpm flight development-resources -- "$report_dir"
```

The original model runner in archive `54fff673` takes a TLC jar and
a fresh report directory. Its profiles and controls are those of that archive.

```sh
pnpm exec sh scripts/check-flight-development-resources.sh "$tlc_jar" "$report_dir"
```

Prior production-resource snapshot SHA256SUMS digest
`47dad144e3ba60c9a21ab0723bce312482859c348ac4fe4e6094a483b53c23ba`.

`pnpm check` runs main and alt and the mutant in
`tree/l4/flight-wire/development-resources.mutants.mjs`. It makes the pooled length
control unconditional in alt and violates `LengthAccounting`.
