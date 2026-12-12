const file = 'FabricSurface.tla';

export default [
  { name: 'fabric-duplicate-child', file, property: 'DraftWellFormed',
    find: '/\\ Snapshot(children)', replace: '/\\ TRUE' },
  { name: 'fabric-partial-publication', file, property: 'WholePublication',
    find: 'Replace(revisions, draft.children, revisions\')',
    replace: 'Replace(revisions, <<>>, revisions\')' },
  { name: 'fabric-stale-offer', file, property: 'OfferedRevision',
    find: "pending' = Newest(pulled, pending, revision)", replace: "pending' = revision" },
  { name: 'fabric-mount-newest-before-older', file, property: 'OrderedMount',
    find: "/\\ mounted' = Head(queue)\n  /\\ queue' = Tail(queue)",
    replace: "/\\ mounted' = queue[Len(queue)]\n  /\\ queue' = SubSeq(queue, 1, Len(queue) - 1)" },
  { name: 'fabric-retain-old-host', file, property: 'MountedSnapshot',
    find: "host' = revisions[mounted']", replace: "host' = host" },
  { name: 'fabric-alternate-accepts-stale', file, config: 'FabricSurface.alt.cfg',
    property: 'OfferedRevision',
    find: "pending' = Newest(pulled, pending, revision)", replace: "pending' = revision" },
  { name: 'fabric-caller-requires-explorer-budget', file: 'FabricSurfaceCaller.tla',
    property: 'CallerIndependent', find: '-> PrepareChildren(<<"caller">>)', replace: '-> Prepare' },
  { name: 'fabric-caller-retains-old-host', file, config: 'FabricSurfaceCaller.cfg', property: 'CallerSnapshot',
    find: "host' = revisions[mounted']", replace: "host' = host" },
];
