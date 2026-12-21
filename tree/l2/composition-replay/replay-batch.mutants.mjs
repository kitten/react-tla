const file = 'ReplayBatchComposition.tla';
const alternate = 'ReplayBatchComposition.alt.cfg';

const rewriteReceipt = (name, path, property) => ({
  name, file, config: alternate, property,
  find: '!.admitted = work, !.cell = stored,',
  replace: `!.admitted = IF s.path = "${path}" THEN <<work[2], work[1]>> ELSE work,
                       !.receipt.actions = IF s.path = "${path}" THEN <<work[2], work[1]>> ELSE @,
                       !.cell = stored,`,
});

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
  rewriteReceipt('ordinary-admission-rewrites-receipt', 'ordinary', 'OrdinaryBatch'),
  rewriteReceipt('replay-admission-rewrites-receipt', 'dispatch', 'ReplayBatch'),
  { name: 'replay-delays-cleanup-write', file, property: 'ReplayBatch',
    find: '!.store = IF write THEN Head(s.input) ELSE @',
    replace: '!.store = IF s.writer # <<>> THEN Head(s.input) ELSE @' },
  { name: 'replay-starts-with-future-sample', file, property: 'ReplayBatch',
    find: 'sampled |-> 0',
    replace: 'sampled |-> IF dev /\\ strict /\\ path = "write" THEN Head(input) ELSE 0' },
  { name: 'replay-samples-before-passive-setup', file, property: 'ReplayBatch',
    find: '!.rawRef = "root"], "replay-passive-setup"',
    replace: '!.rawRef = "root", !.sampled = s.store], "replay-passive-setup"' },
  { name: 'seen-write-publishes-stale-value', file, config: alternate, property: 'ReplayBatch',
    find: 'THEN s.sampled ELSE stored', replace: 'THEN 0 ELSE stored' },
  { name: 'replay-cleanup-publishes-twice', file, config: alternate, property: 'RenderCommitBoundary',
    find: '!.rawRef = "clear"], "replay-passive-clean", ReplayLog("layout", "cleanup"))',
    replace: '!.rawRef = "clear", !.publications = Append(@, <<screen.id, s.val>>)], "replay-passive-clean", ' +
      'ReplayLog("layout", "cleanup") \\o <<Mark("host", "publish", "none", 0, s.val)>>)' },
  { name: 'batch-admission-blocked', file, property: 'EnabledTurn',
    find: 's.pc = "admit"\n  /\\ LET work', replace: 'FALSE\n  /\\ LET work' },
  { name: 'unfair-admission-stutters', file, property: 'Serviced', waitAt: 'admit',
    find: 'WF_vars(Next)', replace: 'WF_vars(Next /\\ s.pc # "admit")' },
];
