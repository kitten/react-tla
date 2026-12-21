const file = 'CompilerCache.tla';
const caller = 'CompilerCacheCaller.tla';
export default [
  {name: 'compilerCache-caller-substitutes-input', file: 'CompilerCacheCaller.tla', property: 'CallerCache',
    find: "InitWith(FALSE, 2)", replace: "InitWith(TRUE, 2)"},
  {name: 'compilerCache-caller-can-skip-a-turn', file: 'CompilerCacheCaller.tla', property: 'CallerProgress',
    find: "pos' = pos + 1", replace: "pos' \\in {pos+1, pos+2}"},
  {name: 'compiler-cache-reads-first-row-every-time', file, property: 'RowsByCallPosition',
    find: "reported' = draft[which]", replace: "reported' = draft[1]"},
  {name: 'compiler-cache-leaks-discarded-write', file, property: 'CachePolicy',
    find: "current' = IF sharing /\\ mounted THEN draft' ELSE current", replace: "current' = draft'"},
  {name: 'compiler-cache-alt-shares-unmounted-write', file, config: 'CompilerCache.alt.cfg', property: 'CachePolicy',
    find: "IF sharing /\\ mounted THEN draft' ELSE current", replace: "IF sharing THEN draft' ELSE current"},
  {name: 'compiler-cache-alt-drops-shared-write', file, config: 'CompilerCache.alt.cfg', property: 'CachePolicy',
    find: "current' = IF sharing /\\ mounted THEN draft' ELSE current", replace: "current' = current"},
  {name: 'compiler-cache-loses-paired-result', file, property: 'PairedWrites',
    find: '<<input, input * 10>>', replace: '<<input, 0>>'},
  {name: 'compiler-cache-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 7', replace: '/\\ pos < 7 /\\ left > 0'},
  {name: 'compiler-cache-caller-keeps-discarded-attempt', file: caller, property: 'CallerCache',
    find: 'pos = 2 -> Discard', replace: 'pos = 2 -> Commit'},
];
