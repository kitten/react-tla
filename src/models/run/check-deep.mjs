// Items that `pnpm check` runs and `pnpm check quick` does not: each took
// over 60 s in the full check at 00dfa89 (tla-ts 0.0.10, four checks of four
// workers at once; scripts/model/controls/check-iteration.md). Keys are tree-relative cfg
// paths and <mutants file>:<mutant name>.
export const deep = {
  models: [
    { key: "l0/update-queue/UpdateQueueRefinement.cfg", seconds: 412 },
    { key: "l0/root-schedule/RootScheduleContract.cfg", seconds: 352 },
    { key: "l0/scheduler/SchedulerContractRefinement.cfg", seconds: 297 },
    { key: "l4/flight-wire/FlightYieldDemand.cfg", seconds: 160 },
    { key: "l4/flight-wire/FlightRecordReturnSplitDemand.alt.cfg", seconds: 128 },
    { key: "l4/flight-wire/FlightRecordReturnSplitDemand.cfg", seconds: 128 },
    { key: "l0/context/ContextRefinement.cfg", seconds: 115 },
    { key: "l0/update-queue/UpdateQueue.cfg", seconds: 107 },
    { key: "l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.alt.cfg", seconds: 88 },
    { key: "l0/update-queue/UpdateQueueThreeClass.cfg", seconds: 82 },
    { key: "l0/context/Context.cfg", seconds: 67 },
  ],
  mutants: [
    { key: "l4/flight-wire/record-return.mutants.mjs:split-ind-no-wrefs-frame", seconds: 531 },
    { key: "l4/flight-wire/record-return.mutants.mjs:split-ind-text-no-wrefs-frame", seconds: 518 },
    { key: "l4/flight-wire/record-return.mutants.mjs:split-ind-no-chunk-frame", seconds: 245 },
    { key: "l4/flight-wire/yield-induction.mutants.mjs:done-missing-settlement", seconds: 127 },
    { key: "l4/flight-wire/record-return.mutants.mjs:split-client-close-ignores-listener", seconds: 94 },
    { key: "l4/flight-wire/record-return.mutants.mjs:split-ind-no-write-frame", seconds: 80 },
  ],
};
