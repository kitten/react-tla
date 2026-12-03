export default [
  {
    name: 'drain pending without copying to current',
    file: 'HookPendingBoundary.tla', module: 'ConcurrentUpdates.tla', property: 'DurableDrain',
    find: "durable' = durable \\o sharedPending",
    replace: "durable' = durable",
  },
  {
    name: 'propagate staged lanes to WIP but not current ancestors',
    file: 'FiberLanesBoundary.tla', module: 'ConcurrentUpdates.tla', property: 'LaneCoverage',
    find: "childLanes' = Below(childLanes[1] \\cup lanes)",
    replace: "childLanes' = childLanes",
  },
  {
    name: 'remove selected lanes when preparing work instead of committing',
    file: 'ConcurrentUpdates.tla', property: 'LaneRemoval',
    find: 'F!Read(selected\')\n  /\\ UNCHANGED <<qv, fv, hv, submitted, av, pub>>',
    replace: "F!Read(selected')\n  /\\ rootPending' = rootPending \\ selected'\n" +
      '  /\\ UNCHANGED <<qv, fiberLanes, childLanes, wipLanes, wipChildren, cleared, hv, submitted, av, pub>>',
  },
  {
    name: 'move the render cut past a dispatch still in staging',
    file: 'ConcurrentUpdates.tla', property: 'SafeHandoff',
    find: "cut' = Len(durable') + 1",
    replace: "cut' = Len(submitted) + 1",
  },
  {
    name: 'drop the reduced hook value when resuming WIP',
    file: 'ConcurrentUpdates.tla', config: 'ConcurrentUpdates.alt.cfg', property: 'ResumeEquivalent',
    find: 'UNCHANGED <<qv, lv, fv, hv, submitted, av, pub>>\n\nBegin',
    replace: "candidate' = IF phase = \"paused\" /\\ phase' = \"open\" THEN <<>> ELSE candidate\n" +
      '  /\\ UNCHANGED <<qv, lv, fv, hv, submitted, cut, pub>>\n\nBegin',
  },
  {
    name: 'skip handing dispatch to the update queue',
    file: 'ConcurrentUpdates.tla', property: 'UpdatesExactlyOnce',
    find: 'Q!Submit(call, lane, calculations)',
    replace: 'UNCHANGED qv',
  },
  {
    name: 'acknowledge only the root class and forget its entangled lanes',
    file: 'ConcurrentUpdates.tla', property: 'ReceiptsAdvance',
    find: 'Q!Publish(selected, cut, <<>>)',
    replace: 'Q!Publish({renderClass}, cut, <<>>)',
  },
  {
    name: 'publish the current render before the commit boundary',
    file: 'ConcurrentUpdates.tla', property: 'RefinesConcurrentUpdates',
    find: "R!Complete /\\ F!Restore\n  /\\ UNCHANGED <<qv, lv, hv, submitted, av, pub>>",
    replace: "R!Complete /\\ F!Restore\n  /\\ screen' = candidate\n" +
      '  /\\ UNCHANGED <<qv, lv, hv, submitted, av, commits>>',
  },
];
