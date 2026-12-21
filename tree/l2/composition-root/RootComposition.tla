---- MODULE RootComposition ----
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Word, MaxAttempts, StoreValue
VARIABLES span, renderClass, yieldFlag, walkPhase, begun, done, attempt, recorded
VARIABLES commitPhase, commits, layouts, owed, passive, tree, finished
VARIABLES ready, active, proposal, rejected, owners, layoutOwner, paintOwner
VARIABLES requests, visible, attached, phase, callbacks, painted, retired
VARIABLES placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives

P == INSTANCE RenderPhaseContract WITH phase <- walkPhase, MaxSize <- 2,
       DeferredClasses <- {"deferred"}
I == INSTANCE CommitPhaseContract WITH phase <- commitPhase, NodeIds <- 1..2, MaxTreeSize <- 2
B == INSTANCE EffectListBoundary
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0
Env == INSTANCE RootEnvironment WITH Payloads <- {Word[i] : i \in DOMAIN Word},
         StoreValues <- {StoreValue}, MaxRequests <- Len(Word), MaxPublishes <- Len(Word)
E == INSTANCE EffectsContract WITH MaxSlots <- 2, MaxDep <- 2

Walk == <<span, renderClass, yieldFlag, walkPhase, begun, done, attempt, recorded>>
Commit == <<commitPhase, commits, layouts, owed, passive, tree, finished>>
Boundary == <<ready, active>>
Root == <<requests, visible, attached, phase, callbacks, painted, retired>>
Effects == <<placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives>>
Origins == <<rejected, owners, layoutOwner, paintOwner>>
vars == <<Walk, Commit, Boundary, Root, Effects, proposal, Origins>>

Item(key) == <<key, "item">>
Request(context, children) == [context |-> context, children |-> children]
ReplaceWord == <<Request(1, <<Item("a")>>), Request(2, <<Item("b")>>)>>
RemoveWord == <<Request(1, <<Item("a")>>), Request(1, <<Item("a")>>), Request(2, <<>>)>>

ASSUME /\ Len(Word) >= 2
       /\ MaxAttempts \in Nat /\ MaxAttempts > 0
       /\ StoreValue \in 0..1
       /\ \A i \in DOMAIN Word :
            /\ Word[i].context \in 0..2
            /\ Len(Word[i].children) <= 1

Init ==
  /\ P!Init /\ I!Init /\ B!Init /\ Env!Init /\ E!Init
  /\ proposal = R!Empty
  /\ rejected = {} /\ owners = <<>> /\ layoutOwner = 0 /\ paintOwner = 0

SubmitStep ==
  /\ Len(requests) < Len(Word)
  /\ Env!Submit(Word[Len(requests) + 1])
  /\ UNCHANGED <<Walk, Commit, Boundary, Effects, proposal, Origins>>

PlaceStep ==
  /\ E!Place(<<"layout", "passive">>)
  /\ UNCHANGED <<Walk, Commit, Boundary, Root, proposal, Origins>>

Positions(frame) == 1..(1 + Len(frame.children))
NodeList(frame) == [i \in Positions(frame) |-> i]
Debt(frame) == visible.id = 0 \/ visible.context # frame.context

StartStep ==
  /\ phase = "settled" /\ commitPhase = "idle"
  /\ ready = B!Empty /\ active = B!Empty /\ placed
  /\ attempt < MaxAttempts
  /\ \E cut \in (Cardinality(visible.applied) + 1)..Len(requests) :
       LET candidate == Env!FrameFor(1..cut, StoreValue)
       IN /\ P!Start("deferred", Cardinality(Positions(candidate)))
          /\ proposal' = candidate
  /\ UNCHANGED <<Commit, Boundary, Root, Effects, Origins>>

WalkStep ==
  /\ (P!Begin \/ P!SetYield(TRUE) \/ P!Yield \/ P!Resume)
  /\ UNCHANGED <<Commit, Boundary, Root, Effects, proposal, Origins>>

FinishStep ==
  /\ P!Complete
  /\ B!Offer(recorded', <<proposal>>)
  /\ UNCHANGED <<Commit, Root, Effects, proposal, Origins>>

AbortStep ==
  /\ (P!Unwind \/ (ready # B!Empty /\ UNCHANGED Walk))
  /\ B!Invalidate
  /\ rejected' = rejected \cup {attempt}
  /\ UNCHANGED <<Commit, Root, Effects, proposal, owners, layoutOwner, paintOwner>>

ClaimedFrame == active.values[1]
ClaimStep ==
  /\ ready # B!Empty
  /\ B!Claim
  /\ I!Begin(NodeList(ready.values[1]), Debt(ready.values[1]))
  /\ UNCHANGED <<Walk, Root, Effects, proposal, Origins>>

Batch(frame) ==
  IF frame.id = 0 THEN [id |-> 0, values |-> <<>>]
  ELSE [id |-> frame.id, values |-> <<frame>> \o frame.children]
Screen == Batch(visible)
Ticket == IF active = B!Empty THEN Screen ELSE Batch(ClaimedFrame)
Window == CASE commitPhase = "before-mutation" -> "mutation"
            [] commitPhase = "mutation" -> "layout"
            [] owed = 1 -> "passive"
            [] OTHER -> "idle"
W == INSTANCE RenderCommitContract WITH screen <- Screen, ticket <- Ticket,
       window <- Window, events <- callbacks

Log(codes, code, slot, kind) ==
  [i \in DOMAIN SelectSeq(codes, LAMBDA c: c = code) |-> W!Event(1, slot, kind)]
MutationLog == Log(layout', 1, 1, "layout-clean")
LayoutLog == Log(layout, 3, 1, "layout-setup")
PassiveLog == Log(passives', 2, 2, "passive-clean") \o Log(passives', 4, 2, "passive-setup")

PublishStep ==
  /\ I!Mutate
  /\ LET values == <<ClaimedFrame.context, ClaimedFrame.context>>
     IN IF visible.id = 0 THEN E!Mount(values) ELSE E!Update(values)
  /\ R!Publication(ClaimedFrame, MutationLog)
  /\ owners' = Append(owners, active.id)
  /\ UNCHANGED <<Walk, Boundary, proposal, rejected, layoutOwner, paintOwner>>

LayoutStep ==
  /\ I!Layout
  /\ Env!RunLayout(LayoutLog, passive)
  /\ IF passive THEN UNCHANGED <<Effects, Boundary>> ELSE E!Passive /\ B!Release
  /\ layoutOwner' = active.id
  /\ UNCHANGED <<Walk, proposal, rejected, owners, paintOwner>>

PassiveStep ==
  /\ I!Flush /\ E!Passive /\ B!Release
  /\ Env!RunPassive(PassiveLog)
  /\ UNCHANGED <<Walk, proposal, Origins>>

PaintStep ==
  /\ commitPhase # "before-mutation"
  /\ Env!RunPaint
  /\ paintOwner' = owners[visible.id]
  /\ UNCHANGED <<Walk, Commit, Boundary, Effects, proposal, rejected, owners, layoutOwner>>

CommitService == PublishStep \/ LayoutStep \/ PassiveStep
Next == SubmitStep \/ PlaceStep \/ StartStep \/ WalkStep \/ FinishStep \/ AbortStep
        \/ ClaimStep \/ CommitService \/ PaintStep
Spec == Init /\ [][Next]_vars /\ WF_vars(CommitService) /\ WF_vars(PaintStep)

AttemptOf(id) == IF id = 0 THEN 0 ELSE owners[id]
VisibleNames == R!Names(visible.children)

RefName(name, names) == IF name \in names THEN "live" ELSE "clear"
RefWindow == IF phase = "layout" THEN "await-layout" ELSE "settled"
F(name) == INSTANCE EffectsRefsContract WITH published <- RefName(name, VisibleNames),
             refValue <- RefName(name, attached), window <- RefWindow
RefStep(name) ==
  \/ (visible' # visible /\ F(name)!Publish(RefName(name, VisibleNames')))
  \/ (phase = "layout" /\ phase' # "layout" /\ F(name)!Finish)

\* @ref LLP 0462#b1 @source DERIVED
CompletedTicket ==
  /\ ready # B!Empty =>
       /\ walkPhase = "finished" /\ done = span /\ ready.id = recorded /\ recorded = attempt
       /\ ready.id \notin rejected /\ ready.values = <<proposal>>
  /\ active # B!Empty =>
       /\ ready = B!Empty
       /\ walkPhase = "finished" /\ done = span /\ active.id = recorded /\ recorded = attempt
       /\ active.id \notin rejected /\ active.values = <<proposal>>
       /\ tree = NodeList(ClaimedFrame)
       /\ span = Len(tree)

Captured(frame) ==
  LET cut == Cardinality(frame.applied)
  IN /\ cut \in (Cardinality(visible.applied) + 1)..Len(requests)
     /\ frame.applied = 1..cut /\ frame.id = visible.id + 1
     /\ frame.storeReads = <<StoreValue, StoreValue>>
     /\ frame.context = requests[cut].context
     /\ frame.contextReads = <<frame.context, frame.context>>
     /\ R!Descriptions(frame.children) = requests[cut].children
     /\ \A i \in DOMAIN frame.children :
          frame.children[i][2] =
            (IF i \in DOMAIN visible.children /\ visible.children[i][1] = frame.children[i][1]
             THEN visible.children[i][2] ELSE <<frame.id, i>>)

\* @ref LLP 0462#b1 @source DERIVED
FrozenProposal ==
  [][IF attempt' = attempt THEN UNCHANGED proposal
     ELSE /\ attempt' = attempt + 1 /\ attempt' <= MaxAttempts
          /\ Captured(proposal')]_vars

\* @ref LLP 0462#b2 @source DERIVED
PublicationOwners ==
  /\ Len(owners) = visible.id
  /\ Cardinality(R!Members(owners)) = Len(owners)
  /\ R!Members(owners) \cap rejected = {}
  /\ painted <= layouts /\ layouts <= visible.id
  /\ layoutOwner = AttemptOf(layouts) /\ paintOwner = AttemptOf(painted)
  /\ attached \subseteq VisibleNames /\ attached \cap retired = {}
  /\ Window # "layout" => attached = VisibleNames

\* @ref LLP 0462#b2 @source DERIVED
AttachmentTiming == \A gen \in DOMAIN Word : F(<<gen, 1>>)!Behavior(RefStep(<<gen, 1>>))

\* @ref LLP 0462#b2 @source DERIVED
DiscardIsPrivate ==
  /\ rejected = {}
  /\ [][IF (walkPhase \in {"open", "paused"} /\ walkPhase' = "unwound") \/
            (ready # B!Empty /\ ready' = B!Empty /\ active' = B!Empty)
        THEN /\ rejected' = {attempt} \cup rejected
             /\ UNCHANGED <<Root, Commit, Effects, owners, layoutOwner, paintOwner>>
        ELSE UNCHANGED rejected]_vars

\* @ref LLP 0462#b2 @source DERIVED
SharedWindow ==
  /\ (active # B!Empty) = (Window # "idle")
  /\ phase = (IF Window \in {"layout", "passive"} THEN Window ELSE "settled")
  /\ commits = visible.id + (IF Window = "mutation" THEN 1 ELSE 0)
  /\ layouts = visible.id - (IF Window = "layout" THEN 1 ELSE 0)
  /\ Window = "mutation" => passive = Debt(ClaimedFrame)
  /\ Window \in {"layout", "passive"} => Screen = Ticket /\ active.id = AttemptOf(visible.id)
  /\ Window = "layout" => owed = (IF passive THEN 1 ELSE 0)
  /\ Window = "passive" => passive

NewCallbacks == SubSeq(callbacks', Len(callbacks) + 1, Len(callbacks'))
CycleStep ==
  \/ W!Begin(Ticket')
  \/ W!Mutation(callbacks')
  \/ W!Layout(NewCallbacks, passive)
  \/ W!Passive(NewCallbacks)
  \/ W!Paint

\* @ref LLP 0462#b3 @source DERIVED
SharedCycle == W!Behavior(CycleStep)

OneEvent(when, slot, kind) == IF when THEN <<W!Event(1, slot, kind)>> ELSE <<>>

\* @ref LLP 0462#b3 @source DERIVED
EffectLog ==
  [][ /\ (visible' # visible =>
           /\ deps' = <<visible'.context, visible'.context>>
           /\ callbacks' = OneEvent(visible.id # 0 /\ Debt(visible'), 1, "layout-clean"))
      /\ (layouts' # layouts =>
           /\ callbacks' = callbacks \o OneEvent(passive, 1, "layout-setup")
           /\ (~passive => stage' = "settled" /\ passives' = E!EmptyList))
      /\ (Window = "passive" /\ Window' = "idle" =>
           /\ stage' = "settled"
           /\ callbacks' = callbacks \o OneEvent(visible.id > 1, 2, "passive-clean") \o OneEvent(TRUE, 2, "passive-setup"))
      /\ (UNCHANGED <<visible, layouts>> /\ ~(Window = "passive" /\ Window' = "idle") =>
           UNCHANGED callbacks)
    ]_vars

\* @ref LLP 0462#b4 @source DERIVED
ServiceEnabled ==
  /\ (Len(requests) < Len(Word) => ENABLED (SubmitStep /\ Next /\ requests' = Append(requests, Word[Len(requests) + 1])))
  /\ (~placed => ENABLED (PlaceStep /\ Next /\ placed'))
  /\ (placed /\ phase = "settled" /\ commitPhase = "idle" /\ ready = B!Empty /\ active = B!Empty /\
      walkPhase \in {"idle", "unwound", "finished"} /\ attempt < MaxAttempts =>
       \A cut \in (Cardinality(visible.applied) + 1)..Len(requests) :
         ENABLED (StartStep /\ Next /\ proposal'.applied = 1..cut /\
                  walkPhase' = "open" /\ span' = 1 + Len(proposal'.children)))
  /\ (walkPhase = "open" /\ begun < span => ENABLED (P!Begin /\ Next))
  /\ (walkPhase = "open" /\ begun = span => ENABLED (FinishStep /\ Next /\ ready' # B!Empty /\ walkPhase' = "finished"))
  /\ (walkPhase = "paused" => ENABLED (P!Resume /\ Next))
  /\ (walkPhase = "open" /\ yieldFlag /\ begun < span => ENABLED (P!Yield /\ Next))
  /\ (walkPhase # "paused" /\ ~yieldFlag => ENABLED (P!SetYield(TRUE) /\ Next))
  /\ (walkPhase \in {"open", "paused"} /\ begun > 0 => ENABLED (AbortStep /\ Next /\ ready' = B!Empty /\ attempt \in rejected' /\ walkPhase' \notin {"open", "paused"}))
  /\ (ready # B!Empty => ENABLED (ClaimStep /\ Next /\ active' = ready /\ Window' = "mutation") /\ ENABLED (AbortStep /\ Next /\ ready' = B!Empty /\ attempt \in rejected' /\ walkPhase' \notin {"open", "paused"}))
  /\ (Window = "mutation" => ENABLED (PublishStep /\ CommitService /\ Next /\ Window' = "layout"))
  /\ (Window = "layout" => ENABLED (LayoutStep /\ CommitService /\ Next /\ Window' # "layout"))
  /\ (Window = "passive" => ENABLED (PassiveStep /\ CommitService /\ Next /\ Window' = "idle"))
  /\ (Window \in {"idle", "passive"} /\ painted < visible.id => ENABLED (PaintStep /\ Next /\ painted' = visible.id))

\* @ref LLP 0462#b4 @source DERIVED
ClaimedDrains ==
  \A id \in DOMAIN Word : (commits >= id) ~> (layouts >= id /\ (owed = 0 \/ commits > id))

\* @ref LLP 0462#b4 @source DERIVED
PaintCatchesUp ==
  \A id \in DOMAIN Word : (visible.id >= id) ~> (painted >= id)
====
