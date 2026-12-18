# Inline Date composition beside fresh Blob leaves

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production transport and client (Node webpack)

## Intent and status

This LLP gives one reusable leaf composition rule with checked evidence.
The rule says that a valid inline Date at an item slot of the
[LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B15 class
`MB1YT` has the footprint of `null` on every shared location of the
model, beside fresh Blob leaves in the same and other cells. The rule
is checked as a lockstep relation between two runs of an abstract model,
with a finite step check and a proposed extension in B3.

The source correspondence is the audited LLP 0158 B15 at `c63ffa9`, at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. B33 at `84657b6` is
not used as evidence. This LLP gives no all-order coverage coverage, no qualified pass,
no claim for all arrival orders and no gate result. It does not claim
that counters or queues are disjoint across owners. It does not claim
that steps of different owners commute.

## Behaviour

### B1: Class, model and source refinement

Prose-only. The class is `MB1YT` of LLP 0158 B15 with its premises: one
single-shot field as the only root field, its one reader, production,
main-only, no hint, the ledger-off profile, Blob leaves only at item
slots, and valid singly held Dates only at own field or index slots of
item nodes. The base is `MB1Y`: each Date replaced by `null` at its
slot.

The model `FlightInlineDateRun` has `N` items of `S` slots. Each slot
holds `null`, `D` or `B`. `W` is the window count of every Blob. These
locations are shared by all owners and are modelled explicitly: the ID
counter `nid`, the pending units `pend`, the frame scratch `ss`
(`serializedSize`), the pinged list, one FIFO regular queue `q` and the
written word `w`. Client cells, Blob chunks, waits and dependency
counts are per owner, but the dispatch and parse locks are shared.

Each model step refines one source step of LLP 0158 B15:

| Model step | Source step | B15 item |
|---|---|---|
| `Open`, `Walk`, `Emit` | One item job: `tryStreamTask` walks the item in one frame, which restores `serializedSize` (`Source packages/react-server/src/ReactFlightServer.js:7872@f732f2ad70f3`) | Server 1, 4 |
| `WalkDate` | The string arm charges the text and returns `$D` (`Source packages/react-server/src/ReactFlightServer.js:5250@f732f2ad70f3`). No ID, unit, task, row or lookup | Server 2 |
| `WalkNull` | `null` returns `null` (`Source packages/react-server/src/ReactFlightServer.js:4760@f732f2ad70f3`) | Server 4 |
| `WalkBlob` | `serializeBlob` creates a task with the next ID and one unit (`Source packages/react-server/src/ReactFlightServer.js:4496@f732f2ad70f3`, `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`) | Server 3 |
| `Read`, `Ping`, `Retry` | Host read steps, the done ping and one Blob retry that pushes its input block (LLP 0158 B2, B3 O1-O2) | Server 7 |
| `Flush`, `Close` | Any flush cut in queue order, and the zero test at a flush end (`Source packages/react-server/src/ReactFlightServer.js:8211@f732f2ad70f3`) | Server 5 |
| `ParseDate` | Case `D` makes a new Date with no lookup (`Source packages/react-client/src/ReactFlightClient.js:3248@f732f2ad70f3`) | Client 2, 4 |
| `ParseBlob` | `$B` calls `getOutlinedModel` (`Source packages/react-client/src/ReactFlightClient.js:3185@f732f2ad70f3`). A missing chunk adds one dependency (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`) | Client 4 |
| `Wake` | `fulfillReference` writes one key and removes one dependency (`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`) | Client 5 |
| `Call`, `Dispatch`, `ParseEnd` | One parse per cell, at the fill or at the first call (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`) | Client 1, 3 |

These are abstractions, not source facts. IDs are relative to the
counter at the start (FT1 of the source design). The client routes Blob
rows by their site, which needs the distinct IDs of LLP 0158 B5. A
definition row has one unit, not two. Bytes, row text lengths, flush cut
positions, ledgers, EOF and the abort signal are not modelled. A batch
is one retry per step, and the reader can call at any time. So the
schedules of the model are a superset of the source schedules in these
dimensions. The model claims no realizability of its schedules.

### B2: The inline Date erasure rule

Run `t` has the input `kind`. Run `b` has `EraseKind(kind)`, the input
with each `D` replaced by `null`. Both runs start in `Init0` and take
the same schedule choice `p` at each step. Each `Step(p)` is
deterministic.

`Erase(s)` maps each Date marker in the frame payload, the queue, the
written word and the recipes to `null`, and each client Date to `null`.
It subtracts the Date text charge of the open frame from `ss`. It keeps
every other field.

The rule has two parts:

- **Couple.** `b = Erase(t)` in every reachable lockstep state. So the
  two runs have the same IDs, units, scratch at each frame boundary,
  queue and wire roles and IDs, pinged list, Blob states, chunks, waits,
  dependency counts, cell states and calls. Their values differ only at
  Date sites. TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#Couple
- **EnabledAgree.** Each schedule choice is enabled in `t` exactly when
  it is enabled in `b`. So every schedule of the Date run has the same
  schedule in the base run, and the converse also holds.
  TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#EnabledAgree

The rule is reusable for a leaf with this interface: its walk step
changes only the frame scratch and its own marker, and its parse step
writes only its own slot, with no lookup, chunk, dependency or wait. In
this LLP it is instantiated only for valid Dates in `MB1YT`.

### B3: Inductive step and the cutoff argument

`FrameJob` says that an open frame belongs to an item job.
TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#FrameJob

`FlightInlineDateStep` checks the inductive step. Its initial states are
all states of a local universe with `N = 1`, `S = 2` and `W = 1` that
satisfy `FrameJob`, with `b = Erase(t)`. They are not only reachable
states. For each schedule choice the universe varies every field that
the action reads or writes, with the input kinds of all sites for
`Walk`. One lockstep step follows. The check covers:

- Couple after the step. TLA tree/l4/flight-wire/FlightInlineDateStep.tla#StepCouple
- EnabledAgree at each universe state and after the step.
  TLA tree/l4/flight-wire/FlightInlineDateStep.tla#StepEnabledAgree
- FrameJob after the step. TLA tree/l4/flight-wire/FlightInlineDateStep.tla#StepFrameJob

**Base case.** `Init0` has no Date marker, no client Date and no open
frame. The empty frame and `Erase(Init0) = Init0` are the base cases used by the proposed extension of `FrameJob`.

**Reduction of a step violation at any size.** Take `N, S, W ≥ 1`, a
lockstep state with `Couple` and `FrameJob`, and a choice `p` that
breaks `EnabledAgree` there or breaks one of the three properties after
the step. The following maps preserve the violation into the universe:

1. **Fields.** Each action reads only the fields its `Dom` entry varies.
   Some writes overwrite fields that were not varied, using values
   both runs agree on. `Erase` acts field by field except for the `ss`
   term, which reads `cur` and `pay`. The walked prefix is empty at
   `cur ∈ {0, 1}`. A
   field that the action does not touch is equal in both runs before and
   after the step. So set it to its `Init0` value. This item is a
   reading of the text of `FlightInlineDateRun`, not a checked fact.
2. **Items.** Actions index cells by `job`, `pi`, `calls + 1`, the item
   of a row or the item of a site. They compare these only with `N` and
   `N + 1`. Rename the touched item to item 1 and keep the class of
   `job` in {item, `N + 1`, `N + 2`} and of `calls + 1` in {item,
   `N + 1`}. The universe has each class.
3. **Slots.** `Walk` and `Parse` touch one slot. `Emit` and `Dispatch`
   copy a payload, and `Erase` acts on it slot by slot. So a payload
   violation is at one slot. Keep the class of `cur` and `pc` in {0,
   slot, `S + 1`}. The `ss` obligation of `Walk` is linear: with `c`
   Date markers walked before, both sides subtract `DText · c`, and the
   difference of the new charges is `DText` exactly at a Date. It does
   not depend on `c` or on the old `ss`. No guard or branch of the model
   reads `ss`, so `c ∈ {0, 1}` covers every `c`.
4. **Numbers.** `nid`, `bid`, row IDs, `pend`, `deps`, `np` and `rd` are
   used only by copying, adding a constant, and the tests `pend = 0`,
   `deps = 0`, `deps = 1`, `rd < W` and `rd = W`. `Couple` gives equal values in
   both runs before the step, and only `Walk` reads `kind`. So both runs
   apply the same function to them except at the walked slot. The
   ranges of the universe contain each outcome of each test.
5. **Sequences.** `q`, `w` and `pinged` are used only by `Head`,
   `Tail`, `Append`, concatenation and the test for empty. `Erase` acts
   on each row. So a violation is at the head or in the appended block,
   and other positions move in the same way in both runs. A queue of
   length at most one covers the head. The appended block of `Retry`
   has `W` definition rows and one model row, with no payload, so
   `Erase` keeps it for any `W`.

Each proposed map preserves the action and the leaf kinds read by that action. To transfer `Couple`, `EnabledAgree` and `FrameJob` to arbitrary `N`, `S` and `W ≥ 1`, the induction needs a violation-preserving reduction to the finite step universe. The cases describe that candidate cutoff argument reduction. It is not a cutoff for the source refinement,
for completed agreement or for drain. Item 1 and the claim that no guard
reads `ss` are hand arguments over the model text.

### B4: Fixed-size regressions

These checks are regressions. They have no cutoff argument.

- **Completed.** In each completed run of the checked sizes, each Date
  site holds a Date of the first parse of its cell, each Blob site a
  Blob and each other site `null`, in both runs.
  TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#Completed
- **NoEarlyClose.** The response closes only after `C` and every Blob
  block are queued and written (LLP 0158 B5).
  TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#NoEarlyClose

### B5: Limits

Prose-only. B7 checks only abstract completed slot tags and parse count
across schedules. It is not completed agreement for the complete
pinned-source observations. B6 checks the local source interfaces that
supply a cell and its Blob writer models, not how every live transport
execution reaches those interfaces.

- **Producer and client transport.** Retry encoding and dispatch of Blob
  definitions and model rows into the actual chunk table are not in B6.
  Neither are controller ordinals, the terminal/return path, partitions,
  normal EOF and fair drain. The current run has one positive uniform
  window count, not the source's per-Blob counts, including zero.
- **Value identity and content.** The abstract safe result is a leaf tag
  and parse count, not a representation of native content or aliases.
  B6 checks allocation and content at the supplied local boundaries.
- **Other families.** B6 and B7 do not instantiate `MB1UT`, `MB1YUT`,
  `X` fields, several fields, Promise fields, ordinary parts, symbols,
  development, abort or failure.

### B6: Executable pinned item and cell interfaces

Prose-only as a TLA rule. The source-side check is
`scripts/flight/values/inline-date-source.mjs`. It loads the local Git
object at the React pin and uses React's build-time Flow stripper. It
runs the pinned item reservation and frame through the recursive model
walk and regular row append. It checks the leaf markers, ID and pending
increments, Blob dedupe entry, frame restore and read completion to the
ping boundary. The source for item reservation is
`Source packages/react-server/src/ReactFlightServer.js:1993@f732f2ad70f3`.
Normalizing the concrete frame to B1 puts the item charge at `Emit`
rather than at frame entry. No flush consumes the intermediate count in
this slice.

On the client the check calls the pinned cell fill, model
initialization, parser and wake operators. It supplies the cell at the
correct ordinal and Blob input chunks keyed by the server's IDs, with
the writer models collected from the server reads. The chunk input is
either ready or made ready by the driver after parsing. The two
subscription orders distinguish a fill that parses from a first
subscription that parses. The check observes the number of Date
allocations, the retained cell, dependency charges and slot writes,
and compares the Date epoch and Blob MIME type and bytes with the
authored leaves after wake. It does not execute the wire decoder from
the Blob retry through these chunk inputs. The cell transition comes
from `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
and the parse from `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`.

Locality explains the two-site probes and their controls: the walk
visits one own slot at a time, the Date charge is additive and the
frame restores the incoming charge. A Blob takes the next ID and
starts a separate host read. A client parse either gets that writer
immediately or waits at one key, and a wake may be observed at that
key or at a second key whose earlier value should be retained. The
probes cover both ISO lengths and record, array and nested holders.
This is executable correspondence at supplied boundaries. It is not
a cutoff argument reduction for whole pinned-source histories.

### B7: Completed cell observations in the abstract runs

TLA tree/l4/flight-wire/FlightInlineDateObserve.tla#CellObservation

When an item cell is done in either run, it has parsed once and its
slot tags equal the respective authored projection. In the configured `CellObservation` profile (1, 2, 1), the checked
projection compares completed schedules on the same input, including
the base with Dates replaced by nulls. No global
close is assumed in this implication.

**cutoff argument scope and projection.** To reduce an abstract violation, retain
one done item, its call, its item row, and the slot whose value differs
(or any slot for a wrong parse count). Keep a second slot if it is the
source of the same-cell wake being witnessed. Keep the site's owning
item and slot kinds in both runs. Unused slots can be filled with null.
Remove all other items and calls, the terminal, close, and the Blob
rows and work outside the retained slots. Reduce each retained Blob's
reads to one, its definition block to one definition and its model
row, and reassign IDs in allocation order. This does not project the
absolute IDs, unit total or read count. The original schedule orders
the retained events. More precisely:

1. Open, walk and emit the retained item, walking retained slots in
   their original order. The erased queue prefixes leave a FIFO of
   the retained rows, and consumed prefixes can be removed with
   them. A retained ping and retry still follow the corresponding
   walk and a complete read. Their order relative to the item and
   each other is unchanged. Redispatching retained model rows still
   makes exactly the same retained sites ready at the selected
   parse, since item/model dispatch order does not depend on
   definition counts. Idleness of the original locks implies
   idleness of the projected locks at the retained step boundaries.
2. Only the retained call and item dispatch can begin its parse.
   Their relative order, and whether the parse starts from a
   subscription or a recipe, are preserved. The parse lock keeps
   dispatch out of the walk, so omitted parse steps do not insert
   any wake into it. The parse count is preserved because only those
   two start cases write it. Both runs keep the same call and row
   order under B2.
3. A retained slot is changed only by its own parse or, for a Blob
   slot, its own wait's wake. Recompute debt from retained waits
   rather than preserving the original count. ParseEnd or the last
   retained wait may make the cell done earlier in the projection,
   but cannot postpone done past the corresponding original
   observation. The cell cannot parse again after done: its item
   row has been consumed, its only call has been made and later
   wakes have no wait on that cell. The candidate reduction needs the projected observation to be done
and to preserve the slot value and parse count. A padding
   null slot adds no debt and can be walked and parsed within the
   retained frames.

This argument uses the indexed writes, FIFO operations, locks and
count tests of `FlightInlineDateRun`. At the bound, controls fail
for the subscribed fill counted twice, a ready Blob returning null,
and a pending Blob wake clobbering another slot. The latter keeps
both the observed slot and the writer slot, not just the writer.
Neither this reduction nor B3 proves fair completion, the concrete
chunk-arrival premise of B6 or convergence of byte and identity
observations for an entire source response.

### B8: Bounded FIFO delivery, terminal demand and drain

The service extension keeps B2 and B7 on both branches. A definition
receipt records its ID. A Blob model receipt uses the existing wake
step, and a terminal result requires both the call of ordinal `N + 1`
and dispatch of `C`, in either order. In particular, a terminal call can
resolve while an earlier demanded item still waits for a Blob. The
server close and the receipt of EOF are separate steps. EOF requires
an empty wire after server close and changes no item or terminal value.

- `TLA tree/l4/flight-wire/FlightInlineDateDelivery.tla#FIFOReceipt`.
  The installed definition IDs are an ordered prefix of the allocated
  block. Installation of the Blob model requires the whole block. EOF
  implies every Blob block and `C` have arrived, no Blob debt remains,
  and the server queue and wire are empty.
- `TLA tree/l4/flight-wire/FlightInlineDateDelivery.tla#TerminalDemand`.
  The terminal cell is settled exactly when both its call and receipt of
  `C` have happened. The only terminal value in this profile is
  `{done: true, value: undefined}` as an observation, without requiring
  an own `value` property.
- `TLA tree/l4/flight-wire/FlightInlineDateDelivery.tla#DrainAccounting`.
  Outstanding units are exactly the queued rows, the unqueued `C`
  reserve, and the model reserves of read or pinged Blob tasks.
  Flushing, not emitting or receiving, pays a queued row's unit.
- `TLA tree/l4/flight-wire/FlightInlineDateDelivery.tla#DeliveryPreserves`.
  The B2, B3, B4 and B7 invariants also hold on the service graph.
- `TLA tree/l4/flight-wire/FlightInlineDateDelivery.tla#DemandAndDrain`.
  With all `N + 1` calls in the program and weak fairness of the union
  of its steps, both branches eventually remain completed and drained.
  The finite actions advance a phase, cursor or one-shot flag. There
  is no cycle of nonstuttering actions, so a run cannot starve a
  continuously enabled step by taking other steps forever. The check
  includes calls before rows arrive and calls after EOF. It does not
  assert completion for a reader that stops calling.

**Checked-bound ruling (finite verification, this slice only).** The service result
above is exhaustive at `(N,S,W) = (1,2,2)` and `(2,1,2)`, for
all assignments of null, Date or fresh Blob to the slots, with one
single-shot stream and an undefined return. The two bounds cover
co-resident Date and Blob slots, multiple Blob reservations, multiple
positive windows and multiple item ordinals, but do not combine two
multi-slot items. No cutoff is asserted for FIFO service,
accounting, terminal demand or drain. B7's cell-only projection can
change when debts are paid and does not preserve these obligations.
The additional receipt history does not affect B2's existing actions:
retry assigns the same first definition ID on both sides,
dispatch appends the same definition ID, and the terminal flag only
reads the common call count and latch. EOF leaves the erasure relation
unchanged and is checked in the finite service extension.

**Pinned correspondence at one item, two array slots.** The traced
lane uses the existing instrumented production webpack Node bundles
at the pin. It begins the model after the root and iterator start.
Two controlled positive reads return slices of each native Blob's
actual bytes. React runs the real retry, regular-queue flush and
server close. The adapter records emitted rows and feeds the real
client by row or byte, in the original FIFO order. Client probes
confirm line dispatch, binary definition installation, Date revival
count and EOF. The adapter checks each demand cut and checks fresh
allocations, Date epochs, Blob MIME and ordered bytes. The producer
orders put `C` before the retries, after them, or between two retries.
The all-before and all-after orders use opposite Blob orders when
there are two Blob sites. The replay permits
calls before the item, between complete rows, or after EOF. Its
selected traces check observed receive roles/IDs, demand, terminal
settlement, EOF and the final parsed item with native `everystate
conform`. Hidden steps are bounded to ten between logged observations.
A successful finite trace is not a liveness check.

This uses the B6 local adapter and B7 model as companion evidence,
not replacements. The producer and client are driven separately with
the captured bytes, so it is not a coupled live transport or pressure
check. No arbitrary read cardinality, fragmented transport schedule,
short or surplus demand program,
explicit return payload, repeated reader, development profile or
wider class is established. No entire producer row or iterator cell
is supported.

## Sources

| Rule | Tag | Citation |
|---|---|---|
| B1 | Source | LLP 0158 B2-B6 and B15 at `c63ffa9`, with the citations in the table of B1 |
| B2-B4 | Derived | The model and checks of this LLP |
| B5, B7 | Derived | Limits and local projection of the run |
| B6 | Source | Executable pinned bodies at the item and cell interfaces |
| B8 | Source and derived | LLP 0158 B2–B8 and B15, pinned production trace and bounded delivery model |

## Invariants

Prose-only. INV-WIRE is not closed by this LLP. B2 is a lemma toward it
for one class, and B4 is a regression.

## Model

- `tree/l4/flight-wire/FlightInlineDateRun.tla`: one run.
- `tree/l4/flight-wire/FlightInlineDateCompose.tla` with its `.cfg`
  (`N = 1`, `S = 3`, `W = 2`) and `.alt.cfg` (`N = 2`, `S = 1`,
  `W = 1`): the lockstep product over all inputs of the size.
- `tree/l4/flight-wire/FlightInlineDateStep.tla` with its `.cfg`: the
  inductive step of B3.
- `tree/l4/flight-wire/FlightInlineDateObserve.tla` with its `.cfg`:
  one item, two slots and one window, for B7.
- `tree/l4/flight-wire/FlightInlineDateDelivery.tla` with its main and
  alternate configs: B8 receipt, accounting, terminal and fair drain.
- `tree/l4/flight-wire/inline-date-composition.mutants.mjs`: 20 benign
  abstract mutants. `inline-date-delivery.mutants.mjs` adds six.

## Rulings

B8 records the local Checked bounds for delivery and drain.
Decoded convergence-late-pipe failure and R-088 are unchanged. the surplus-read and late-pipe failures remain the two exact
counted failures.

## Verification and completion

1. **Finite abstract checks.** Run the configured profiles and the local step universe of B3 with
   `pnpm check --only FlightInlineDateCompose --only
   FlightInlineDateCompose.alt --only FlightInlineDateStep`, and its
   mutants.
2. **Regressions.** B4 at the two sizes of the Compose configs.
3. **Abstract completed cell agreement.** B7, by
   `pnpm check --only FlightInlineDateObserve` and its three mutants.
4. **Source correspondence.** B1 uses the audited LLP 0158 B15. For
   B6, use the archive commands below with a React checkout that has
   the historical pin object and its installed `flow-remove-types`.
5. **Bounded delivery.** Run `pnpm check --only FlightInlineDateDelivery
   --only FlightInlineDateDelivery.alt` for B8's abstract checks. For
   the native B8 replay, use the archive commands below with
   `built.sha`, `flight.sha`, and the React source HEAD all at the
   historical pin.
6. **Gate grading.** Unchanged. No gate row and no pass.

Run the B6 and native B8 commands from the react-tla tree at
`e0dcdbed`. Both scripts read that tree's `react.sha`, which is
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The current
`pnpm flight` cases read the current checkout's pin and therefore
exercise a different React revision.

```sh
pnpm install --frozen-lockfile
pnpm exec node scripts/check-flight-inline-date-source.mjs <local-react-checkout>
NODE_ENV=production pnpm exec node scripts/check-flight-inline-date-delivery.mjs <local-.react-directory>
```

<!-- Ruling records -->

## Inline Date controls

The first run at `990dc8a` tested the abstract step. The source
comparison at `86eaf0c` used the pin object and flow-remove-types.
The `8660597` follow-up measured FIFO delivery. Keep the three results
separate. Neither follow-up supplies an arbitrary-size reduction.

- Source premises: audited LLP 0158 B2-B6 and B15 at `c63ffa9`. The
  branch head `990dc8a` has the same `tree/` and `scripts/` as `c63ffa9`
  (`git diff --stat c63ffa9 HEAD` touches only docs and LLPs). B33 at
  `84657b6` is not used as evidence.
- React pin `f732f2ad70f3334c7631b4cf7da413b0471521ea`, unchanged. The
  cited lines were read with `git show` at the pin. No build ran.
- the surplus-read and late-pipe failures are unchanged. No all-order coverage pass is claimed.

| Current equivalent command | Recorded result |
|---|---|
| `pnpm check --only FlightInlineDateCompose --only FlightInlineDateCompose.alt --only FlightInlineDateStep --timings` | Exit 0. 3 models and 17 mutants PASS. Partial check by design, not a `pnpm check` pass |
| `pnpm check llp-refs` | `Checked 919 LLP references across 115 LLPs` |
| `pnpm check pairing` | `Checked pairing for 761 properties across 115 LLPs` |

State counts, from `pnpm exec tla-ts` on the same modules:

| Config | Sizes | Distinct states | Generated |
|---|---|---:|---:|
| `FlightInlineDateCompose.cfg` | `N = 1`, `S = 3`, `W = 2`, all 27 inputs | 112,199 | 346,928 |
| `FlightInlineDateCompose.alt.cfg` | `N = 2`, `S = 1`, `W = 1`, all 9 inputs | 13,602 | 37,135 |
| `FlightInlineDateStep.cfg` | Local universe, 544,648 initial states | 579,895 | 714,971 |

`N = 2`, `S = 2` did not finish in about 8 minutes and was stopped. It
is not part of the evidence.

All are benign abstract mutants of `FlightInlineDateRun.tla`. None is a
runtime, failure, security or malformed-input case.

| Mutant | Change | Caught by |
|---|---|---|
| `inline-date-reserves-id` (+ step) | A Date takes an ID | Couple, StepCouple |
| `inline-date-adds-unit` (+ step) | A Date adds a pending unit | Couple (alt), StepCouple |
| `inline-date-frame-keeps-scratch` (+ step) | The frame does not restore `serializedSize` | Couple, StepCouple |
| `inline-date-blob-reads-scratch` (+ step) | A Blob step branches on `serializedSize` | Couple, StepCouple |
| `inline-date-parse-waits` (+ step) | Case `D` adds a dependency | Couple, StepCouple |
| `inline-date-size-limit-suspends` (+ step) | The item frame cannot end above a size limit | EnabledAgree, StepEnabledAgree |
| `inline-date-open-after-items` (+ step) | A frame opens for the done job | FrameJob, StepFrameJob |
| `inline-date-wake-replaces-value` | A wake replaces the whole cell value | Completed |
| `inline-date-fill-parses-twice` | A fill parse makes Dates of a second parse | Completed |
| `inline-date-early-close` | Close at one pending unit | NoEarlyClose (alt) |

| Reproduce | Result |
|---|---|
| `node scripts/check.mjs --only FlightInlineDateCompose --only FlightInlineDateCompose.alt --only FlightInlineDateStep --only FlightInlineDateObserve --timings` | Four models and 20 mutants in this partial check. B7 has 5,250 distinct and 13,489 generated states, and its three controls violate CellObservation |
| `pnpm flight inline-date-source -- <local-react-checkout>` | 384 local cases at the pin. Six source controls caught: Date takes an ID, scratch leaks, Blob uses the wrong ID, Date does a lookup, Date allocates twice, and Blob wake clobbers an adjacent Date |
| `node scripts/check-llp-refs.mjs` and `node scripts/check-pairing.mjs` | 1,013 references and 828 properties across 129 LLPs |

| Config | Generated / distinct | Depth | Verdict |
|---|---:|---:|---|
| `FlightInlineDateDelivery.cfg` | 22,493 / 8,364 | 37 | Safety and fair drain pass |
| `FlightInlineDateDelivery.alt.cfg` | 58,581 / 20,660 | 43 | Safety and fair drain pass |

Both configurations exhausted the queue on everystate 0.4.7 with
`-workers auto -coverage 1` and took under a second each. Both retain
all five service checks, with no symmetry. The profile alternates item
count and slot count, not window count. Coverage counts below are
distinct / generated, as printed by the checker.

| Enabled action group | One item, two slots | Two items, one slot |
|---|---:|---:|
| Sender and parse | 3,856 / 16,578 | 8,322 / 42,188 |
| Demand | 1,625 / 2,942 | 4,569 / 8,472 |
| Receive row | 2,844 / 2,934 | 7,716 / 7,868 |
| Receive EOF | 30 / 30 | 44 / 44 |

The focused `pnpm check` selection included both delivery configs and the
four earlier Date–Blob configs. All six passed and all 26 abstract
mutants were caught. The new controls cover reordered definitions,
early terminal settlement, paying the terminal unit at queue time,
disabled terminal demand, disabled EOF, and a missing ready Blob on
the alternate profile. Both disabled-action controls fail the intact
fair drain property. The earlier B6 adapter still passed 384 cases and
its six controls. The delivery adapter passed 858 FIFO replays and 45
native conform traces, and rejected two trace controls for premature
terminal settlement and reversed definition receipts. The packages
were resolved from existing local dependencies, and the runtime needed
existing `built.sha` and `flight.sha` at the pin. No install or build ran.

**Whole units supported: zero producer rows and zero iterator cells.**
The one-shot outcome row and Blob/FormData row require more than this
one healthy production profile. In particular, the combined proof does
not cover every item/slot/window cardinality, short or surplus demand,
other terminal payloads, host pressure or the wider profiles. The model
checks a two-item case separately, but the native traces have one item
only. Neither a cutoff nor a gate pass is claimed.
