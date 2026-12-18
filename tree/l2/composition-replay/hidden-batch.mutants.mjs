const file = 'HiddenBatchComposition.tla';
const alternate = 'HiddenBatchComposition.alt.cfg';

export default [
  { name: 'cleanup-leaves-owner-visible', file, config: alternate, property: 'RetainedBatch',
    find: ', !.modes[h.boundary] = "hidden", !.shown = FALSE', replace: '' },
  { name: 'hide-resets-cell', file, config: alternate, property: 'RetainedBatch',
    find: '!.shown = FALSE]', replace: '!.shown = FALSE, !.value = 0]' },
  { name: 'cleanup-receipt-addresses-another-owner', file, property: 'RetainedBatch',
    find: 'owner |-> state.owner', replace: 'owner |-> state.owner + 1' },
  { name: 'reveal-turn-blocked', file, property: 'EnabledTurn',
    find: 'h.pc = "reveal"\n  /\\ h\' =', replace: 'FALSE\n  /\\ h\' =' },
  { name: 'unfair-reveal-stutters', file, property: 'Serviced', waitAt: 'reveal',
    find: 'WF_h(Next)', replace: 'WF_h(Next /\\ h.pc # "reveal")' },
];
