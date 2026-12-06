const file = 'OrderedSequence.tla';
const adapter = 'OrderedSequenceAdapter.tla';
export default [
  { name: 'ordered-sequence-swap', file, config: 'OrderedSequence.alt.cfg',
    find: 'IF Fault = "swap"', replace: 'IF TRUE', property: 'OrdinalPrefix' },
  { name: 'ordered-sequence-unready', file,
    find: '(Fault = "unready" /\\', replace: '(TRUE /\\', property: 'ItemReadiness' },
  { name: 'ordered-sequence-early', file,
    find: '/\\ Fault = "early"', replace: '/\\ TRUE', property: 'TerminalAfterItems' },
  { name: 'ordered-sequence-unstable', file,
    find: '(Fault = "unstable" /\\', replace: '(TRUE /\\', property: 'CompletedAgreement' },
  { name: 'ordered-sequence-wrong', file,
    find: '(Fault = "wrong" /\\', replace: '(TRUE /\\', property: 'CertifiedPrefix' },
  { name: 'ordered-sequence-stall', file,
    find: '~(Fault = "stall" /\\', replace: '~(TRUE /\\', property: 'FixtureDrains' },
  { name: 'ordered-sequence-adapter-copy', file: adapter, config: 'OrderedSequenceAdapter.alt.cfg',
    find: 'IF Fault = "copy"', replace: 'IF TRUE', property: 'AdapterGrants' },
  { name: 'ordered-sequence-adapter-stall', file: adapter,
    find: '/\\ CanPublish(s.seq, n)', replace: '/\\ CanPublish(s.seq, n) /\\ Owner(s.seq) <= n',
    property: 'AdapterDrains' },
];
