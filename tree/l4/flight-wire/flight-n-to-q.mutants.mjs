const completion = 'FlightOrderedCompletion.tla';
const terminal = 'FlightOrderedTerminal.tla';
const identity = 'FlightOrdinaryIdentity.tla';
const quiescent = 'FlightQuiescentRender.tla';

export default [
  { name: 'ordered-completion-premature-frame', file: completion,
    find: 'Offset(i) +\n  (IF Frames[i] = "following" /\\ Width = 0 /\\ Fault # "empty" THEN 1 ELSE 0)',
    replace: 'Offset(i) - (IF Frames[i] = "following" THEN 1 ELSE 0)', property: 'Framed' },
  { name: 'ordered-completion-reorders-inline', file: completion,
    find: 'IF Fault = "placement" THEN', replace: 'IF TRUE THEN', property: 'ProducerOrder' },
  { name: 'ordered-completion-ignores-writer-debt', file: completion,
    find: 'IF Fault = "debt" THEN', replace: 'IF TRUE THEN', property: 'Writers' },
  { name: 'ordered-completion-bypasses-predecessor', file: completion,
    find: 'IF Fault = "bypass" THEN', replace: 'IF TRUE THEN', property: 'StreamPrefix' },
  { name: 'ordered-completion-reuses-first-slot', file: completion,
    find: 'Fault = "slot" /\\ Iterator /\\ i = 2', replace: 'Iterator /\\ i = 2', property: 'Slots' },
  { name: 'ordered-terminal-skips-predecessor', file: terminal,
    find: 'Fault = "skip predecessor" \\/ (1..(i - 1)) \\subseteq published', replace: 'TRUE',
    property: 'StreamPrefix' },
  { name: 'ordered-terminal-settles-unready-result', file: terminal, config: 'FlightOrderedTerminal.alt.cfg',
    find: 'i = Terminal /\\ Fault = "early result"', replace: 'i = Terminal', property: 'IteratorSlots' },
  { name: 'ordinary-identity-drops-result-content', file: identity,
    find: 'content\' = [content EXCEPT ![p] = "equal contents"]',
    replace: 'UNCHANGED content', property: 'ContentOracle' },
  { name: 'ordinary-identity-rebinds-roles', file: identity,
    find: 'LET p == IF Fault = "rebind" THEN "q" ELSE "p"\n         q == IF Fault = "rebind" THEN "p" ELSE "q"',
    replace: 'LET p == "q"\n         q == "p"', property: 'RoleBinding' },
  { name: 'ordinary-identity-blocks-root-after-reservation', file: identity,
    find: '/\\ \\A p \\in Tasks : task[p] # 0',
    replace: '/\\ ~Timing /\\ \\A p \\in Tasks : task[p] # 0', property: 'OrdinaryEnabled' },
  { name: 'quiescent-render-fixes-arity', file: quiescent, config: 'FlightQuiescentRender.alt.cfg',
    find: 'IF Fault = "fixed arity" THEN', replace: 'IF TRUE THEN', property: 'FinalTree' },
  { name: 'quiescent-render-retains-reveal-order', file: quiescent,
    find: 'CASE Fault = "history" ->', replace: 'CASE TRUE ->', property: 'SameTree' },
];
