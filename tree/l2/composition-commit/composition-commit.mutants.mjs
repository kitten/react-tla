const withoutParentCleanup = 'Callbacks(<<>>,\n                         IF Prior(2) \\/ Present(2) THEN cLayout\' ELSE <<>>,';
const originalCleanups = 'Callbacks(IF Prior(1) \\/ Present(1) THEN pLayout\' ELSE <<>>,\n                         IF Prior(2) \\/ Present(2) THEN cLayout\' ELSE <<>>,';

const file = 'CompositionCommit.tla';
const primary = 'CompositionCommit.cfg';
const alternate = 'CompositionCommit.alt.cfg';

const mutations = [
  ['offer a ticket after the final budgeted commit', 'ServiceEnabled',
    '/\\ commits < MaxCommits\n  /\\ \\E values', '/\\ commits <= MaxCommits\n  /\\ \\E values', alternate],
  ['lose two-owner offers from the driver domain', 'ServiceEnabled',
    'Values == UNION {[1..n -> 0..MaxDep] : n \\in 0..2}', 'Values == UNION {[1..n -> 0..MaxDep] : n \\in 0..1}'],
  ['overwrite both dependency slots on a final child mount', 'EffectDebt',
    'C!Mount(Deps(2))', 'C!Mount(IF commits = MaxCommits THEN <<0, 0>> ELSE Deps(2))'],
  ['forget earlier retired targets on replacement', 'RefProjection',
    String.raw`retired' = retired \cup {live}`, "retired' = {live}", alternate],
  ['retire a still unused host on replacement', 'RefProjection',
    String.raw`retired' = retired \cup {live}`, String.raw`retired' = Hosts \ {B!Target(tree)}`, alternate],
  ['erase the requested mode on a retained host', 'RefBinding',
    'B!Request(ready.kind)', 'B!Request(IF ready.target = live THEN "none" ELSE ready.kind)'],
  ["accept a completed offer without recording it", "ServiceEnabled", "ready' = [id |-> commits + 1, values |-> values, target |-> target, kind |-> kind]", "UNCHANGED ready"],
  ["acknowledge a claim without consuming its offer", "ServiceEnabled", "Begin ==\n", "Begin == UNCHANGED vars\nDisabledBegin ==\n"],
  ['omit fair service from Next', 'ServiceEnabled',
    'Next == Place \\/ OfferAny \\/ Service', 'Next == Place \\/ OfferAny'],
  ['omit all completed offers from Next', 'ServiceEnabled',
    'Next == Place \\/ OfferAny \\/ Service', 'Next == Place \\/ Service'],
  ['omit only callback ref offers', 'ServiceEnabled',
    '       Offer(values, target, kind)\nService ==', '       kind # "callback" /\\ Offer(values, target, kind)\nService =='],
  ['disable the deletion choice while updates remain possible', 'ServiceEnabled',
    'Len(values) = 0 => Len(screen.values) > 0', 'Len(values) > 0'],
  ['EF skips the effect window on same-target retention', 'EffectAttachment',
    'IF Present(1) THEN IF Prior(1) THEN P!Update(Deps(1)) ELSE P!Mount(Deps(1))',
    'IF Present(1) THEN IF Prior(1) THEN\n    IF Target(prior) = Target(ticket) THEN UNCHANGED pVars ELSE P!Update(Deps(1))\n  ELSE P!Mount(Deps(1))'],
  ['EI forgets passive debt at deletion Begin', 'EffectDebt',
    'I!Begin(Nodes(ready), ready.values # screen.values)',
    'I!Begin(Nodes(ready), ready.values # screen.values /\\ Len(ready.values) > 0)'],
  ['EL leaves the deleted ref attached through mutation', 'EffectDetach',
    'IF live # Clear /\\ B!Replacing(tree)',
    'IF live # Clear /\\ B!Replacing(tree) /\\ B!Target(tree) # Clear'],
  ['EW drops parent layout cleanup', 'CallbackWord', originalCleanups, withoutParentCleanup],
  ['EW reverses full-deletion traversal', 'CallbackWord',
    'IF cleanup /\\ ~Present(1) THEN p \\o c ELSE c \\o p',
    'c \\o p', alternate],
  ['FI permits a same-target ref publication in idle', 'RefCommitWindow',
    'Next == Place \\/ OfferAny \\/ Service',
    String.raw`IdlePublish ==
  /\ phase = "idle" /\ ready # W!Empty /\ live # Clear
  /\ F!Publish(live)
  /\ UNCHANGED <<iVars, wVars, pVars, cVars, ready, prior, requested, currentInstance, mode, refDebt, retired>>
Next == Place \/ OfferAny \/ Service \/ IdlePublish`],
  ['FL detaches a surviving same-target ref', 'RefBinding',
    'ELSE UNCHANGED <<lVars, retired>>',
    'ELSE /\\ IF L!attached THEN L!Detach ELSE UNCHANGED lVars\n          /\\ UNCHANGED retired'],
  ['FW keeps the stale ref target at replacement publication', 'RefTicket',
    'B!Publish(B!Target(tree))',
    'B!Publish(IF live # Clear /\\ B!Target(tree) # Clear THEN live ELSE B!Target(tree))'],
  ['IW publishes during Begin before mutation', 'TicketLifecycle',
    'UNCHANGED <<screen, events, painted, live, lVars, refWindow, retired, pVars, cVars>>',
    'screen\' = ready /\\ UNCHANGED <<events, painted, live, lVars, refWindow, retired, pVars, cVars>>'],
  ['service blocks layout after a mount', 'ServiceEnabled',
    'Layout ==\n  /\\ I!Layout',
    'Layout ==\n  /\\ live = Clear /\\ I!Layout', alternate],
  ['mutation omits opening the ref window', 'RefProjection',
    'refWindow\' = "await-layout"',
    'refWindow\' = "settled"'],
  ['paint can intervene before layout', 'TicketProjection',
    'Paint ==\n  /\\ Quiescent /\\ screen.id > painted',
    'Paint ==\n  /\\ (Quiescent \\/ phase = "mutation") /\\ screen.id > painted'],
  ['a pending ticket can stutter forever', 'TicketDrains',
    'FairSpec == Spec /\\ WF_vars(Service)',
    'FairSpec == Spec', alternate],
];

export default mutations.map(([name, property, find, replace, config = primary]) =>
  ({ name, file, property, find, replace, config }));
