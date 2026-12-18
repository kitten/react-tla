# A queued root callback escapes cancellation during a suspended gesture commit

Local draft only. Not filed. See R-039 in [rulings](../../llp/0013-root-schedule.explainer.md#r-039).

## Build

The original observation used experimental React at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The first trigger also reproduces at `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
in development and production using both mutation and
persistence of the custom reconciler host with the Scheduler mock.
The eager transition probe is off and the host does not expose
`startViewTransition`. The stable release has no gesture entry.

## Reproduction

Run the fixture from this repository after `pnpm build react`.

```sh
NODE_ENV=development pnpm exec node tree/l0/root-schedule/drive.mjs gesture \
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

The cancel-before-clear diagnostic leaves the flush empty. Two prior
gesture-plus-default commits can instead restart twice (1088 → 64).
A second site needs no detached callback. Queue a transition on r2,
drain, then queue a gesture and transition on r1 and drain. The sync pass
in r2's commit renders r1's gesture without cancelling its tracked task
(`rr8-m1-cross`). A passive callback after a paint stop does this too
(`rr8-m1-paint`). Both start the gesture twice. Reversing task age by
submitting all three together gives one start. Only cancelling in the
sync pass fixes this site (one start, 576). See the
[diagnostic fixtures](../../llp/0013-root-schedule.explainer.md#r-039)
and the original full run record at `60478f12:docs/support/react-bug-r039-draft.md`
for the partial and multiple-callback schedules.
