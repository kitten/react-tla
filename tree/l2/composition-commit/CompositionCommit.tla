---- MODULE CompositionCommit ----
EXTENDS Naturals, Sequences

CONSTANTS Hosts, MaxDep, MaxCommits
Clear == "clear"
Child == "child"
HostModes == {"object", "callback"}
MaxSlots == 2
Kinds == <<"layout", "passive">>
ASSUME Child \notin Hosts /\ MaxCommits \in Nat

VARIABLES phase, commits, layouts, owed, passive, tree, finished
VARIABLES live, requested, currentInstance, mode, held, refDebt, refWindow, retired
VARIABLES ready, prior, screen, ticket, window, events, painted
VARIABLES pPlaced, pMounted, pStage, pCause, pKinds, pDeps, pPrevious, pInstalled, pLayout, pPassives
VARIABLES cPlaced, cMounted, cStage, cCause, cKinds, cDeps, cPrevious, cInstalled, cLayout, cPassives

I == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 2, NodeIds <- Hosts \cup {Child}
B == INSTANCE RefAttachmentBoundary
L == INSTANCE RefsContract WITH Instances <- Hosts, Handles <- {"handle"},
     InitialHandle <- "handle", owed <- refDebt
F == INSTANCE EffectsRefsContract WITH published <- live, refValue <- held, window <- refWindow
W == INSTANCE RenderCommitContract
O == INSTANCE CommitObservationEnvironment
P == INSTANCE EffectsContract WITH
     placed <- pPlaced, mounted <- pMounted, stage <- pStage, cause <- pCause,
     kinds <- pKinds, deps <- pDeps, previous <- pPrevious, installed <- pInstalled,
     layout <- pLayout, passives <- pPassives
C == INSTANCE EffectsContract WITH
     placed <- cPlaced, mounted <- cMounted, stage <- cStage, cause <- cCause,
     kinds <- cKinds, deps <- cDeps, previous <- cPrevious, installed <- cInstalled,
     layout <- cLayout, passives <- cPassives

iVars == <<phase, commits, layouts, owed, passive, tree, finished>>
lVars == <<currentInstance, mode, held, refDebt>>
fVars == <<live, requested, lVars, refWindow, retired>>
wVars == <<screen, ticket, window, events, painted>>
pVars == <<pPlaced, pMounted, pStage, pCause, pKinds, pDeps, pPrevious, pInstalled, pLayout, pPassives>>
cVars == <<cPlaced, cMounted, cStage, cCause, cKinds, cDeps, cPrevious, cInstalled, cLayout, cPassives>>
vars == <<iVars, fVars, wVars, pVars, cVars, ready, prior>>

Init ==
  /\ I!Init /\ B!Init /\ L!Init /\ W!Init /\ P!Init /\ C!Init
  /\ refWindow = "settled" /\ retired = {}
  /\ ready = W!Empty /\ prior = W!Empty

Target(batch) == IF Len(batch.values) = 0 THEN Clear ELSE batch.target
Nodes(batch) ==
  CASE Len(batch.values) = 0 -> <<>>
    [] Len(batch.values) = 1 -> <<batch.target>>
    [] OTHER -> <<batch.target, Child>>

Place ==
  /\ P!Place(Kinds) /\ C!Place(Kinds)
  /\ UNCHANGED <<iVars, fVars, wVars, ready, prior>>

Values == UNION {[1..n -> 0..MaxDep] : n \in 0..2}
Quiescent == phase = "idle" /\ owed = 0

\* Offer is the input boundary for completed work. The offer budget lives here.
Offer(values, target, kind) ==
  /\ pPlaced /\ cPlaced /\ Quiescent /\ ready = W!Empty /\ painted = screen.id
  /\ Len(values) <= 2
  /\ Len(values) >= 1 => Len(screen.values) >= 1 \/ ~pMounted
  /\ Len(values) = 2 => Len(screen.values) = 2 \/ ~cMounted
  /\ Len(values) = 0 => Len(screen.values) > 0
  /\ IF Len(values) = 0 THEN target = Clear /\ kind = "none"
     ELSE /\ target \in Hosts \ retired /\ kind \in HostModes
          /\ target = Target(screen) => kind = mode
  /\ ready' = [id |-> commits + 1, values |-> values, target |-> target, kind |-> kind]
  /\ UNCHANGED <<iVars, fVars, wVars, pVars, cVars, prior>>

Begin ==
  /\ ready # W!Empty
  /\ I!Begin(Nodes(ready), ready.values # screen.values)
  /\ B!Request(ready.kind)
  /\ prior' = screen /\ ticket' = ready /\ ready' = W!Empty /\ window' = "mutation"
  /\ UNCHANGED <<screen, events, painted, live, lVars, refWindow, retired, pVars, cVars>>

Prior(node) == node \in DOMAIN prior.values
Present(node) == node \in DOMAIN ticket.values
Deps(node) == [slot \in 1..MaxSlots |-> ticket.values[node]]

ParentEffect ==
  IF Present(1) THEN IF Prior(1) THEN P!Update(Deps(1)) ELSE P!Mount(Deps(1))
  ELSE IF Prior(1) THEN P!Unmount ELSE UNCHANGED pVars

ChildEffect ==
  IF Present(2) THEN IF Prior(2) THEN C!Update(Deps(2)) ELSE C!Mount(Deps(2))
  ELSE IF Prior(2) THEN C!Unmount ELSE UNCHANGED cVars

NodeLog(node, codes, cleanup, kind) ==
  LET selected == SelectSeq(codes, LAMBDA code :
        IF cleanup THEN code \in 1..MaxSlots ELSE code > MaxSlots)
  IN [i \in DOMAIN selected |->
        W!Event(node, IF cleanup THEN selected[i] ELSE selected[i] - MaxSlots, kind)]

Callbacks(parent, child, cleanup, kind) ==
  LET p == NodeLog(1, parent, cleanup, kind)
      c == NodeLog(2, child, cleanup, kind)
  IN IF cleanup /\ ~Present(1) THEN p \o c ELSE c \o p

Mutate ==
  /\ I!Mutate
  /\ ParentEffect /\ ChildEffect
  /\ B!Publish(B!Target(tree)) /\ refWindow' = "await-layout"
  /\ IF live # Clear /\ B!Replacing(tree)
     THEN L!Detach /\ retired' = retired \cup {live}
     ELSE UNCHANGED <<lVars, retired>>
  /\ screen' = ticket /\ window' = "layout"
  /\ events' = Callbacks(IF Prior(1) \/ Present(1) THEN pLayout' ELSE <<>>,
                         IF Prior(2) \/ Present(2) THEN cLayout' ELSE <<>>,
                         TRUE, "layout-clean")
  /\ UNCHANGED <<prior, ready, ticket, painted>>

CloseParent == IF pStage = "layout" THEN P!Passive ELSE UNCHANGED pVars
CloseChild == IF cStage = "layout" THEN C!Passive ELSE UNCHANGED cVars

Layout ==
  /\ I!Layout
  /\ refWindow' = "settled"
  /\ IF live # Clear /\ ~L!attached
     THEN L!Attach(B!ReadForAttach, requested)
     ELSE UNCHANGED lVars
  /\ IF passive THEN UNCHANGED <<pVars, cVars>> ELSE CloseParent /\ CloseChild
  /\ window' = IF passive THEN "passive" ELSE "idle"
  /\ events' = events \o Callbacks(IF Present(1) THEN pLayout ELSE <<>>,
                                  IF Present(2) THEN cLayout ELSE <<>>,
                                  FALSE, "layout-setup")
  /\ UNCHANGED <<prior, ready, ticket, screen, painted, live, requested, retired>>

Flush ==
  /\ I!Flush /\ CloseParent /\ CloseChild
  /\ LET p == IF pStage = "layout" THEN pPassives' ELSE <<>>
         c == IF cStage = "layout" THEN cPassives' ELSE <<>>
     IN events' = events \o Callbacks(p, c, TRUE, "passive-clean")
                        \o Callbacks(p, c, FALSE, "passive-setup")
  /\ window' = "idle"
  /\ UNCHANGED <<prior, ready, ticket, screen, painted, fVars>>

Paint ==
  /\ Quiescent /\ screen.id > painted
  /\ painted' = screen.id
  /\ UNCHANGED <<prior, ready, ticket, screen, events, window, iVars, fVars, pVars, cVars>>

OfferAny ==
  /\ commits < MaxCommits
  /\ \E values \in Values, target \in Hosts \cup {Clear}, kind \in HostModes \cup {"none"} :
       Offer(values, target, kind)
Service == Begin \/ Mutate \/ Layout \/ Flush \/ Paint
Next == Place \/ OfferAny \/ Service
Spec == Init /\ [][Next]_vars
FairSpec == Spec /\ WF_vars(Service)

Before == phase = "before-mutation"
InMutation == phase = "mutation"
Pending == InMutation \/ (finished /\ owed = 1)

AsEvents(word, slot) ==
  [i \in DOMAIN word |-> W!Event(word[i][2], slot, word[i][1])]
PassiveWord ==
  AsEvents(O!Cleanup(prior.values, ticket.values, "passive-clean"), 2)
  \o AsEvents(O!Setup(prior.values, ticket.values, "passive-setup"), 2)

Owner(stage, cause) == stage \in {"layout", "settled"} /\ cause # "unmount"
AttachedTarget ==
  IF InMutation /\ Target(prior) # live THEN Clear ELSE live

\* @ref LLP 0460#b1
EffectAttachment ==
  /\ (live # Clear) <=> Owner(pStage, pCause)
  /\ (refWindow = "await-layout") =>
       /\ IF Target(prior) = live THEN held = live ELSE held = Clear
       /\ pStage = "layout"
       /\ pCause = IF live = Clear THEN "unmount"
                   ELSE IF Target(prior) = Clear THEN "mount" ELSE "update"

\* @ref LLP 0460#b2
EffectDebt ==
  /\ \A node \in 1..2 :
       (IF node = 1 THEN pStage ELSE cStage) = "layout" <=>
         (Pending /\ (Prior(node) \/ Present(node)))
  /\ owed = IF (Before \/ Pending) /\ PassiveWord # <<>> THEN 1 ELSE 0
  /\ Before => \A node \in DOMAIN prior.values :
       /\ (IF node = 1 THEN pStage ELSE cStage) = "settled"
       /\ (IF node = 1 THEN pDeps ELSE cDeps) = [slot \in 1..MaxSlots |-> prior.values[node]]
  /\ \A node \in DOMAIN screen.values :
       (IF node = 1 THEN pDeps ELSE cDeps) = <<screen.values[node], screen.values[node]>>
  /\ pStage = "layout" => pPassives = P!EmptyList
  /\ cStage = "layout" => cPassives = C!EmptyList
  /\ P!PassiveNotInLayout /\ C!PassiveNotInLayout

\* @ref LLP 0460#b3
EffectDetach ==
  /\ IF Owner(pStage, pCause)
     THEN currentInstance # Clear \/ (InMutation /\ Target(prior) # Target(ticket))
     ELSE currentInstance = Clear
  /\ InMutation /\ Prior(1) =>
       IF Present(1) /\ Target(prior) = Target(ticket)
       THEN currentInstance = Target(prior) /\ pCause = "update"
       ELSE currentInstance = Clear /\ Target(prior) \in retired
  /\ pCause = "unmount" => currentInstance = Clear /\ pLayout[1] = 1

ExpectedEvents ==
  LET old == prior.values
      new == ticket.values
      clean == AsEvents(O!Cleanup(old, new, "layout-clean"), 1)
      layout == AsEvents(O!Setup(old, new, "layout-setup"), 1)
  IN clean \o (IF InMutation THEN <<>> ELSE layout)
           \o (IF InMutation \/ owed = 1 THEN <<>> ELSE PassiveWord)

\* @ref LLP 0460#b4
CallbackWord ==
  /\ P!MountRunsSetup /\ C!MountRunsSetup /\ P!EqualDepsSkip /\ C!EqualDepsSkip
  /\ P!CleanupThenSetup /\ C!CleanupThenSetup /\ P!UnmountRunsCleanup /\ C!UnmountRunsCleanup
  /\ screen = ticket => events = ExpectedEvents

\* @ref LLP 0460#b5
RefCommitWindow ==
  /\ (refWindow = "await-layout") <=> InMutation
  /\ live = IF Before THEN Target(prior) ELSE B!Target(tree)
  /\ Before => held = Target(prior)
  /\ finished => held = live

\* @ref LLP 0460#b6
RefBinding ==
  /\ requested = (IF ticket = W!Empty THEN "none" ELSE ticket.kind)
  /\ L!Paired /\ L!UpdateReplacesRef
  /\ currentInstance = AttachedTarget /\ held = AttachedTarget
  /\ IF currentInstance = Clear THEN mode = "none" /\ refDebt = 0
     ELSE /\ mode \in HostModes
          /\ IF Before THEN mode = prior.kind ELSE mode = ticket.kind
          /\ refDebt = IF mode = "callback" THEN 1 ELSE 0
  /\ live \notin retired

\* @ref LLP 0460#b7
RefTicket ==
  /\ live = Target(screen)
  /\ (refWindow = "await-layout") <=> (window = "layout")
  /\ window = "mutation" => live = held /\ screen = prior
  /\ window \in {"idle", "passive"} => held = Target(screen)

\* @ref LLP 0460#b8
TicketLifecycle ==
  /\ tree = Nodes(ticket) /\ commits = ticket.id
  /\ layouts = commits - (IF finished THEN 0 ELSE 1)
  /\ IF Before THEN screen = prior /\ screen.id + 1 = ticket.id
     ELSE screen = ticket
  /\ window = CASE Before -> "mutation"
                [] InMutation -> "layout"
                [] owed = 1 -> "passive"
                [] OTHER -> "idle"
  /\ passive = (PassiveWord # <<>>)
  /\ ready # W!Empty => Quiescent /\ ready.id = commits + 1 /\ painted = screen.id

\* @ref LLP 0460#b6
RefProjection ==
  /\ F!Behavior(F!Publish(live') \/ F!Finish)
  /\ retired = {}
  /\ [][retired' = IF live # Clear /\ live' # live
                   THEN retired \cup {live}
                   ELSE retired]_vars

NewEvents == SubSeq(events', Len(events) + 1, Len(events'))

\* @ref LLP 0460#b8
TicketProjection ==
  W!Behavior(W!Begin(ticket') \/ W!Mutation(events') \/
             W!Layout(NewEvents, passive) \/ W!Passive(NewEvents) \/ W!Paint)

Outstanding == ready # W!Empty \/ ~Quiescent \/ painted # screen.id

\* @ref LLP 0460#b9
ServiceEnabled ==
  /\ commits <= MaxCommits
  /\ (ready # W!Empty => ready.id <= MaxCommits)
  /\ (~pPlaced => ENABLED (Place /\ Next /\ pPlaced' /\ cPlaced'))
  /\ (pPlaced /\ Quiescent /\ ready = W!Empty /\ painted = screen.id /\ commits < MaxCommits =>
       \A values \in UNION {[1..n -> 0..MaxDep] : n \in 0..2} :
         IF values = <<>> THEN Len(screen.values) > 0 => ENABLED (Offer(values, Clear, "none") /\ Next /\ ready' = [id |-> commits + 1, values |-> <<>>, target |-> Clear, kind |-> "none"])
         ELSE (pStage # "gone" /\ (Len(values) = 1 \/ cStage # "gone")) =>
           \A host \in Hosts \ retired :
             \A kind \in (IF host = live THEN {mode} ELSE {"object", "callback"}) :
               ENABLED (Offer(values, host, kind) /\ Next /\ ready' = [id |-> commits + 1, values |-> values, target |-> host, kind |-> kind]))
  /\ (ready # W!Empty => ENABLED (Begin /\ Service /\ Next /\ window' = "mutation" /\ ticket' = ready))
  /\ (window = "mutation" => ENABLED (Mutate /\ Service /\ Next /\ window' = "layout"))
  /\ (window = "layout" => ENABLED (Layout /\ Service /\ Next /\ window' = (IF passive THEN "passive" ELSE "idle")))
  /\ (window = "passive" => ENABLED (Flush /\ Service /\ Next /\ window' = "idle"))
  /\ (Quiescent /\ painted < screen.id => ENABLED (Paint /\ Service /\ Next /\ painted' = screen.id))

\* @ref LLP 0460#b9
TicketDrains == Outstanding ~> ~Outstanding
====
