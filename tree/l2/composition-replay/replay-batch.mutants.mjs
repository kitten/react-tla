const file = 'ReplayBatchComposition.tla';
const alternate = 'ReplayBatchComposition.alt.cfg';

export default [
  { name: 'replay-loses-passive-setup', file, config: alternate, property: 'OrdinaryAndReplay',
    find: 'ReplayLog("passive", "setup"))', replace: '<<>>)' },
  { name: 'ordinary-dispatch-cites-wrong-site', file, property: 'OrdinaryBatch',
    find: 'callback |-> Head(hits), actions',
    replace: 'callback |-> [Head(hits) EXCEPT !.site = "event"], actions' },
  { name: 'replay-leaves-ref-detached', file, property: 'RefBoundary',
    find: '!.rawRef = "root"], "replay-passive-setup"',
    replace: '!.rawRef = "clear"], "replay-passive-setup"' },
  { name: 'replay-starts-with-passive-debt', file, property: 'CommitBoundary',
    find: 'I!Flush /\\ W!Passive', replace: 'UNCHANGED iv /\\ W!Passive' },
  { name: 'validation-counted-as-an-ordinary-entry', file, property: 'ReplayBatch',
    find: 'Mark("validation", "render"', replace: 'Mark("body", "render"' },
  { name: 'batch-admits-actions-in-the-wrong-order', file, config: alternate, property: 'ReplayBatch',
    find: 'THEN s.receipt.actions ELSE <<>>',
    replace: 'THEN <<s.receipt.actions[2], s.receipt.actions[1]>> ELSE <<>>' },
  { name: 'seen-write-publishes-stale-value', file, config: alternate, property: 'ReplayBatch',
    find: 'THEN s.sampled ELSE stored', replace: 'THEN 0 ELSE stored' },
  { name: 'replay-cleanup-publishes-twice', file, config: alternate, property: 'RenderCommitBoundary',
    find: '!.rawRef = "clear"], "replay-passive-clean", ReplayLog("layout", "cleanup"))',
    replace: '!.rawRef = "clear", !.publications = Append(@, <<screen.id, s.val>>)], "replay-passive-clean", ' +
      'ReplayLog("layout", "cleanup") \\o <<Mark("host", "publish", "none", 0, s.val)>>)' },
  { name: 'batch-admission-blocked', file, property: 'EnabledTurn',
    find: 's.pc = "admit"\n  /\\ LET work', replace: 'FALSE\n  /\\ LET work' },
  { name: 'interfering-turn-can-starve-admission', file, property: 'Serviced',
    find: ' \\/ Complete \\/ Admit\nSpec',
    replace: ' \\/ Complete \\/ Admit\n' +
      '        \\/ (s.pc = "admit" /\\ s\' = [s EXCEPT !.rawRef = IF @ = "clear" THEN "root" ELSE "clear"]\n' +
      '            /\\ UNCHANGED <<ev, fv, iv, wv>>)\nSpec' },
];
