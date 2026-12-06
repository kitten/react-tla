# Open questions

Questions from Q32 on. A question stops only the part it blocks.
Q32–Q54 and Q61 are closed in [the decision log](../decisions.md).
Q55–Q60 were decided separately. Q62 and Q63 are closed. Q64 and Q65 are closed. New questions start at Q66.

## Q32 (closed)

Does a gesture render leave a scheduler task after the scheduling microtask?

`flushSyncWorkAcrossRoots_impl` flushes a gesture render together with sync work (`ReactFiberRootScheduler.js:204`). `includesSyncLane` is only the sync and sync-hydration lanes (`ReactFiberLane.js:609`). `scheduleTaskForRootDuringMicrotask` therefore takes the non-sync branch for a gesture lane and can schedule a task (`ReactFiberRootScheduler.js:427`) before that flush runs.

| Option | Reading | Effect |
|---|---|---|
| A | Treat a gesture render like sync: the microtask flushes it and leaves no scheduler task | Rejected by the probe |
| B | Flush the gesture render and also keep the scheduler task that line 427 schedules | Matches `scheduleTaskForRootDuringMicrotask` read on its own |
| C | Leave gesture out of this leaf until the lanes leaf names it | Sync, one task per other root, and continuation stay |

Closed by the probe. The pinned build keeps the gesture lane and one scheduler task after the microtask. The host gesture callback is not called. React 19.3.1 has no public gesture entry. The model follows that observation. R-031 records the divergence from the flush comment.

## Q33 (closed)

Should a suspended sync lane still force a sync root?

`getNextLanes` skips suspended lanes that have not been pinged before it picks the highest open lane (`ReactFiberLane.js:243`). `LaneSelection` says a pending sync class is the root. The lanes model only suspends deferred lanes, so a pending sync class is never suspended.

| Option | Reading | Effect |
|---|---|---|
| A | Keep sync unsuspended in this leaf | The class contract stays as it is. Suspended sync belongs with suspense |
| B | Remove a suspended, unpinged lane from the abstract pending set | Suspending sync would change `pending` without a `LaneSelection` step, so the seam would have to grow |
| C | Let a transition render while a suspended sync lane stays pending | Contradicts `SyncRendersBeforeDeferred` |

Recommendation: A. The deferred skip-until-ping rule stays in the lanes leaf. Do not weaken `LaneSelection` for this.

## Q34 (closed)

Three fibers cannot hold an outer consumer and an inner consumer of the same context at once. That shape is an outer provider, an outer consumer, an inner provider, and an inner consumer.

| Option | Reading | Effect |
|---|---|---|
| A | Keep the bound at 3 | `inner-only` is the chain. Two consumers of one provider are a separate shape. A four-fiber witness waits for L2 |
| B | Raise this leaf to 4 fibers | One tree shows both readings |
| C | Let the middle fiber be both the inner provider and a consumer of the context above it | One node has two roles |

Recommendation: A. The leaf stayed at three fibers.

## Q35 (closed)

Does the context contract have to say that an unchanged value skips calling the consumer?

`updateContextProvider` pushes the new value. Object.is at `ReactFiberNewContext.js:446` decides whether a changed ancestor is propagated. That walk does not stop at a nested provider, so an outer change can still schedule a consumer under an inner provider. The bailout path still pushes the nested value before the read (`ReactFiberBeginWork.js:3793`).

| Option | Reading | Effect |
|---|---|---|
| A | The contract states the value read, not that an unchanged value skips the consumer | The skip belongs with render |
| B | The contract also states the bailout | An unchanged value means those consumers are not rendered |
| C | Model the propagation walk, including consumers scheduled under a nested provider | They still read the nested value |

Recommendation: A. `revised` means the committed value changed. It does not mean React skipped the consumer function.

## Q36 (closed)

The scheduler package's real timeouts are -1, 250, 5000, 10000, and 2^30-1. Three tasks at clock 3 did not finish the exhaustive check in seconds.

| Option | Reading | Effect |
|---|---|---|
| A | Abstract timeouts 0, 1, 3, 4, 9 and two tasks | Immediate 0 is already expired at the start time, matching the boundary. Normal 3 matches the boundary's normal timeout |
| B | Keep three tasks and drop idle or delay from the exhaustive next | A larger task count, a smaller alphabet |
| C | Keep the real milliseconds and check only the fixture scripts | No exhaustive timeout order |

Recommendation: A. That is the bound this leaf checks. The fixture replay still uses the published mock's real timeouts.

## Q37 (closed)

Does an expired deferred render ignore the yield flag?

`shouldTimeSlice` is false for a sync lane and for an expired lane (`ReactFiberWorkLoop.js:1117`), so those renders use the sync loop and do not consult the host yield. This leaf only ignores the flag for the sync class.

| Option | Reading | Effect |
|---|---|---|
| A | Leave expiration out. A deferred class honors the yield flag | The caller passes the flag. An expired lane that must not yield waits for Plan 5 |
| B | Add an expired input. An expired deferred class uses the sync loop | The flag is ignored for that class |
| C | Treat the flag as already clear when the class is expired, with no extra input | The leaf invents an expiration rule |

Recommendation: A. The class and the flag are inputs, and INV-STARVE is Plan 5. The leaf follows A.

## Q38 (closed)

Can a yield sit between one child's complete and the next sibling?

A chain completes every parent in one complete step. A root with two children can finish one child, yield, and then begin the other. Both shapes use at most three nodes.

| Option | Reading | Effect |
|---|---|---|
| A | Keep a chain. Complete bubbles from the leaf to the root in one step | A yield happens after begin, while a later node is still unbegun |
| B | Use a root and two children | One complete can be followed by a yield before the other child |
| C | Raise the bound above three nodes | Both shapes fit in one model |

Recommendation: A. The fixtures fit on a chain. Sibling order belongs with child reconciliation. The leaf follows A.

## Q39 (closed)

`enableViewTransition` is true at this pin. `commitRoot` sets the status to the mutation phase and, when a view transition starts, hands mutation and layout to `startViewTransition` as separate callbacks (`ReactFiberWorkLoop.js:3849`). Otherwise it runs mutation, then layout, in one call (`ReactFiberWorkLoop.js:3866`). Can this leaf observe a commit after mutation and before layout?

| Option | Reading | Effect |
|---|---|---|
| A | The phase machine may stop before layout. That state is not finished. The animation stays out of this leaf | The stop fixture and the phase order |
| B | Mutation and layout are one action. A view transition is a separate leaf | No stop-before-layout state |
| C | Model `startViewTransition` and the deferred layout callback here | The animation joins this leaf |

Recommendation: A. A commit that has not reached layout is not finished, and the next commit waits for that layout. The leaf follows A.

## Q40 (closed)

Does a callback ref that returns no cleanup belong in this leaf? On detach, React calls that function with null when no cleanup function was stored (`ReactFiberCommitEffects.js:885`).

| Option | Reading | Effect |
|---|---|---|
| A | This leaf's callback returns a cleanup. Calling the ref with null is the same clear, and it is not a second state | One cleanup count |
| B | Model both detach paths | A flag for whether a cleanup function exists |
| C | Only object refs | Drops the cleanup fixture |

Recommendation: A. That is what the model checks.

## Q41 (closed)

Does this leaf include StrictMode's extra attach cycle or a hidden Activity subtree?

| Option | Reading | Effect |
|---|---|---|
| A | One attach on mount and one detach on unmount. The dev double-invoke belongs with effects. A hidden subtree belongs with the tree order in Plan 4 | This leaf |
| B | Mount runs attach, cleanup, then attach again | A dev-only cycle |
| C | Skip detach and attach while the subtree is hidden | An offscreen flag |

Recommendation: A. That is what the model checks.

## Q42 (closed)

For a live update, layout setup and layout cleanup walk children before the parent. Deletion runs the parent's layout cleanup before its children. The passive deletion comment says parent then child. The catalogue's INV-EFFECTS says children before parents within a phase.

| Option | Reading | Effect |
|---|---|---|
| A | This leaf orders one component's own list. Tree order is Plan 4 | What this leaf does |
| B | Record parent-before-child for deletion, and children-before-parents for a live update | The leaf would grow a tree |
| C | Model children before parents for every phase, including deletion | Contradicts the deletion comment |

Recommendation: A. One component has no parent or child. Plan 4 has to reconcile the catalogue with the deletion comment. No ruling, because this leaf has no replayed counterexample.

## Q43 (closed)

`updateEffectImpl` skips the comparison when the deps array is null, so a missing list runs every time (`ReactFiberHooks.js:2659`). `areHookInputsEqual` compares elements with `Object.is` (`ReactFiberHooks.js:491`).

| Option | Reading | Effect |
|---|---|---|
| A | One dependency in {0, 1, 2}, equality by identity | What this leaf does |
| B | Add a value that never compares equal, for a missing deps array | A fourth dependency |
| C | Model a two-element deps array | A larger comparison |

Recommendation: A. The null-deps path is a different input shape.

## Q44 (closed)

Insertion is a third hook kind (`ReactHookEffectTags.js:18`, `mountInsertionEffect` at `ReactFiberHooks.js:2770`). It runs in the mutation phase, before layout.

| Option | Reading | Effect |
|---|---|---|
| A | Kinds stay layout and passive | What this leaf does |
| B | Add insertion as a list that runs before layout, still one component | A third list |
| C | Fold insertion into the layout list | Hides the mutation phase |

Recommendation: A. Insertion belongs with mutation-before-layout in Plan 4.

## Q45 (closed)

This leaf runs the passive list before the next update or unmount. A deletion before that flush can find no stored destroy, so the cleanup call is skipped (`ReactFiberCommitEffects.js:264`).

| Option | Reading | Effect |
|---|---|---|
| A | A commit is closed: layout list, then passive list, before the next update or unmount | What this leaf does |
| B | Allow unmount between the lists, and clean up only effects whose setup has run | An open flush in this leaf |
| C | Model delete-before-flush as a skipped passive setup and a skipped cleanup | Commit-phase scheduling in this leaf |

Recommendation: A. An open passive flush is commit-phase scheduling for Plan 4.

## Q52 (closed)

May INV-WIRE ignore the identity of a typed array or DataView's backing
buffer? Yes. The [decision](../decisions.md) and R-082 record the one
exception and its evidence. This does not change arrival-order
independence. Q52 addressed backing identity only.

## Q53 (closed)

May INV-WIRE also ignore ordinary record identity? Yes. The
[decision](../decisions.md) and [R-083](rulings.md#r-083) record the
qualification and the standing guidance for identity-only differences.
The arrival-order requirement is unchanged.

## Q54 (closed)

Does round-trip equivalence include intentionally lost Error data? Production
expects a generic Error rather than its redacted content. Development
retains Error content subject to separately documented rulings. The
[decision](../decisions.md) also covers further intentional, source-documented
wire losses. The arrival-order requirement is unchanged.

## Q61 (closed)

Does INV-WIRE require identical final trees when a renderer retains
delivery history? No. The [decision](../decisions.md) requires equal
completed decoded models for every legal arrival order. The final-tree
guarantee applies with fixed render inputs only when the renderer does
not retain delivery history. See [R-088](rulings.md#r-088).

## Q62 (closed)

Can Plan 9 round 3 land with a qualified pass for partial arrival-order
coverage? No. See the [decision](../decisions.md) and the
[schedule proof and evidence limits](flight-wire-all-orders.md).

## Q63 (closed)

Do serviced async-iterator calls after each reader’s first rejection count
toward completed decoded equality? Yes, including late calls into retained
slots. The [Driver ruling](../decisions.md) blocks round 3 on the audited
pair as originally ruled. Q64 classifies that exact failure without
changing the observation. Q62 still has no qualified pass.

## Q64 (closed)

How should the pinned schedule-dependent surplus `next()` result be handled?
Phil ruled it a React bug and allowed only the audited failure in the gate.
It remains failed, without changing the contract or waiving wider coverage.
See the [decision](../decisions.md) and [local draft](react-bug-q64-draft.md).

## Q65 (closed)

Are late and prompt `pipe()` both in-scope schedules, and how should the
audited LLP 0138 authored-item disagreement be handled? Both are in scope.
Phil ruled the disagreement a React bug and allowed only that audited
failure in the gate. It remains failed, without changing the contract or
waiving wider coverage. See the [decision](../decisions.md) and
[local draft](react-bug-q65-draft.md).
