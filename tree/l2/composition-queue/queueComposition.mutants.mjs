const model = 'QueueComposition.tla';
const search = '../../l1/concurrent-updates/QueueSearch.tla';
const ledger = '../../l1/concurrent-updates/ConcurrentUpdatesContract.tla';
const fault = (name, property, find, replace, { file = model, linked = false } = {}) => ({
  name, property, find, replace, file, module: model,
  config: linked ? 'QueueComposition.alt.cfg' : 'QueueComposition.cfg',
});

export default [
  fault('link deferred work to sync', 'QueueProjection',
    "\n        /\\ selected' = LanePolicy!Expand(LanePick, LaneLinks)",
    `\n        /\\ selected' = IF root = Sync THEN {Sync, "d"} ELSE LanePolicy!Expand(LanePick, LaneLinks)`,
    { file: search, linked: true }),
  fault('walk in a different class', 'RenderBinding',
    "Walk!Start(work'.class, Depth)", 'Walk!Start(Sync, Depth)'),
  fault('shrink the captured cut', 'ReservationCut',
    'W!Capture(Len(submitted)+1, root)', 'W!Capture(Len(submitted), root)', { file: search }),
  fault('use the canceled ticket at mutation', 'MutationReceipt',
    'owner |-> ticket, cut |-> work.cut', 'owner |-> IF canceled = {} THEN ticket ELSE 1, cut |-> work.cut',
    { file: search }),
  fault('admit a sync call after seal', 'MutationReceipt',
    'P!Publication(work.cut, selected)', 'P!Publication(Len(submitted)+1, selected \\cup {Sync})',
    { file: search, linked: true }),
  fault('drop the prior receipt from the rebase word', 'MutationReceipt',
    "LAMBDA i: i \\in receipts'", "LAMBDA i: i \\in receipts' \\ receipts", { file: ledger, linked: true }),
  fault('begin with an unrelated fold', 'BatchPayload',
    'Batch!Begin(BatchOffer)', 'Batch!Begin([BatchOffer EXCEPT !.values[1] = <<>>])'),
  fault('publish the previous root receipt', 'RootReceipts',
    'Root!Publication(RootOffer, MutationLog)',
    'Root!Publication([RootOffer EXCEPT !.applied = visible.applied, !.context = visible.context,' +
      ' !.contextReads = <<visible.context,visible.context>>], MutationLog)'),
  fault('accept a stale reply by text', 'SearchBinding',
    'accepted == app.current = 1', 'accepted == Label(app.current) = Label(1)', { file: search }),
  fault('leak a rejected result into the preview frame', 'SearchBinding',
    'state.current, state.result, state.preview',
    'state.current, IF state.phase = "preview" /\\ policy = "failed" THEN Final ELSE state.result, state.preview',
    { file: search }),
  fault('give the second Action the wrong predecessor', 'SearchBinding',
    'C!Start(Final+1,Final)', 'C!Start(Final+1,0)', { file: search, linked: true }),
  fault('reverse the reducer fold', 'ReducerValue',
    'Reduce <- AppendId', 'Reduce <- LAMBDA ids, call: <<call.id>> \\o ids', { linked: true }),
  fault('block layout', 'CanFinish', 'Commit!Layout /\\ Batch!Layout', 'FALSE /\\ Commit!Layout /\\ Batch!Layout'),
  ...['Host', 'Clock', 'Network'].map(service => fault(`leave ${service.toLowerCase()} service unfair`,
    'PilotProgress', `WF_jointVars(Joint${service})`, 'TRUE')),
];
