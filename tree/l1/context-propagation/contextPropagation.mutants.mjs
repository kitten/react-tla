const file = 'ContextPropagation.tla';
export default [
  ...['Abort', 'Arrange(topology)', 'Capture(lanes)', 'Offer(provider, version, lane)'].map(action => ({
    name: `ContextPropagation stalls ${action}`,
    file: 'ContextPropagation.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  { file, name: 'dispatch a lane without journaling its provider value', property: 'CapturedPrefix',
    find: 'B!Offer(provider, version)', replace: 'UNCHANGED bv' },
  { file: 'ContextPropagationBoundary.tla', module: file,
    name: 'expand the active render cut on a late dispatch', property: 'FrozenPrefix',
    find: '/\\ UNCHANGED work',
    replace: '/\\ work\' = IF work = NoWork THEN work ELSE [work EXCEPT !.cut = @ + 1]' },
  { file, name: 'admit the previously committed provider versions', property: 'ContextHandoff',
    find: '/\\ Arm(Admitted(Selection))', replace: '/\\ Arm(Admitted(receipts))' },
  { file, name: 'publish context state from the old receipts', property: 'ChildAgreement',
    find: '/\\ C!Publish(Admitted(IF work = B!NoWork THEN {} ELSE Selection))\n\nLayout',
    replace: '/\\ C!Publish(Admitted(receipts))\n\nLayout' },
  { file, name: 'show unfinished context at admission', property: 'Atomic',
    find: 'Arm(values) == R!Begin([id |-> screen.id + 1, values |-> <<Frame(values)>>])',
    replace: `Arm(values) ==
  /\\ window = "idle" /\\ window' = "mutation"
  /\\ ticket' = [id |-> screen.id + 1, values |-> <<Frame(values)>>]
  /\\ screen' = ticket' /\\ UNCHANGED <<events, painted>>` },
  { file, name: 'skip one memoized consumer during propagation', property: 'OneProviderOneVersion',
    config: 'ContextPropagation.alt.cfg',
    find: 'C!Chosen(5, values), C!Chosen(6, values)',
    replace: 'C!Chosen(5, values), reading[6]' },
  { file, name: 'skip the next public commit sequence number', property: 'RefinesPublic',
    find: '[id |-> screen.id + 1, providers',
    replace: '[id |-> screen.id + 2, providers' },
];
