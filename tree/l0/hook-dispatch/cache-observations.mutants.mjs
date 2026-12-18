const fault = (name, property, find, replace) =>
  ({name, file: 'CacheObservations.tla', property, find, replace});
export default [
  fault('cache-collapse-signed-zero', 'DependencyReuse', 'old[i] = new[i]',
    '(old[i] = new[i] \\/ {old[i],new[i]} = {"neg0","pos0"})'),
  fault('cache-recompute-on-nan', 'DependencyReuse', 'old[i] = new[i]',
    '(old[i] = new[i] /\\ old[i] # "NaN")'),
  fault('cache-replace-retained-callback', 'DependencyReuse', 'IF hit THEN 2 ELSE 5', '5'),
  {...fault('cache-retain-remounted-memo', 'DependencyReuse', 'IF hit THEN 1 ELSE 4', 'IF same THEN 1 ELSE 4'),
    config: 'CacheObservations.alt.cfg'},
  fault('cache-retain-remounted-cell', 'CommittedCell', 'IF retained THEN 3 ELSE 6', '3'),
  fault('cache-lose-user-write', 'CommittedCell', 'IF retained THEN "written" ELSE "empty"', '"empty"'),
  fault('cache-reuse-suspended-mount', 'DiscardedMount', 'retry == Snapshot(deps,4,5,6,"empty")', 'retry == first'),
  fault('cache-publish-suspended-mount', 'DiscardedMount', 'publications |-> <<retry>>', 'publications |-> <<first,retry>>'),
  fault('cache-keep-attempt', 'RestoredCommit', 'restored |-> original', 'restored |-> attempt'),
  fault('cache-publish-attempt', 'RestoredCommit', 'publications |-> <<original>>', 'publications |-> <<attempt,original>>'),
  fault('cache-reverse-comparator', 'ComparatorResult', '~table[<<a,b>>]', '~table[<<b,a>>]'),
  fault('cache-ignore-ref', 'ComparatorResult', 'refChanged \\/ ~table', '~table'),
  fault('cache-ignore-local-work', 'ComparatorResult', 'rendered |-> replace \\/ work', 'rendered |-> replace'),
  fault('cache-render-incoming-after-skip', 'ComparatorResult', 'IF replace THEN b ELSE a', 'IF replace \\/ work THEN b ELSE a'),
  fault('cache-swallow-comparator-fault', 'ComparatorError', 'caught |-> TRUE', 'caught |-> FALSE'),
  fault('cache-enter-faulty-child', 'ComparatorError', 'rendered |-> FALSE', 'rendered |-> TRUE'),
];
