# Draft: a queued root callback escapes cancellation during a suspended gesture commit

Local draft only. Not filed. See R-039 in [rulings](./rulings.md).

## Build

Experimental React at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
Reproduced in development and production using both mutation and
persistence of the custom reconciler host with the Scheduler mock.
The eager transition probe is off and the host does not expose
`startViewTransition`. The stable release has no gesture entry.

## Reproduction

From this repository after `pnpm build:react`, the witness is:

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

## Expected behavior and isolation

The suspended-commit scheduling path treats the root as having nothing
to work on and cancels the tracked callback if one exists
(`ReactFiberRootScheduler.js:389–408`). A callback that was unlinked
during the ordinary commit should not resume work on that root while
the gesture commit is waiting.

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
