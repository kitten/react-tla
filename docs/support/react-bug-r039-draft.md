# Draft: a queued root callback escapes cancellation during a suspended gesture commit

Local draft only. Not filed. See R-039 in [rulings](../../llp/0013-root-schedule.explainer.md#r-039).

## Build

Experimental React at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Reproduced in development and production using both mutation and
persistence of the custom reconciler host with the Scheduler mock.
The eager transition probe is off and the host does not expose
`startViewTransition`. The stable release has no gesture entry.

## Reproduction

From this repository after `pnpm build react`, the witness is:

```sh
NODE_ENV=development node tree/l0/root-schedule/drive.mjs gesture \
  development mutation gesture-ordinary-keeps-detached-transition-task
```

Use matching `NODE_ENV` and mode arguments for production, or replace
`mutation` with `persistence` to use the other host.

1. Mount a concurrent root with a `useOptimistic` gesture value and an
   ordinary state value. Keep the gesture active and log renders and
   calls to the host's `startGestureTransition`.
2. In one event, schedule a gesture update, a default-priority update and
   a transition update on that root. The continuous-priority variant
   reproduces as well.
3. Drain microtasks. Ordinary work renders first, then the gesture starts.
   The root's pending lane mask is 320 and its callback node is null.
4. Without a new update or completing the gesture, flush the Scheduler.

The escaped callback renders the transition, interrupts the suspended
gesture commit and starts the gesture again. With the transition update
submitted last, the flush logs `r1:mounted:transition|r1:gesture:transition`
and leaves only lane 64. The discrete-priority control leaves mask 320
and produces no renders on the flush, provided no earlier claimed
ordinary flush has already left a runnable callback.

The callback can survive later drains. On the same root, try either
sequence without flushing the Scheduler between drains:

| First event, then drain | Second event, then drain | Final Scheduler flush |
|---|---|---|
| Default or continuous plus transition | Gesture plus discrete | Mask 320 and null callback before the flush. Logs `r1:mounted:discrete|r1:gesture:discrete`, then mask 64. |
| Gesture plus default or continuous | Discrete plus transition | Mask 576 and null callback before the flush. Logs `r1:mounted:transition|r1:gesture:transition`, then mask 64. |

In both sequences the cancel-before-clear diagnostic makes the final
flush empty and leaves the pre-flush mask unchanged. In the second
sequence, a Scheduler flush between the two drains consumes the
detached callback without rendering. The final flush then stays
empty at mask 576, even without the diagnostic patch.

## Partial runs and multiple queued callbacks

Stopping after a different callback leaves the detached callback alive.
For example, schedule default plus transition on r1 and drain, then
schedule continuous work and drain. Run one Scheduler slice with
`unstable_flushNumberOfYields(1)` to run the continuous callback.
Queue gesture plus discrete and drain. The next full Scheduler flush
still starts the gesture again, reducing r1's mask from 320 to 64.
Running to the next paint after default plus transition also leaves
a callback unlinked by the transition commit. That callback can
render a later transition during the suspended gesture.

Two drained gesture-plus-default events can leave two callbacks.
After a later transition and drain, the full Scheduler flush logs
`r1:gesture:default|r1:mounted:transition|r1:gesture:transition`,
starts the gesture twice, and reduces the mask from 1088 to 64.
With one prior ordinary commit, it starts the gesture once and leaves
mask 576. With the cancellation diagnostic and two prior commits,
it starts the gesture once and leaves mask 1088.

## A second site: the sync pass leaves the gesture root's task

This is a second code site with the same symptom. It needs its own
fix. A fix for the unlinked callback above does not change it, and a
fix for this site does not change the unlinked callback.

No unlinked callback is needed. On a second root r2, schedule a
transition and drain. Then, in one event, schedule a gesture update and
a transition update on r1 and drain. r1's pending lane mask is 576 and
both roots have a tracked task; r2's task is older. A full Scheduler
flush logs
`r2:transition0|r1:gesture:mounted|r1:mounted:transition1|r1:gesture:transition1`,
starts the gesture twice and leaves r1 at mask 64.

r2's commit ends with the sync-work pass across roots, which treats a
gesture render as sync work (`ReactFiberRootScheduler.js:204-205`).
That pass renders r1's gesture and suspends its commit, but it does not
cancel r1's tracked task. No microtask runs before the Scheduler
reaches that task. It renders the transition, which restarts the
suspended commit, and its own commit renders the gesture again. A
passive-effects callback left queued by a paint stop triggers the same
pass: transition, `unstable_flushUntilNextPaint()`, then gesture plus
transition and a drain; the full flush logs
`r1:gesture:transition0|r1:mounted:transition1|r1:gesture:transition1`.
With all three updates in one event, r1's task is older, renders the
gesture itself, and the flush starts it once. The cancellation
diagnostic below leaves both two-start traces unchanged. From this
repository the witnesses are the fixtures `rr8-m1-cross` and
`rr8-m1-paint`.

Three diagnostic copies separate the two sites, in development and
production:

| Diagnostic | First site, two drained gesture-plus-default events then a transition | Second site, `rr8-m1-cross` and `rr8-m1-paint` |
|---|---|---|
| Cancel the callback before the commit clears the node | 1 gesture start | 2 starts, unchanged |
| A callback that is not the root's task exits | 1 gesture start | 2 starts, unchanged |
| The sync pass cancels the task of the gesture it renders | 2 starts, unchanged | 1 start, lanes 576 |

## Expected behavior and isolation

The suspended-commit scheduling path treats the root as having nothing
to work on and cancels the tracked callback if one exists
(`ReactFiberRootScheduler.js:389–408`). That path runs only in a walk or
at the end of the root's own task. So there are two separate gaps. It
does not cancel a callback that the ordinary commit already unlinked
(first site). It does not cancel a tracked callback whose gesture a
sync pass rendered inside the same Scheduler run (second site). Neither
callback should resume work on that root while the gesture commit is
waiting.

The ordinary commit clears `root.callbackNode` without cancelling the
already queued task (`ReactFiberWorkLoop.js:3754,3775`). The callback
entry does not verify that this task is still tracked before choosing
lanes (`ReactFiberRootScheduler.js:483–570`). In a diagnostic copy,
cancelling the previous callback before clearing the node in the
no-passive-effects branch preserves the first drain and makes the
subsequent flush empty in the single-detached-task witnesses. In the
two-detached-task witness the tracked gesture can still render once,
but the second gesture start disappears. This is evidence for the
cause, not a proposed general patch.
