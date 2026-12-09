# Inline Date composition beside fresh Blob leaves

**Type:** Explainer
**Status:** Draft
**Systems:** Plan 9 round 3, pinned webpack Node main production transport and client (Q18)

## Intent and status

This LLP gives one reusable leaf composition rule with checked evidence.
The rule says that a valid inline Date at an item slot of the
[LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md) B15 class
`MB1YT` has the footprint of `null` on every shared location of the
model, beside fresh Blob leaves in the same and other cells. The rule
is checked as a lockstep relation between two runs of an abstract model,
with an inductive step that B3 lifts to every size.

The source correspondence is the audited LLP 0158 B15 at `c63ffa9`, at
React `f732f2ad70f3334c7631b4cf7da413b0471521ea`. B33 at `84657b6` is
not used as evidence. This LLP gives no Q62 coverage, no qualified pass,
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

### B3: Inductive step and the Q60 argument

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
frame. So `Erase(Init0) = Init0` and `FrameJob` holds, for every `N`,
`S` and `W`.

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

Each map keeps the action and the leaf kinds that it reads. So a
violation at any size gives one at the checked universe, which the step
check rules out. By induction on the length of the schedule, Couple,
EnabledAgree and FrameJob hold in every reachable lockstep state, for
every `N`, `S` and `W ≥ 1`. This is a Q60 argument for this abstract
safety obligation only. It is not a cutoff for the source refinement,
for completed agreement or for drain. Item 1 and the claim that no guard
reads `ss` are hand arguments over the model text.

### B4: Fixed-size regressions

These checks are regressions. They have no Q60 argument.

- **Completed.** In each completed run of the checked sizes, each Date
  site holds a Date of the first parse of its cell, each Blob site a
  Blob and each other site `null`, in both runs.
  TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#Completed
- **NoEarlyClose.** The response closes only after `C` and every Blob
  block are queued and written (LLP 0158 B5).
  TLA tree/l4/flight-wire/FlightInlineDateCompose.tla#NoEarlyClose

### B5: Limits

Prose-only. Each limit names its first missing fact where it is known.

- **Base agreement.** The rule relates a Date run to its base run under
  one schedule. Completed agreement of the base across schedules is
  LLP 0158 B7 and B12, a source argument, not checked here.
- **Date identity at every size.** One Date per site is the fixed-size
  regression `Completed`. The first missing fact for every size is an
  inductive one-parse-per-cell invariant of the model.
- **Other families.** Not instantiated: `MB1UT`, `MB1YUT`, `X` fields,
  several fields, Promise fields, ordinary parts and symbols. The first
  missing fact for each is a model of its owner steps and shared
  locations.
- **Development, failure, abort, malformed input, bytes and flush cut
  positions.** Not modelled.
- **Source refinement.** The table of B1 cites the audited source
  argument of LLP 0158 B15. No refinement mapping or trace validation
  checks it.

## Sources

| Rule | Tag | Citation |
|---|---|---|
| B1 | Source | LLP 0158 B2-B6 and B15 at `c63ffa9`, with the citations in the table of B1 |
| B2-B4 | Derived | The model and checks of this LLP |
| B5 | Derived | The limits of B1-B4 |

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
- `tree/l4/flight-wire/inline-date-composition.mutants.mjs`: 17 benign
  abstract mutants.

## Rulings

None. Q61-Q65 and R-088 are unchanged. Q64 and Q65 remain the two exact
counted failures.

## Verification and completion

1. **Checked abstract rules.** B2 with the inductive step of B3, by
   `pnpm check --only FlightInlineDateCompose --only
   FlightInlineDateCompose.alt --only FlightInlineDateStep`, and its
   mutants.
2. **Regressions.** B4 at the two sizes of the Compose configs.
3. **Source correspondence.** B1, by the audited LLP 0158 B15. It is a
   refinement input, not a checked guarantee.
4. **Gate grading.** Unchanged. No gate row and no pass.
