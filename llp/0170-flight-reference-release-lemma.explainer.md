# Flight decoder reference release on a symbol wake

**Type:** Explainer
**Status:** Draft
**Systems:** Plan 9 round 3, pinned production Flight client decoder

## Intent and status

Give one reusable lemma for the production client decoder at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`. The lemma is about the wake
of a pending registry symbol chunk whose wait list holds only
references. The list can hold several slots of one owner and slots of
several owners. Each reference fills its slot and takes one dependency
from its owner. An owner chunk is released only when its count is zero.

Keep three results apart:

- **Checked lemma (B3).** A statement-level projection of
  `resolveModelChunk`, `wakeChunk`, `fulfillReference` and
  `initializeChunkIfUnblocked`, from every admitted start state of a
  local universe, satisfies `RefReleaseLemma`. B4 gives a hand Q60
  argument that the universe keeps every violation of any size.
- **Modelled projection (B1–B2).** Each model action names one source
  statement. The binding is a hand reading of the pinned text. Premises
  P1–P5 are not checked.
- **Residual (B5).** The nested wake of a released owner, program
  calls, mixed lists, other value kinds and every failure path are not
  related to the source by this LLP.

This LLP does not close a coverage unit, a producer row or an iterator
cell. It does not give Q62 coverage. It adds no per-family claim. Status
is Draft.

## Behaviour

### B1: The projected source statements

Prose-only. The module binds one action to each statement below.

| Action | Source | Projection |
| --- | --- | --- |
| `L1019` | `:1019`, the status test of `resolveModelChunk` | `sst = "pending"` |
| `L1028` | `:1027-1033`, capture `chunk.value`, set `RESOLVED_MODEL` | the fixed list `L` |
| `L1034` | `:1034-1038`, `initializeModelChunk` of the symbol row | `sst = "init"` |
| `L1040` | `:1040`, `wakeChunkIfInitialized`, case `INITIALIZED` | enter `wakeChunk` at `i = 1` |
| `L729` | `:729-734`, the loop over the captured list | `i ≤ Len(L)` |
| `L2215` | `:2215-2221`, `parentObject[key] = mappedValue` | `fill[i] = Sym` |
| `L2226` | `:2226-2228`, the empty-key update | `hv[h]` |
| `L2273` | `:2273`, `handler.deps--` | `deps[h]` |
| `L2045` | `:2045-2057`, the tests of `initializeChunkIfUnblocked` | zero and `BLOCKED` |
| `L2016` | `:2061`, `initializeBlockedChunk` (`:2016-2032`) | `ost[h] = "init"`, `oval[h] = hv[h]` |

The steps are at
`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
and
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`.

The two kinds of update are both admitted and modelled:

- **Ordinary field.** The owner parse returned an object, so
  `handler.value` is not null. The reference writes its slot. The
  `:2226` test is false, also for a nested field named `''`. The owner
  is released with its own object.
- **Empty-key root.** The owner model is the reference itself. The
  parse at
  `Source packages/react-client/src/ReactFlightClient.js:6507@f732f2ad70f3`
  passes the wrapper `{'': rawModel}` and key `''`. `waitForReference`
  returns the placeholder null
  (`Source packages/react-client/src/ReactFlightClient.js:2396@f732f2ad70f3`),
  and `completeChunkInitialization`
  (`Source packages/react-client/src/ReactFlightClient.js:1232@f732f2ad70f3`)
  sets `handler.value` to that null. The write at `:2221` goes to the
  wrapper. The `:2226` test is true, so the owner is released with the
  symbol. Such an owner has this one reference and no other dependency.

### B2: Premises of the projection

Prose-only. These premises are not checked.

- **P1.** The row is a registry symbol row. Its parse returns
  `Symbol.for(name)` at
  `Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`
  and makes no reference. So `initializeModelChunk`
  (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`)
  leaves `initializingHandler` null, and `completeChunkInitialization`
  finds `chunk.value` null, after `beginChunkInitialization` set it.
  The chunk becomes `INITIALIZED` with no wake. `releasePendingChunk`
  (`Source packages/react-client/src/ReactFlightClient.js:578@f732f2ad70f3`)
  acts only in DEV.
- **P2.** Each owner parse completed before the row. So each owner
  handler has `chunk` set, the chunk is `BLOCKED`, `errored` is false
  and `deps` is the count of its listed references plus `ext0`, the
  dependencies outside this list. An ordinary owner has a non-null
  `handler.value`. A root owner has the null of B1, one listed
  reference and `ext0 = 0`.
- **P3.** Each reference is a distinct object at a distinct
  `(parentObject, key)`. It was made by `waitForReference`
  (`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`)
  from a plain `$id` string through `getOutlinedModel`
  (`Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`).
  So its path is empty, its map is `createModel`, its key is not
  `__proto__` (`reviveModel` at
  `Source packages/react-client/src/ReactFlightClient.js:6515@f732f2ad70f3`
  deletes that key), and its parent is not an element tuple and not
  `ELEMENT_FIELDS`. The model represents its slot by its list position.
- **P4.** Every listener on the list is a reference. No function
  listener is on it.
- **P5.** The wake of a released owner chunk at `:2032` changes no
  state that the loop reads. It does not change a listed owner handler
  or a listed slot. The captured array is not reachable from the symbol
  chunk after `:1032`, so nothing can append to it.

### B3: The release lemma

TLA tree/l4/flight-wire/FlightRefRelease.tla#RefReleaseLemma

Start from any admitted state of the universe: a wait list `L` of
references, owner kinds, `ext0` per owner, counts `ext0 + listed`, all
owner chunks `BLOCKED` and all slots empty. Run the wake. Then at every
step:

- Each owner is released at most once.
- An owner is released only when its count is zero, and only at the
  position of its last listed reference.
- At its release, every listed slot of the owner holds the symbol.
- No count falls below `ext0`.

When the wake returns:

- Every listed slot holds the symbol.
- Each owner count is `ext0`. So each reference took exactly one
  dependency.
- An owner is released if and only if it is listed and `ext0 = 0`.
- A root owner is released with the symbol. An ordinary owner is
  released with its own object.

The end-state conjuncts name only the counts and the kinds, not the
order of `L`. Every order of a list is in the universe. So the end state
does not depend on the order of the list. The release order does: owners
are released in the order of their last listed references.

The control path within an iteration is acyclic. Each iteration
advances the list index until it returns. Any path that gets stuck
earlier is a deadlock, which the check reports.

### B4: The universe keeps every violation

Prose-only. This is the hand Q60 bound for the check of B3. Take an
admitted start state of any size where B3 fails. These maps give an
admitted universe state where B3 fails. They are hand readings of the
module text.

1. **Owners.** Each action reads and writes only the owner
   `h = L[i].h` and the slot `i`. Each conjunct of B3 names one owner,
   or one slot and so its owner. So a violation is at one owner `g`.
   Delete every reference of another owner from `L`. The deleted
   iterations do not read or write the state of `g`. The renumbering of
   positions keeps order, so `relAt = Last(L, g)` and the slot
   conjuncts keep their values. The violation stays, with one owner.
2. **References of one owner.** A root owner has one reference. For an
   ordinary owner, `hv` is never null, so the `:2226` test is false
   and the key flags are not read. Let `g` have `c ≥ 3` references.
   Keep the first and last references, plus any middle slot that
   witnesses a bad write at release or at the end. Before the last
   decrement, both remaining lists contain the last reference, so
   both counts are greater than `ext0`. After that decrement both
   equal `ext0`. The zero test and release position are preserved at
   kept steps. Each kept slot has its own write, so deleting other
   slots cannot repair the witnessed write.
3. **Other dependencies.** The zero test and `deps ≥ ext0` read only
   `ext0` and the remaining listed count. Each `ext0 ≥ 1` behaves as
   `ext0 = 1`.

So one owner with at most three references and `ext0 ≤ 1` keeps the
violation. The universe has three owners, lists of length at most four
and `ext0 ∈ 0 .. 1`, so it covers this. It also shows interleavings of
up to three owners. B3 quantifies over all admitted start states, not
only reachable ones. This is a Q60 bound for B3 only.

### B5: Exact residual

Prose-only. B3 does not give these results. Each is a separate
obligation. The parse binding also excludes caller-built tee rows
through `beginRow` and `endRow`.

- **Nested wake of a released owner.** `initializeBlockedChunk` wakes
  the owner chunk's own list at `:2032`. P5 assumes that this wake does
  not touch a listed owner or a listed slot. An owner that waits on the
  chunk of another listed owner breaks P5: its count can fall before
  its own listed reference. This owner-to-owner chain is not modelled.
- **Program calls.** Function listeners on an owner chunk run inside
  that nested wake. They are eager calls. Calls that they schedule are
  deferred calls. Calls after the wake returns are late calls. None of
  the three is modelled. P5 assumes that no eager call reaches the
  decoder state of the loop.
- **Mixed lists.** A list with a function listener, such as a `then`
  on the symbol chunk, is excluded by P4.
- **Other value kinds and paths.** A chunk whose value is an object, a
  Lazy or a module, a path such as `$id:a`, an element tuple parent,
  and a map other than `createModel` are not covered. The tail
  `L2215`–`L2016` is shared with those wakes. The path walk and the Lazy
  loop at `:2092-2213` are not.
- **Cycles and the `BLOCKED` branch.** The symbol chunk is never
  `BLOCKED`, so `:795-835` of `wakeChunkIfInitialized` does not run.
  This is a hand reading. In the universe, a count reaches zero once, so
  the `BLOCKED` test at `:2055` is never false at zero. A mutant that
  drops that test is equivalent here and is not listed.
- **Failures and DEV.** Errored handlers, `rejectReference`, throws in
  the path walk, `HALTED` chunks, malformed rows, security and every
  DEV branch are out of scope.
- **Composition.** This LLP does not relate the release to the
  abstract models of round 3, to the renderer, or to any arrival order.
  It is not Q62 coverage.

## Boundary contract

A later client step can use B3 for the wake of a registry symbol chunk
with a reference-only list. It must discharge P1–P5. Where P5 fails, it
must model the nested wake. A later LLP can cite B3 for the per-slot
decrement and the release at zero instead of a new prose argument for
each family.

## Sources

- `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  resolves a pending model chunk and wakes its listeners.
- `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`
  fulfils each reference of the captured list.
- `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`
  writes the slot, updates a stale root value and takes one dependency.
- `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`
  releases the owner chunk only at zero.
- `Source packages/react-client/src/ReactFlightClient.js:3113@f732f2ad70f3`
  parses a symbol row.

## Invariants

None. B3 is a step lemma for Q62 work, not a pass of the round-trip
invariant.

## Model

`FlightRefRelease` has one action per statement of B1 and a final
stutter. `L`, `kind` and `ext0` are fixed after `Init`. `fill` holds the
slot of each list position. `hv`, `deps`, `ost` and `oval` are the
handler value, the count, the owner chunk status and its released
value. The history variables `relAt`, `relOK` and `nrel` record the
release position, whether every listed slot was filled at the release,
and the release count. `Item` is the index of `listeners[i]`.

The universe is B4: `Owners = {o1, o2, o3}`, lists of length `0 .. 4`
over references `[h, e]`, where `e` is a key of `''`, and `ext0 ∈ 0 ..
1`. `Admitted` restricts root owners as in P2. TLC finds 16,574 admitted
start states and 436,412 distinct states, at depth 29.

Mutants, each caught by `RefReleaseLemma`:

- Benign, the end state stays correct: the loop visits the list from its
  end; one decrement per owner takes all its listed references at its
  first slot. Both release an owner before its last slot.
- Not benign: release at a count of one; the last slot is not written;
  the empty-key update drops the stale-null test, so an ordinary owner
  that has a field named `''` gets the symbol as its value; no
  empty-key update, so a root owner gets null.

## Rulings

None. This LLP uses Q60 and Q62 as ruled.

## Verification and completion

Run:

```sh
pnpm check --only FlightRefRelease \
  --only ref-release-reverse-wake --only ref-release-bulk-decrement \
  --only ref-release-at-one --only ref-release-skips-last-slot \
  --only ref-release-empty-key-ignores-null-test \
  --only ref-release-no-empty-key-update
pnpm check:llp-refs
pnpm check:pairing
```

B3 with B4 is checked for the projection. B1 and P1–P5 are hand
readings and premises. B5 stays open. No coverage unit closes.
