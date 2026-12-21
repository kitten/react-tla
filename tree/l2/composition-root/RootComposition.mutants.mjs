const abortWrites = String.raw`  /\ rejected' = rejected \cup {attempt}
  /\ UNCHANGED <<Commit, Root, Effects, proposal, owners, layoutOwner, paintOwner>>`;
const abortWith = (changes, unchanged) => String.raw`  /\ rejected' = rejected \cup {attempt}
  /\ ${changes}
  /\ UNCHANGED <<Commit, Effects, proposal, owners, layoutOwner, ${unchanged}>>`;

const omit = (name, find, replace) => ({
  name: 'omit ' + name + ' from root Next', find, replace, property: 'ServiceEnabled',
});

const controls = [
  {
    name: 'replace the rejection ledger on a later discard',
    property: 'DiscardIsPrivate',
    find: String.raw`rejected' = rejected \cup {attempt}`,
    replace: "rejected' = {attempt}",
  },
  {
    name: 'replace both configured store samples at capture',
    property: 'FrozenProposal',
    find: 'Env!FrameFor(1..cut, StoreValue)',
    replace: 'Env!FrameFor(1..cut, 1 - StoreValue)',
  },
  {
    name: 'use a fresh name outside the attachment observer domain',
    property: 'FrozenProposal',
    find: "proposal' = candidate",
    replace: String.raw`proposal' = IF Len(candidate.children) = 0 THEN candidate
            ELSE IF candidate.children[1][2] = <<candidate.id, 1>>
            THEN [candidate EXCEPT !.children[1][2] = <<candidate.id + Len(Word), 1>>] ELSE candidate`,
  },
  {
    name: 'start another attempt beyond the caller budget',
    property: 'FrozenProposal',
    find: '/\\ attempt < MaxAttempts\n  /\\ \\E cut',
    replace: '/\\ attempt <= MaxAttempts\n  /\\ \\E cut',
  },
  {
    name: "root skips every submission after the first",
    property: "ServiceEnabled",
    find: "Env!Submit(Word[Len(requests) + 1])",
    replace: "IF requests = <<>> THEN Env!Submit(Word[Len(requests) + 1]) ELSE UNCHANGED Root",
  },
  {
    name: "root accepts placement without installing effects",
    property: "ServiceEnabled",
    find: "E!Place(<<\"layout\", \"passive\">>)",
    replace: "IF requests = <<>> THEN E!Place(<<\"layout\", \"passive\">>) ELSE UNCHANGED Effects",
  },
  {
    name: "root FinishStep leaves the ticket unchanged",
    property: "ServiceEnabled",
    find: "FinishStep ==\n",
    replace: "FinishStep == UNCHANGED vars\nOmittedFinishStep ==\n",
  },
  {
    name: "root AbortStep leaves the ticket unchanged",
    property: "ServiceEnabled",
    find: "AbortStep ==\n",
    replace: "AbortStep == UNCHANGED vars\nOmittedAbortStep ==\n",
  },
  {
    name: "root ClaimStep leaves the ticket unchanged",
    property: "ServiceEnabled",
    find: "ClaimStep ==\n",
    replace: "ClaimStep == UNCHANGED vars\nOmittedClaimStep ==\n",
  },
  omit('commit service', 'ClaimStep \\/ CommitService \\/ PaintStep', 'ClaimStep \\/ PaintStep'),
  omit('claim', 'ClaimStep \\/ CommitService \\/ PaintStep', 'CommitService \\/ PaintStep'),
  omit('paint', 'ClaimStep \\/ CommitService \\/ PaintStep', 'ClaimStep \\/ CommitService'),
  omit('completion', 'WalkStep \\/ FinishStep \\/ AbortStep', 'WalkStep \\/ AbortStep'),
  omit('yield', 'P!Yield \\/ P!Resume', 'P!Resume'),
  omit('shorter cuts', 'IN /\\ P!Start("deferred", Cardinality(Positions(candidate)))',
    'IN /\\ cut = Len(requests) /\\ P!Start("deferred", Cardinality(Positions(candidate)))'),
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
    name: 'recapture a later cut at finish under the same IDs',
    find: String.raw`  /\ P!Complete
  /\ B!Offer(recorded', <<proposal>>)
  /\ UNCHANGED <<Commit, Root, Effects, proposal, Origins>>`,
    replace: String.raw`  /\ P!Complete
  /\ LET later == Env!FrameFor(DOMAIN requests, StoreValue)
         frame == IF proposal.applied # DOMAIN requests /\ Cardinality(Positions(later)) = span
                  THEN later ELSE proposal
     IN /\ proposal' = frame
        /\ B!Offer(recorded', <<frame>>)
  /\ UNCHANGED <<Commit, Root, Effects, Origins>>`,
    property: 'FrozenProposal',
    alsoSatisfies: ['CompletedTicket', 'SharedCycle'],
  },
  {
    name: 'attach a valid incoming name at publication',
    file: '../../../public/contracts/ReconcilerContract.tla',
    find: String.raw`  /\ attached' = attached \cap Names(frame.children)`,
    replace: String.raw`  /\ attached' = Names(frame.children)`,
    property: 'AttachmentTiming',
    alsoSatisfies: ['PublicationOwners', 'SharedCycle'],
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
    name: 'omit required layout cleanup on publication',
    find: 'R!Publication(ClaimedFrame, MutationLog)',
    replace: 'R!Publication(ClaimedFrame, <<>>)',
    property: 'EffectLog',
    alsoSatisfies: ['SharedCycle'],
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
  { file: 'RootComposition.tla', ...control, config: 'RootComposition.cfg' },
  {
    file: 'RootComposition.tla',
    ...control,
    name: control.name + ' (alternate)',
    config: 'RootComposition.alt.cfg',
  },
]);
