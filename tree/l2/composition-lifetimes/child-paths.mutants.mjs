const module = 'CompositionChildPaths.tla';

const fault = (name, property, find, replace, options = {}) =>
  ({name, module, file: module, property, find, replace, ...options});

export default [
  fault('composition-path-collapse-explicit-empty', 'PathNormalization',
    'IF key.present THEN Encode(key.value) ELSE ""',
    'IF key.present /\\ key.value # "" THEN Encode(key.value) ELSE ""',
    {file: 'CompositionPathAdapter.tla'}),
  fault('composition-path-admit-duplicates', 'PathNormalization',
    "accepted' = C!SiblingList(ds)", "accepted' = TRUE"),
  fault('composition-path-truncate-nesting', 'PathNormalization',
    '<<Path(entries[i].path), entries[i].value>>',
    '<<IF Len(entries[i].path) > 2 THEN Path(SubSeq(entries[i].path, 1, 2)) ELSE Path(entries[i].path), entries[i].value>>',
    {file: 'CompositionPathAdapter.tla', config: 'CompositionChildPaths.alt.cfg'}),
  fault('composition-path-reuse-a-retired-state', 'ChildNotice',
    'B!Install(visible.children, ds, nextFresh)',
    'B!Install(visible.children, ds, IF offered = "tags" /\\ step = 4 THEN 1 ELSE nextFresh)'),
  fault('composition-path-reorder-forgets-prior-list', 'ChildNoticeEdge',
    'B!Notice(visible.children, ds, next)',
    'B!Notice(IF offered = "reorder" THEN <<>> ELSE visible.children, ds, next)'),
  fault('composition-path-activity-compares-local-tag', 'ActivityPath',
    'ActivityKey(row) == row[1][1]', 'ActivityKey(row) == <<Index0>>'),
  fault('composition-path-drops-hide', 'ActivityPath',
    'IF Words[scenario][request.context] = "hidden" THEN <<"hidden">> ELSE <<"visible">>',
    '<<"visible">>'),
  fault('composition-path-root-publishes-stale-receipt', 'RootUsesRequest',
    'applied |-> visible.applied \\cup {receipt}', 'applied |-> visible.applied'),
  fault('composition-path-root-replays-visible-receipt-instead-of-hide', 'RootUsesRequest',
    'LET receipt == Len(requests)',
    'LET receipt == IF offered = "hidden" THEN Len(requests) - 1 ELSE Len(requests)'),
];
