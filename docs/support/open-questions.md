# Open questions

Questions from Q32 on. A question stops only the part it blocks.

## Q32

Does a gesture render leave a scheduler task after the scheduling microtask?

`flushSyncWorkAcrossRoots_impl` flushes a gesture render together with sync work (`ReactFiberRootScheduler.js:204`). `includesSyncLane` is only the sync and sync-hydration lanes (`ReactFiberLane.js:609`). `scheduleTaskForRootDuringMicrotask` therefore takes the non-sync branch for a gesture lane and can schedule a task (`ReactFiberRootScheduler.js:427`) before that flush runs.

| Option | Reading | Effect |
|---|---|---|
| A | Treat a gesture render like sync: the microtask flushes it and leaves no scheduler task | What `RootSchedule` does now |
| B | Flush the gesture render and also keep the scheduler task that line 427 schedules | Matches `scheduleTaskForRootDuringMicrotask` read on its own |
| C | Leave gesture out of this leaf until the lanes leaf names it | Sync, one task per other root, and continuation stay |

Recommendation: A, until a host trace shows a gesture task still queued after the microtask. Then switch to B. Sync flush, one concurrent task, and same-node continuation do not wait on this. No ruling id is used.
