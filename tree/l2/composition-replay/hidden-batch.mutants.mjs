const file = 'HiddenBatchComposition.tla';
const alternate = 'HiddenBatchComposition.alt.cfg';

export default [
  { name: 'admit-cleanup-before-disconnect', file, property: 'RetainedBatch',
    find: '!.shown = FALSE]', replace: '!.shown = FALSE, !.admitted = h.input]' },
  { name: 'layout-cleanup-arrives-at-passive-disconnect', file, property: 'RetainedBatch',
    find: `h' = Record([h EXCEPT !.pc = "disconnect", !.modes[h.boundary] = "hidden", !.shown = FALSE],
                 "layout")

Disconnect ==
  /\\ h.pc = "disconnect"
  /\\ LET post == Record(h, "passive")`,
    replace: `h' = [h EXCEPT !.pc = "disconnect", !.modes[h.boundary] = "hidden", !.shown = FALSE]

Disconnect ==
  /\\ h.pc = "disconnect"
  /\\ LET post == Record(Record(h, "layout"), "passive")` },
  { name: 'record-hidden-entry-only-on-reveal', file, property: 'RetainedBatch',
    find: `!.entries = Append(@, [owner |-> h.owner, value |-> result])]

Reveal ==
  /\\ h.pc = "reveal"
  /\\ h' = [h EXCEPT !.pc = "done",`,
    replace: `!.entries = <<>>]

Reveal ==
  /\\ h.pc = "reveal"
  /\\ h' = [h EXCEPT !.pc = "done", !.entries = <<[owner |-> h.owner, value |-> h.value]>>,` },
  { name: 'rewrite-owner-history-at-reveal', file, property: 'RetainedBatch',
    find: '!.publications = Append(@, [owner |-> h.owner, value |-> h.value])',
    replace: `!.owner = 2, !.receipt.callback.owner = 2, !.entries[1].owner = 2,
                     !.publications = <<[owner |-> 2, value |-> Argument], [owner |-> 2, value |-> h.value]>>` },
  { name: 'rewrite-passive-word-at-hide', file, config: alternate, property: 'CleanupOrder',
    find: '!.shown = FALSE]',
    replace: '!.shown = FALSE, !.input = IF h.site = "passive" THEN <<h.input[2], h.input[1]>> ELSE h.input]' },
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
