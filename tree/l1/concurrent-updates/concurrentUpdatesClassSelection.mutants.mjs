export default [
  {
    name: 'omit Abort from class-selection refinement step',
    file: 'ConcurrentUpdatesClassSelectionRefinement.tla',
    find: '  \\/ ClassSel!Abort\n',
    replace: '',
    property: 'RefinesClassSelection',
  },
  {
    name: 'require Sync preemption at Publish time (disproved on ConcurrentUpdates)',
    file: 'ConcurrentUpdatesClassSelectionRefinement.tla',
    config: 'ConcurrentUpdatesClassSelectionRefinement.alt.cfg',
    find: '  \\/ ClassSel!PublishReserved(cut, <<>>)',
    replace: '  \\/ ((ClassSel!Sync \\in ClassSel!OutstandingClasses => ClassSel!Sync \\in Reserved) /\\ ClassSel!PublishReserved(cut, <<>>))',
    property: 'RefinesClassSelection',
  },
];
