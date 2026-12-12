const file = 'FlightReservationService.tla';
const config = 'FlightReservationService.cfg';
const publication = { file, config, property: 'PublicationAndReceipt' };
const readiness = { file, config, property: 'Readiness' };
const identity = { file, config, property: 'Identity' };
const service = { file, config, property: 'Service' };

export default [
  { ...publication, name: 'reservation-service-parent-retargeted',
    find: '!.published = Append(@, row)]',
    replace: '!.published = Append(@, row), !.parentRef = IF row = Reserved THEN Definition ELSE @]' },
  { ...publication, name: 'reservation-service-receipt-skips-head',
    find: 's.published[Len(@) + 1]', replace: 's.published[Len(s.published)]' },
  { ...readiness, name: 'reservation-service-forward-before-initialization',
    find: 's.inner \\in s.initialized /\\ s.forwarded = Absent',
    replace: 's.inner # Absent /\\ s.forwarded = Absent' },
  { ...identity, name: 'reservation-service-forward-allocates-copy',
    find: '!.forwarded = s.inner', replace: '!.forwarded = Copy' },
  { ...identity, name: 'reservation-service-later-allocates-copy',
    find: '!.later = s.target', replace: '!.later = Copy' },
  { ...identity, name: 'reservation-service-copy-reuses-definition',
    find: '!.copy = Copy', replace: '!.copy = Definition' },
  { ...service, name: 'reservation-service-drops-early-lookup',
    find: 's.demanded /\\ Original \\in Received /\\ s.outer = Absent',
    replace: 's.demandAt = 2 /\\ s.demanded /\\ Original \\in Received /\\ s.outer = Absent' },
  { ...service, name: 'reservation-service-omits-initialization-fairness',
    find: '  /\\ \\A row \\in {Definition, Copy} : WF_s(Initialize(row))\n', replace: '' },
  { file, config, property: 'StableObservations', name: 'reservation-service-copy-forgets-original',
    find: '!.copy = Copy]', replace: '!.copy = Copy, !.original = Absent]' },
  ...['outer-waits', 'inner-waits-receipt', 'inner-waits-init', 'copy-after-original'].map(witness => ({
    file, config, property: 'ExcludeWitness', name: 'reservation-service-reach-' + witness,
    find: 'Witness == "off"', replace: `Witness == "${witness}"`,
  })),
];
