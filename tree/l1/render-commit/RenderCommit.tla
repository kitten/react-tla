---- MODULE RenderCommit ----
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS MaxSize, DeferredClasses, MaxSlots, MaxDep, MaxAttempts
Nodes == 1..2
VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded
VARIABLES cPhase, commits, layouts, owed, hasPassive, tree, finished
VARIABLES ready, active, proposal, screen, events, painted
VARIABLES placed1, mounted1, stage1, cause1, kinds1, deps1, previous1, installed1, layout1, passives1
VARIABLES placed2, mounted2, stage2, cause2, kinds2, deps2, previous2, installed2, layout2, passives2

R == INSTANCE RenderPhaseContract
C == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 2, NodeIds <- Nodes,
        phase <- cPhase, passive <- hasPassive
B == INSTANCE EffectListBoundary
E1 == INSTANCE EffectsContract WITH placed <- placed1,
        mounted <- mounted1,
        stage <- stage1,
        cause <- cause1,
        kinds <- kinds1,
        deps <- deps1,
        previous <- previous1,
        installed <- installed1,
        layout <- layout1,
        passives <- passives1
E2 == INSTANCE EffectsContract WITH placed <- placed2,
        mounted <- mounted2,
        stage <- stage2,
        cause <- cause2,
        kinds <- kinds2,
        deps <- deps2,
        previous <- previous2,
        installed <- installed2,
        layout <- layout2,
        passives <- passives2

RVars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>
CVars == <<cPhase, commits, layouts, owed, hasPassive, tree, finished>>
BVars == <<ready, active>>
E1Vars == <<placed1, mounted1, stage1, cause1, kinds1, deps1, previous1, installed1, layout1, passives1>>
E2Vars == <<placed2, mounted2, stage2, cause2, kinds2, deps2, previous2, installed2, layout2, passives2>>

vars == <<RVars, CVars, E1Vars, E2Vars, BVars, proposal, screen, events, painted>>
Init ==
  /\ R!Init /\ C!Init /\ B!Init /\ E1!Init /\ E2!Init
  /\ proposal = <<>> /\ screen = B!Empty /\ events = <<>> /\ painted = 0

Values == UNION {[1..n -> 0..MaxDep] : n \in 0..2}
Tree(values) == [i \in DOMAIN values |-> i]
\* Keep the bounded topology explicit: parent and child, one lifetime each.
\* Extra render units may be host fibers, not effect-bearing components.
Kinds == [i \in 1..MaxSlots |-> IF i = 1 THEN "layout" ELSE "passive"]
Place ==
  /\ E1!Place(Kinds) /\ E2!Place(Kinds)
  /\ UNCHANGED <<RVars, CVars, BVars, proposal, screen, events, painted>>

CanRender == placed1 /\ placed2 /\ cPhase = "idle"
AliveAgain(values) ==
  /\ (Len(values) < 1 \/ (1 \in DOMAIN screen.values \/ ~mounted1))
  /\ (Len(values) < 2 \/ (2 \in DOMAIN screen.values \/ ~mounted2))
Prepare(class, size, values) ==
  /\ CanRender /\ AliveAgain(values)
  /\ (R!Start(class, size) \/ R!Restart(class, size))
  /\ proposal' = values /\ B!Invalidate
  /\ UNCHANGED <<CVars, E1Vars, E2Vars, screen, events, painted>>

Finish ==
  /\ CanRender /\ R!Complete
  /\ B!Offer(recorded', proposal)
  /\ UNCHANGED <<CVars, E1Vars, E2Vars, proposal, screen, events, painted>>
Walk ==
  /\ CanRender
  /\ (R!Begin \/ R!Yield \/ R!Resume \/ R!Unwind \/ \E flag \in BOOLEAN : R!SetYield(flag))
  /\ UNCHANGED <<CVars, E1Vars, E2Vars, BVars, proposal, screen, events, painted>>

HasPassive(batch) ==
  MaxSlots >= 2 /\ batch.values # screen.values
Claim ==
  /\ ready # B!Empty
  /\ C!Begin(Tree(ready.values), HasPassive(ready))
  /\ B!Claim
  /\ UNCHANGED <<RVars, E1Vars, E2Vars, proposal, screen, events, painted>>

Present(i) == i \in DOMAIN active.values
Prior(i) == i \in DOMAIN screen.values
Deps(i) == [slot \in 1..MaxSlots |-> active.values[i]]

Update1 ==
  IF Present(1) THEN IF Prior(1) THEN E1!Update(Deps(1)) ELSE E1!Mount(Deps(1))
  ELSE IF Prior(1) THEN E1!Unmount ELSE UNCHANGED E1Vars
Update2 ==
  IF Present(2) THEN IF Prior(2) THEN E2!Update(Deps(2)) ELSE E2!Mount(Deps(2))
  ELSE IF Prior(2) THEN E2!Unmount ELSE UNCHANGED E2Vars

Evt == INSTANCE RenderCommitContract WITH ticket <- active, window <- cPhase
Codes(list, clean) ==
  SelectSeq(list, LAMBDA code: IF clean THEN code \in 1..MaxSlots ELSE code > MaxSlots)
Log(node, list, clean, kind) ==
  LET codes == Codes(list, clean)
  IN [i \in DOMAIN codes |-> Evt!Event(node, IF clean THEN codes[i] ELSE codes[i] - MaxSlots, kind)]
Pair(a, b, clean, kind, parentFirst) ==
  LET p == Log(1, a, clean, kind)
      c == Log(2, b, clean, kind)
  IN IF parentFirst THEN p \o c ELSE c \o p

\* E records layout results at mutation. Setups become observable only at Layout.
Mutate(insertion) ==
  /\ C!Mutate /\ Update1 /\ Update2
  /\ insertion => (Prior(1) \/ Present(1))
  /\ screen' = active
  /\ LET p == (IF insertion THEN <<Evt!Event(1, 1, "insertion")>> ELSE <<>>)
              \o IF Prior(1) \/ Present(1) THEN Log(1, layout1', TRUE, "layout-clean") ELSE <<>>
         c == IF Prior(2) \/ Present(2) THEN Log(2, layout2', TRUE, "layout-clean") ELSE <<>>
     IN events' = IF Present(1) THEN c \o p ELSE p \o c
  /\ UNCHANGED <<RVars, BVars, proposal, painted>>

\* Consume even empty child passive lists so the child returns to settled.
\* When no passive kinds exist, close those lists at Layout, with no events.
Close1 == IF stage1 = "layout" THEN E1!Passive ELSE UNCHANGED E1Vars
Close2 == IF stage2 = "layout" THEN E2!Passive ELSE UNCHANGED E2Vars
Layout ==
  /\ C!Layout
  /\ IF hasPassive THEN /\ UNCHANGED <<E1Vars, E2Vars, BVars>>
     ELSE /\ Close1 /\ Close2 /\ B!Release
  /\ events' = events \o Pair(IF Present(1) THEN layout1 ELSE <<>>,
                              IF Present(2) THEN layout2 ELSE <<>>,
                              FALSE, "layout-setup", FALSE)
  /\ UNCHANGED <<RVars, proposal, screen, painted>>

Flush ==
  /\ C!Flush /\ Close1 /\ Close2 /\ B!Release
  /\ events' = events
        \o Pair(IF stage1 = "layout" THEN passives1' ELSE <<>>,
                IF stage2 = "layout" THEN passives2' ELSE <<>>,
                TRUE, "passive-clean", ~Present(1))
        \o Pair(IF Present(1) THEN passives1' ELSE <<>>,
                IF Present(2) THEN passives2' ELSE <<>>,
                FALSE, "passive-setup", FALSE)
  /\ UNCHANGED <<RVars, proposal, screen, painted>>

Paint ==
  /\ cPhase = "idle" /\ screen.id > painted
  /\ painted' = screen.id
  /\ UNCHANGED <<RVars, CVars, BVars, E1Vars, E2Vars, proposal, screen, events>>

Next ==
  \/ Place \/ Walk \/ Finish \/ Claim \/ Layout \/ Flush \/ Paint
  \/ \E insertion \in BOOLEAN : Mutate(insertion)
  \/ \E class \in R!Classes, size \in R!Sizes, values \in Values : Prepare(class, size, values)
Spec == Init /\ [][Next]_vars
Bound == attempt <= MaxAttempts

\* @ref LLP 0040#b1 @source DERIVED
OfferIsComplete ==
  ready = B!Empty \/ (phase = "finished" /\ done = span /\ ready.id = recorded /\ recorded = attempt
                     /\ ready.values = proposal)

\* @ref LLP 0040#b2 @source DERIVED
ReadersOwnBatch ==
  /\ (active # B!Empty) <=> (cPhase # "idle" \/ owed = 1)
  /\ active = B!Empty \/ tree = Tree(active.values)
  /\ cPhase = "before-mutation" => screen.id < active.id
  /\ (cPhase = "mutation" \/ (cPhase = "idle" /\ owed = 1)) => screen = active

\* @ref LLP 0040#b2 @source DERIVED
EffectsReady ==
  cPhase # "before-mutation" \/
    /\ IF Prior(1) THEN stage1 = "settled" ELSE ~Present(1) \/ stage1 = "open"
    /\ IF Prior(2) THEN stage2 = "settled" ELSE ~Present(2) \/ stage2 = "open"

\* @ref LLP 0040#b3 @invariant INV-ATOMIC @source DERIVED
AtomicAtPublication ==
  [][/\ (screen' # screen =>
          /\ cPhase = "before-mutation" /\ cPhase' = "mutation"
          /\ screen' = active /\ screen'.id > screen.id)
     /\ (events' # events =>
          cPhase # "idle" \/ (owed = 1 /\ owed' = 0))]_vars

Rank(event) ==
  CASE event.kind = "layout-clean" -> 1
    [] event.kind = "insertion" -> 1
    [] event.kind = "layout-setup" -> 2
    [] event.kind = "passive-clean" -> 3
    [] event.kind = "passive-setup" -> 4
Ordered(a,b) ==
  IF a.kind # b.kind THEN Rank(a) <= Rank(b)
  ELSE IF a.node = b.node THEN a.slot < b.slot
  ELSE IF a.kind \in {"layout-clean", "passive-clean"} /\ Len(screen.values) = 0
       THEN a.node < b.node
       ELSE a.node > b.node

\* @ref LLP 0040#b4 @invariant INV-EFFECTS @source DERIVED
EffectsOrdered ==
  /\ \A i,j \in DOMAIN events : i < j => Ordered(events[i], events[j])
  /\ (cPhase = "mutation" => Evt!Kinds(events, {"layout-clean", "insertion"}))
  /\ (cPhase = "idle" /\ owed = 1 => Evt!Kinds(events, {"layout-clean", "insertion", "layout-setup"}))
  /\ E1!CleanupThenSetup /\ E2!CleanupThenSetup

\* @ref LLP 0040#b4 @invariant INV-EFFECTS @source DERIVED
EffectWindows ==
  [][/\ (painted' # painted => cPhase = "idle" /\ painted' = screen.id)
     /\ (commits' # commits => owed = 0)
     /\ (owed = 1 /\ owed' = 0 =>
          /\ cPhase = "idle"
          /\ active' = B!Empty
          /\ screen' = screen)
     /\ (cPhase = "mutation" /\ cPhase' = "idle" /\ ~hasPassive =>
          (stage1 = "layout" => passives1' = E1!EmptyList)
          /\ (stage2 = "layout" => passives2' = E2!EmptyList))]_vars

Window == CASE cPhase = "before-mutation" -> "mutation"
            [] cPhase = "mutation" -> "layout"
            [] owed = 1 -> "passive"
            [] OTHER -> "idle"
\* The public ticket is retained after Release. Its idle value is immaterial.
Ticket == IF active = B!Empty THEN screen ELSE active
P == INSTANCE RenderCommitContract WITH ticket <- Ticket, window <- Window
NewEvents == SubSeq(events', Len(events) + 1, Len(events'))
PublicNext ==
  \/ P!Begin(Ticket')
  \/ P!Mutation(events')
  \/ P!Layout(NewEvents, hasPassive)
  \/ P!Passive(NewEvents)
  \/ P!Paint

\* @ref LLP 0040#b5 @source DERIVED
RefinesPublicCycle == P!Behavior(PublicNext)
====
