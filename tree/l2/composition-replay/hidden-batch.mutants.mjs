const file = 'HiddenBatchComposition.tla';
const alternate = 'HiddenBatchComposition.alt.cfg';

export default [
  { name: 'hide-resets-cell', file, config: alternate, property: 'RetainedBatch',
    find: '!.shown = FALSE]', replace: '!.shown = FALSE, !.value = 0]' },
  { name: 'cleanup-receipt-addresses-another-owner', file, property: 'RetainedBatch',
    find: 'owner |-> state.owner', replace: 'owner |-> state.owner + 1' },
  { name: 'reveal-turn-blocked', file, property: 'EnabledTurn',
    find: 'h.pc = "reveal"\n  /\\ h\' =', replace: 'FALSE\n  /\\ h\' =' },
  { name: 'unrelated-work-can-starve-reveal', file, property: 'Serviced',
    find: 'Next == Hide \\/ Disconnect \\/ Body \\/ Reveal',
    replace: 'Next == Hide \\/ Disconnect \\/ Body \\/ Reveal\n' +
      '        \\/ (h.pc = "reveal" /\\ h\' = [h EXCEPT !.shown = ~@])' },
];
