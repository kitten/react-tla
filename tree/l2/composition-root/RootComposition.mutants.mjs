const abortWrites = String.raw`  /\ rejected' = rejected \cup {attempt}
  /\ UNCHANGED <<Commit, Root, Effects, proposal, owners, layoutOwner, paintOwner>>`;
const abortWith = (changes, unchanged) => String.raw`  /\ rejected' = rejected \cup {attempt}
  /\ ${changes}
  /\ UNCHANGED <<Commit, Effects, proposal, owners, layoutOwner, ${unchanged}>>`;

const controls = [
  {
    name: 'offer a ticket before completion',
    find: String.raw`  /\ P!Complete
  /\ B!Offer(recorded', <<proposal>>)`,
    replace: String.raw`  /\ P!Begin
  /\ B!Offer(attempt, <<proposal>>)`,
    property: 'CompletedTicket',
  },
  {
    name: 'leave a completed offer available after discard',
    find: String.raw`  /\ B!Invalidate`,
    replace: String.raw`  /\ UNCHANGED Boundary`,
    property: 'CompletedTicket',
  },
  {
    name: 'attach the discarded proposal',
    find: abortWrites,
    replace: abortWith(
      String.raw`attached' = attached \cup R!Names(proposal.children)`,
      'paintOwner, requests, visible, phase, callbacks, painted, retired',
    ),
    property: 'PublicationOwners',
  },
  {
    name: 'paint the discarded proposal',
    find: abortWrites,
    replace: abortWith(
      String.raw`painted' = proposal.id /\ paintOwner' = attempt`,
      'requests, visible, attached, phase, callbacks, retired',
    ),
    property: 'PublicationOwners',
  },
  {
    name: 'emit a layout callback on discard',
    find: abortWrites,
    replace: abortWith(
      String.raw`callbacks' = Append(callbacks, [node |-> 1, slot |-> 1, kind |-> "layout-setup"])`,
      'paintOwner, requests, visible, attached, phase, painted, retired',
    ),
    property: 'EffectLog',
  },
  {
    name: 'lose the passive debt when claiming',
    find: 'I!Begin(NodeList(ready.values[1]), Debt(ready.values[1]))',
    replace: 'I!Begin(NodeList(ready.values[1]), FALSE)',
    property: 'SharedWindow',
  },
  {
    name: 'project the previous screen as the next RenderCommit ticket',
    find: 'Ticket == IF active = B!Empty THEN Screen ELSE Batch(ClaimedFrame)',
    replace: 'Ticket == Screen',
    property: 'SharedCycle',
  },
  {
    name: 'disable layout even under weakly fair commit service',
    find: String.raw`LayoutStep ==
  /\ I!Layout`,
    replace: String.raw`LayoutStep ==
  /\ FALSE
  /\ I!Layout`,
    property: 'ClaimedDrains',
  },
  {
    name: 'retire an unpublished name on discard',
    find: abortWrites,
    replace: abortWith(
      String.raw`retired' = retired \cup R!Names(proposal.children)`,
      'paintOwner, requests, visible, attached, phase, callbacks, painted',
    ),
    property: 'DiscardIsPrivate',
  },
  {
    name: 'block a due passive flush',
    find: 'PassiveStep ==\n',
    replace: 'PassiveStep ==\n  /\\ FALSE\n',
    property: 'ServiceEnabled',
  },
  {
    name: 'omit paint service fairness',
    find: String.raw` /\ WF_vars(PaintStep)`,
    replace: '',
    property: 'PaintCatchesUp',
  },
];

export default controls.flatMap(control => [
  { ...control, file: 'RootComposition.tla', config: 'RootComposition.cfg' },
  {
    ...control,
    name: control.name + ' (alternate)',
    file: 'RootComposition.tla',
    config: 'RootComposition.alt.cfg',
  },
]);
