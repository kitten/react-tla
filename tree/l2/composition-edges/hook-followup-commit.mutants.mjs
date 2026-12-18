const fault = (name, property, find, replace, config = 'HookFollowupCommit.cfg') => ({
  name, property, find, replace, config, file: 'HookFollowupCommit.tla',
});

export default [
  fault('hook-layout-before-ref', 'AttachedHookSite',
    'turn = "attach" /\\ F!Finish', 'turn = "attach" /\\ UNCHANGED fv'),
  fault('hook-passive-mislabeled-layout', 'PhaseHookSite',
    'RecordIssue("passive", PassiveLog)', 'RecordIssue("layout", PassiveLog)'),
  fault('hook-stale-root-frame-stamp', 'RootHookFrame',
    'id |-> screen.id, source |-> source', 'id |-> screen.id - 1, source |-> source'),
  fault('hook-drop-queued-prefix', 'TicketHookBatch',
    'Evaluate(stored, issued.calls)', 'ReduceValue(stored, issued.calls[Len(issued.calls)])',
    'HookFollowupCommit.alt.cfg'),
  fault('hook-reverse-batch-order', 'TicketHookBatch',
    'Evaluate(stored, issued.calls)', 'Evaluate(stored, <<issued.calls[2], issued.calls[1]>>)',
    'HookFollowupCommit.alt.cfg'),
  fault('hook-publish-equal-result', 'TicketHookBatch',
    'IF result = stored', 'IF FALSE'),
  fault('hook-bypass-service-after-paint', 'TicketHookBatch',
    'turn\' = "ready"',
    'turn\' = IF painted = screen.id /\\ payload = <<"inc">> THEN "done" ELSE "ready"'),
  fault('hook-drop-equal-run-record', 'TicketHookBatch',
    "run' = [id |-> issued.id, prior |-> stored, entries |-> 1, result |-> result]",
    "run' = IF result = stored THEN NoRun ELSE [id |-> issued.id, prior |-> stored, entries |-> 1, result |-> result]",
    'HookFollowupCommit.alt.cfg'),
  fault('hook-strand-issued-batch', 'HookTurnEnabled',
    'turn = "ready" /\\ issued # NoIssue', 'turn = "ready" /\\ issued = NoIssue'),
];
