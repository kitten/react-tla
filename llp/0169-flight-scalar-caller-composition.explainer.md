# Flight scalar callers refine the abstract walk and settle steps

**Type:** Explainer
**Status:** Draft
**Systems:** pinned webpack Node main production transport (Node webpack)

## Intent and status

Extend [LLP 0168](0168-flight-symbol-reserve-refinement.explainer.md)
from the symbol branch to its callers. At React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, one checked step refinement
relates three producer steps to the abstract producer of
[LLP 0165](0165-flight-scalar-data-independence.explainer.md):

- the creation of the root task, to `Init0`;
- one iteration of the root `resolveModel` key loop, to `Walk`;
- one retry of a Promise task, to `Settle`.

The scalar visit inside each caller is the LLP 0168 statement projection.
The module imports it with `INSTANCE`, so the LLP 0168 text is the text
that this check runs.

Keep three results apart:

- **Checked step refinement (B3).** From every state of a local
  universe, each caller step ends in the abstract step of the mapped
  start state, with the LLP 0165 operators. B4 describes a candidate cutoff argument
  reduction beyond that local universe.
- **Modelled projection (B1–B2).** Each action names one source
  statement or one call. The binding is a hand reading of the pinned
  text. Premises C1–C6 are not checked.
- **Open transfer (B5).** Flush, transport, client decode, the scheduler
  and other kinds are not related to the source by this LLP.

This LLP does not close a producer row or an iterator cell. It does not
give all-order coverage or a whole-source refinement. Status is Draft.

## Behaviour

### B1: The projected caller statements

Prose-only. The module binds one action to each statement or call below.
The symbol branch is the LLP 0168 projection at
`Source packages/react-server/src/ReactFlightServer.js:5350@f732f2ad70f3`.

| Action | Source | Projection |
| --- | --- | --- |
| `C3468` | `:951` `createTask`, `:3468` `nextChunkId++` | `tid`, `nci` |
| `C3504` | `:3504` `pendingChunks++` | `pend`; the root task ID `rid` |
| `R3668` | `:3668-3676` next own key, `:3572` toJSON test, `:3634` `renderModel`, `:4636` `renderModelDestructive` dispatch | the root cursor `rcur`; the kind of the slot and value |
| `T3468` | `:5029` `serializeThenable`, `:1706` `createThenableTask`, `:3454` `createTask`, `:3468` `nextChunkId++` | `tid`, `nci` |
| `T3504` | `:3504` `pendingChunks++` | `pend`; the Promise task `ptask` |
| `T5031` | `:5031` strong reference, `:4023` `'$@' + hex` | the token `<<"$@", id>>` |
| `SymStep` | `:5350-:5374`, LLP 0168 actions `L5352`–`L5374` | `ws`, `nci`, `pend`, `imp` |
| `SymRet` | the return of `:4636` or `:7763` | the token is the branch result |
| `R3686` | `:3686` `resolved[key] = resolvedValue` | adds `<<slot, token>>` to `rtoks`; `rcur + 1` |
| `E7687` | `:3690` loop end; in `emitChunk` (`:7812`), `:7687-7688` `stringify` and `emitModelChunk(task.id)` | appends the root row to `reg` |
| `E7821` | `:7821` `task.status = COMPLETED` | `rdone` |
| `T7733` | `:7733` a task that is not pending returns | `done` |
| `T7763` | `:7763` `renderModelDestructive(..., task.model)` dispatch | the kind of the resolved value |
| `T7817` | `:7817-7818` `stringify` and `emitModelChunk(task.id)` | appends the retry row `<<ptask, token>>` to `reg` |
| `T7821` | `:7821` `task.status = COMPLETED` | `done` |

`emitModelChunk` pushes the row on `completedRegularChunks` at
`Source packages/react-server/src/ReactFlightServer.js:6214@f732f2ad70f3`.
The root walk is `resolveModel` at
`Source packages/react-server/src/ReactFlightServer.js:7685@f732f2ad70f3`
and
`Source packages/react-server/src/ReactFlightServer.js:3668@f732f2ad70f3`.

The model keeps the root walk and the retry apart. The root walk writes
a token into the unfinished root row and moves the cursor. The root row
reaches `reg` only at the end of the walk. A retry writes its token into
its own row at the Promise task ID and does not move the cursor.

The Promise task reservation and the symbol reservation share
`nextChunkId`. The model has one counter `nci` for both.

The imported symbol model uses internal action names for the statements
at `:5370–5372`. The source line bindings are in LLP 0168 B1.

### B2: Premises of the caller projection

Prose-only. These premises are not checked.

- **C1. Root object.** The root is a plain object without `toJSON`
  (`:3572`). `renderModelDestructive` returns it without an allocation at
  `:7763` and at `:3634`. Its own keys enumerate once each, in slot
  order: scalar fields, then Promise fields. No key is integer-like or
  `__proto__` (`:3677`).
- **C2. Promise fields.** Each Promise field holds a distinct native
  Promise that the request has not seen, so `existingEntry` is undefined
  at `:4998`. Its status is fulfilled or pending, not rejected and not
  `pending_weak`. So `serializeThenable` creates one task (`:1706` or
  `:1808`). The retry runs with `task.model` set to the resolved value
  (`:1709` or the `then` callback). The resolved value is an admitted
  scalar. The request is not aborting. Allocated Promise task IDs are
  pairwise distinct, so the ID-to-slot lookup of each retry row has one
  witness. This is a caller premise, not a freshness result of B3.
- **C3. Scheduling.** The root task completes before any Promise retry.
  `performWorkWithRequest` retries a snapshot of `pingedTasks` (`:7903-7907`),
  so a ping during the root task waits for the next batch. So
  `completedRegularChunks` is empty when the root row is pushed. No other
  step runs inside a caller step. This is the LLP 0168 P2 argument,
  extended to the caller: the visited values call no user code.
  The model fixes the appropriate root phase, existing retry task and
  empty regular queue during the walk in its initial states. It does
  not establish these scheduler and queue conditions.
  [LLP 0171](0171-flight-scalar-schedule-refinement.explainer.md)
  checks them against the request schedule. Atomicity stays a premise.
- **C4. Inline scalars.** Text and singleton values encode inline. They
  allocate no ID and queue no row. The token is an injective function of
  kind and content (LLP 0165 B1–B2). Long text, which is outlined at
  `:4334`, and Date, which takes the `toJSON` path, are out of scope.
- **C5. Production.** No tee is attached (LLP 0168 P4). DEV branches,
  profiling and ledger rows add no regular row and no ID in this step.
- **C6. Symbol branch.** LLP 0168 P1–P5 hold at both call sites.

### B3: Each caller step is the abstract step

TLA tree/l4/flight-wire/FlightScalarCallerCompose.tla#CallerRefines

Start from any state of the universe: a label (`create`, `walk` or
`settle`), the input, the request fields `nci`, `pend`, `ws`, `imp` and
`reg`, the root cursor and tokens, the root task ID, the Promise task ID
and its status. Run the caller statements, with the LLP 0168 branch for
a symbol. The mapping `AbsC` sends:

- `rcur` to `cur`, `rdone` to `walked`, the Promise task ID to `pid`
  (with no task as `0`) and the task status to `settled`;
- `nci`, `ws` and `imp` to `next`, `wr` and `impQ` by the LLP 0168
  mapping `AbsSt`;
- the unfinished root row, while the walk runs, followed by the rows of
  `reg`, to `regQ`. A retry row maps to the Promise slot of its ID.

When the caller step returns:

- `create`: `AbsC` is `Init0`, and `pendingChunks` is 1.
- `walk`: the mapped start state satisfies the abstract walk guard,
  and `AbsC` is `Walk` of that state. The local universe includes the
  scalar field, the Promise field and the end of the walk under C3.
- `settle`: `AbsC` is `Settle` of the mapped start state when the
  abstract settle guard holds. Otherwise the retry returns at `:7733`,
  and `AbsC` is the mapped start state.
- `pendingChunks` grew by the number of IDs reserved, for a Promise task
  or a symbol.
- No admitted symbol reaches the throw.

`Init0`, `Walk`, `Settle` and `Guard` are the LLP 0165 operators, not
copies. A start state that cannot reach the return is a deadlock, which
the check reports. Under C3 no other step sees the intermediate states,
so only the end state is compared.

### B4: Candidate reduction to the local step universe

Prose-only. The following cases explain proposed maps from a larger
violating start state into the checked B3 universe. They are hand
readings of the module text.

1. **Fields.** `AbsC` is a record. Each of its fields reads a fixed set
   of concrete fields: `cur` reads `rcur`, `next` reads `nci`, `pid`
   reads `ptask`, `regQ` reads `rdone`, `rid`, `rtoks`, `reg` and
   `ptask`, and so on. A field that the caller statements and the
   abstract operator both leave unchanged, and whose map reads only
   unchanged fields, is equal at the end. So a violation is in a field
   that the step writes. Each label varies the fields that its
   statements or these maps read. It fixes the others at one value.
   For a Promise field and the end of the walk, `ws` and `imp` are fixed.
   For a scalar field, `ptask` is fixed.
2. **Slots.** The model has one scalar field and one Promise field. A
   walk step reads the slot at the cursor and its kind. A retry reads
   its own slot. Earlier root tokens are a set, and both sides add the
   same slot with the concrete or the abstract token. If
   `S ∪ {a} ≠ S ∪ {b}`, then `{a} ≠ {b}`. So earlier tokens are dropped
   for a scalar field and kept as one witness for a Promise field. Other
   Promise slots are copied by both sides. The input is null outside the
   read slot.
3. **Keys.** The symbol visit is LLP 0168 B4 item 1: the key of `v` and
   at most one other key. Text content is copied, not compared. The two
   model values of `Pool` cover both cases.
4. **Old rows.** Both sides keep the old rows of `imp` and `reg` and
   append one row or none. The mapping is pointwise. `SlotOf` reads
   `ptask`, which a retry does not change and which has distinct
   allocated IDs by C2. So the old prefix maps the
   same on both sides. One witness row and the empty queue are kept.
5. **IDs.** The statements copy IDs, form `nci + 1` and compare with
   `Undef`. The abstract operators do not compare IDs. After items 1
   and 4, a label holds at most five relevant IDs. A scalar field holds
   the LLP 0168 set. A Promise field holds `nci`, `nci + 1`, the old
   Promise task ID and one root token ID. The end holds two token IDs,
   the root ID and the Promise task ID. A retry holds two map entries,
   `nci`, `nci + 1` and the Promise task ID. The root ID is only copied
   as a row ID on both sides outside the end, so it is set to `0`. The
   dense ranking is injective, keeps order and keeps the successor. It
   maps into `0 .. 4` with `nci ≤ 3`.
6. **Pending count.** The property reads only the difference, so `pend`
   is shifted to `0`.
7. **Enabledness.** Each test reads the slot kind, the value kind, the
   end of the cursor, the task status, or an LLP 0168 test. The maps
   above keep each of these. The proposed map would need to preserve a premature deadlock as well.

The checked B3 universe includes all its admitted initial states,
including unreachable ones. The proposed extension needs the maps
above to preserve violations from larger inputs. That cutoff argument transfer
remains open.

### B5: Limits and the open transfer

Prose-only. B3 does not give these results:

- **Flush, transport and client.** `DeliverImp`, `DeliverReg`, their
  guards and `Done` are not related to the import and regular row loops
  at `Source packages/react-server/src/ReactFlightServer.js:8050@f732f2ad70f3`,
  the byte stream or the client.
- **Scheduler.** C3 is a hand reading. The order of retries and flushes
  is not checked against
  `Source packages/react-server/src/ReactFlightServer.js:7901@f732f2ad70f3`.
- **Other allocations.** B3 requires that a step makes no reservation
  other than a Promise task or a symbol. Two benign mutants show that an
  extra reservation fails B3 even though the client can decode the
  same values. A source path that outlines a value needs a mapping with
  an ID renaming. This LLP does not give one.
- **Other kinds.** Date, long text, nested objects, rejected and weak
  Promises, repeated Promises (LLP 0164) and DEV are out of scope.

## Boundary contract

A candidate composition would map each `create`, `walk` and `settle`
step to an LLP 0165 step with the same label. It must discharge C1–C6,
justify the applicable bound and relate the `imp` and `reg` labels. B3 does not give the transfer of
`CompletedAgrees` to the source.

## Sources

- `Source packages/react-server/src/ReactFlightServer.js:951@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3454@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:3468@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:3504@f732f2ad70f3`
  create a task with the next ID and count one pending chunk.
- `Source packages/react-server/src/ReactFlightServer.js:3572@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4636@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:5000@f732f2ad70f3`
  test `toJSON` and dispatch a field value.
- `Source packages/react-server/src/ReactFlightServer.js:5029@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:5031@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:1699@f732f2ad70f3`
  and
  `Source packages/react-server/src/ReactFlightServer.js:1680@f732f2ad70f3`
  outline a Promise field to a task.
- `Source packages/react-server/src/ReactFlightServer.js:7733@f732f2ad70f3`
  retries only a pending task.
- `Source packages/react-server/src/ReactFlightServer.js:4015@f732f2ad70f3`
  encodes the by-value token.

## Invariants

None. B3 is a step refinement for all-order coverage work, not a pass of the round-trip
invariant.

## Model

`FlightScalarCallerCompose` has one action per row of B1 and a final
stutter. `A` instantiates `FlightScalarIndependence` with one scalar
field and one Promise field. `B` instantiates `FlightSymbolReserveRefine`
with the same variable names, and `SymStep` runs its nine statement
actions. History variables `a0` and `p0` hold the mapped start state and
the start pending count.

The local checker universe is the target of the candidate reduction in B4. `Pool = {c1, c2}` gives two symbol keys and two text
values. IDs are `0 .. 4`, `nci ∈ 0 .. 3` and `pend = 0`. The `walk` label
covers the scalar field, the Promise field and the end. The `settle`
label covers a pending and a completed task. The model does not assume
global ID freshness or reachable start states. It does assume distinct
allocated Promise IDs under C2 and the phase and queue conditions in C3. Local Java
TLC 1.7.4 reports 806,199 distinct states.

Mutants, each caught by `CallerRefines`:

- Benign, the decoded model can stay correct: a Promise task takes the
  ID after the increment; a Promise task makes one more unrelated
  reservation on the counter; a root text field is outlined to its own
  row at a fresh ID.
- Not benign: the cursor does not move; a Promise task is not counted in
  `pendingChunks`; a retry token goes into a root-shaped row; a retry row
  uses the next ID; a completed task is retried again; the end of the
  walk does not push the root row.
- Imported text: `Walk` does not advance `next` for a Promise field;
  `Settle` queues its row at `next`; the LLP 0168 branch takes the ID
  after the increment. So the composition binds the live LLP 0165 and
  LLP 0168 texts.

## Rulings

The existing rules for cutoff argument, all-order coverage and executable verification apply. This LLP adds no ruling.

## Verification and completion

Run:

```sh
pnpm check --only FlightScalarCallerCompose
```

Run the [reference and pairing checks in LLP 0001](0001-project-setup.guide.md#verify) on the same checkout.

The first command runs the module and its 12 mutants. B3 is checked
in the configured local universe. B4 describes the open extension. B1 and C1–C6 are hand readings and
premises. B5 stays open. No coverage unit closes.
