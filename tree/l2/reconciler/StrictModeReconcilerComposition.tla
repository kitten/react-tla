---- MODULE StrictModeReconcilerComposition ----
\* @ref LLP 0024#b4
\* Composes StrictModeContract upward with RenderCommitContract (L1) and
\* ReconcilerContract (L2). Development Strict Mode double-rendering and
\* post-passive mount effect replay stutter on RenderCommitContract and
\* ReconcilerContract without adding an extra publication or altering
\* committed state.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS MaxOps, Values, HasLayout, HasPassive
ASSUME MaxOps \in Nat \ {0} /\ Values # {} /\ HasLayout \subseteq BOOLEAN /\ HasPassive \subseteq BOOLEAN

VARIABLES dev, strict, hasLayout, hasPassive, mounted, pc, op, val, prevVal,
          trace, ops, tokenGen, smObs
VARIABLES screen, ticket, window, events, painted
VARIABLES requests, visible, attached, phase, callbacks, retired

SM == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- smObs
C == INSTANCE RenderCommitContract
RC == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0

rv == <<screen, ticket, window, events, painted>>
rcv == <<requests, visible, attached, phase, callbacks, painted, retired>>
sv == <<dev, strict, hasLayout, hasPassive, mounted, pc, op, val, prevVal,
        trace, ops, tokenGen, smObs>>
vars == <<sv, screen, ticket, window, events, painted,
          requests, visible, attached, phase, callbacks, retired>>

Validate == dev /\ strict
Cleanup(xs) == [i \in 1..Len(xs) |-> <<"cleanup", xs[i][2]>>]

LayoutList(o, oldV, newV, hl) ==
  IF ~hl THEN <<>>
  ELSE CASE o = "mount" -> <<<<"setup", <<"layout", newV>>>>>>
         [] o = "update" -> <<<<"cleanup", <<"layout", oldV>>>>, <<"setup", <<"layout", newV>>>>>>
         [] OTHER -> <<<<"cleanup", <<"layout", oldV>>>>>>

PassiveList(o, oldV, newV, hp) ==
  IF ~hp THEN <<>>
  ELSE CASE o = "mount" -> <<<<"setup", <<"passive", newV>>>>>>
         [] o = "update" -> <<<<"cleanup", <<"passive", oldV>>>>, <<"setup", <<"passive", newV>>>>>>
         [] OTHER -> <<<<"cleanup", <<"passive", oldV>>>>>>

MutClean(o, hl) ==
  IF hl /\ o \in {"update", "unmount"} THEN <<C!Event(1, 1, "layout-clean")>> ELSE <<>>
LaySetup(o, hl) ==
  IF hl /\ o \in {"mount", "update"} THEN <<C!Event(1, 1, "layout-setup")>> ELSE <<>>
PasLog(o, hp) ==
  IF ~hp THEN <<>>
  ELSE CASE o = "mount" -> <<C!Event(1, 1, "passive-setup")>>
         [] o = "update" -> <<C!Event(1, 1, "passive-clean"), C!Event(1, 1, "passive-setup")>>
         [] OTHER -> <<C!Event(1, 1, "passive-clean")>>

CompDesc(o) == IF o = "unmount" THEN <<>> ELSE <<<<"comp", "fn">>>>
NextChildren(cur, o, gen) ==
  IF o = "unmount" THEN <<>>
  ELSE IF o = "update" THEN cur
  ELSE <<<< <<"comp", "fn">>, gen >>>>

Init ==
  /\ dev \in BOOLEAN
  /\ strict \in BOOLEAN
  /\ hasLayout \in HasLayout
  /\ hasPassive \in HasPassive
  /\ mounted = FALSE
  /\ pc = "idle"
  /\ op = "unmount"
  /\ val = 0
  /\ prevVal = 0
  /\ trace = <<>>
  /\ ops = 0
  /\ tokenGen = 1
  /\ smObs = SM!Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>, SM!NoWindow)
  /\ C!Init
  /\ RC!Init

StartOp(nextOp, nextVal) ==
  /\ pc = "idle" /\ window = "idle" /\ phase = "settled" /\ ops < MaxOps
  /\ IF ~mounted THEN nextOp = "mount" ELSE nextOp \in {"update", "unmount"}
  /\ nextVal \in (IF nextOp = "unmount" THEN {0} ELSE Values)
  /\ RC!Request([context |-> nextVal, children |-> CompDesc(nextOp)])
  /\ op' = nextOp
  /\ val' = nextVal
  /\ prevVal' = val
  /\ trace' = <<>>
  /\ pc' = IF nextOp = "unmount" THEN "begin-commit" ELSE "render-1"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, ops, tokenGen, smObs, rv>>

RenderCall1 ==
  /\ pc = "render-1"
  /\ trace' = Append(trace, <<"render", val>>)
  /\ pc' = IF Validate THEN "render-2" ELSE "begin-commit"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

RenderCall2 ==
  /\ pc = "render-2"
  /\ trace' = Append(trace, <<"render", val>>)
  /\ pc' = "begin-commit"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

BeginCommit ==
  /\ pc = "begin-commit" /\ window = "idle" /\ phase = "settled"
  /\ LET data == [op |-> op, val |-> val,
                  mutClean |-> MutClean(op, hasLayout),
                  laySetup |-> LaySetup(op, hasLayout),
                  pasLog |-> PasLog(op, hasPassive)]
     IN C!Begin([id |-> screen.id + 1, values |-> <<data>>])
  /\ pc' = "publish"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, trace, ops, tokenGen, smObs,
                 requests, visible, attached, phase, callbacks, retired>>

Publish ==
  /\ pc = "publish" /\ window = "mutation" /\ phase = "settled"
  /\ LET d == ticket.values[1]
         lClean == SelectSeq(LayoutList(op, prevVal, val, hasLayout), LAMBDA x : x[1] = "cleanup")
         nextCh == NextChildren(visible.children, op, tokenGen)
         frame == [id |-> visible.id + 1, applied |-> DOMAIN requests,
                   children |-> nextCh, context |-> val,
                   contextReads |-> <<val, val>>, storeReads |-> <<0, 0>>]
     IN /\ C!Mutation(d.mutClean)
        /\ RC!Publication(frame, d.mutClean)
        /\ trace' = trace \o lClean \o <<<<"publish", val>>>>
        /\ mounted' = (op # "unmount")
        /\ tokenGen' = IF op = "mount" THEN tokenGen + 1 ELSE tokenGen
        /\ pc' = "layout"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, op, val, prevVal, ops, smObs>>

Layout ==
  /\ pc = "layout" /\ window = "layout" /\ phase = "layout"
  /\ LET d == screen.values[1]
         owes == d.pasLog # <<>>
         lSetup == SelectSeq(LayoutList(op, prevVal, val, hasLayout), LAMBDA x : x[1] = "setup")
     IN /\ C!Layout(d.laySetup, owes)
        /\ RC!Layout(d.laySetup, owes)
        /\ trace' = trace \o lSetup
        /\ pc' = IF owes THEN "passive"
                 ELSE IF Validate /\ op = "mount" THEN "replay-layout-clean"
                 ELSE "complete"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs>>

Passive ==
  /\ pc = "passive" /\ window = "passive" /\ phase = "passive"
  /\ LET d == screen.values[1]
         pList == PassiveList(op, prevVal, val, hasPassive)
     IN /\ C!Passive(d.pasLog)
        /\ RC!Passive(d.pasLog)
        /\ trace' = trace \o pList
        /\ pc' = IF Validate /\ op = "mount" THEN "replay-layout-clean" ELSE "complete"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs>>

StrictReplay ==
  /\ pc \in {"replay-layout-clean", "replay-passive-clean", "replay-layout-setup", "replay-passive-setup"}
  /\ LET lList == LayoutList(op, prevVal, val, hasLayout)
         pList == PassiveList(op, prevVal, val, hasPassive)
     IN CASE pc = "replay-layout-clean" ->
               /\ trace' = trace \o Cleanup(lList) /\ pc' = "replay-passive-clean"
          [] pc = "replay-passive-clean" ->
               /\ trace' = trace \o Cleanup(pList) /\ pc' = "replay-layout-setup"
          [] pc = "replay-layout-setup" ->
               /\ trace' = trace \o lList /\ pc' = "replay-passive-setup"
          [] OTHER ->
               /\ trace' = trace \o pList /\ pc' = "complete"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

Complete ==
  /\ pc = "complete"
  /\ smObs' = SM!Event(dev, strict, op, val,
                       LayoutList(op, prevVal, val, hasLayout),
                       PassiveList(op, prevVal, val, hasPassive),
                       trace, SM!NoWindow)
  /\ ops' = ops + 1
  /\ pc' = "idle"
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, trace, tokenGen,
                 rv, requests, visible, attached, phase, callbacks, retired>>

Paint ==
  /\ C!Paint /\ RC!Paint
  /\ UNCHANGED sv

Next ==
  \/ \E nextOp \in {"mount", "update", "unmount"}, nextVal \in (Values \cup {0}) : StartOp(nextOp, nextVal)
  \/ RenderCall1 \/ RenderCall2 \/ BeginCommit \/ Publish \/ Layout \/ Passive \/ StrictReplay \/ Complete \/ Paint

Spec == Init /\ [][Next]_vars

\* @ref LLP 0024#b4
PublicationEnabled ==
  /\ (pc \in {"replay-layout-clean", "replay-passive-clean", "replay-layout-setup", "replay-passive-setup"} =>
       ENABLED (StrictReplay /\ Next /\ pc' # pc))
  /\ (pc = "complete" => ENABLED (Complete /\ Next /\ pc' = "idle" /\ ops' = ops + 1))
  /\ (pc = "idle" /\ ops < MaxOps =>
       \A o \in (IF mounted THEN {"update", "unmount"} ELSE {"mount"}) :
         \A v \in (IF o = "unmount" THEN {0} ELSE Values) : ENABLED (StartOp(o, v) /\ Next /\ op' = o /\ val' = v /\ pc' = (IF o = "unmount" THEN "begin-commit" ELSE "render-1")))
  /\ (pc = "render-1" => ENABLED (RenderCall1 /\ Next /\ pc' # pc /\ Len(trace') = Len(trace) + 1))
  /\ (pc = "render-2" => ENABLED (RenderCall2 /\ Next /\ pc' = "begin-commit" /\ Len(trace') = Len(trace) + 1))
  /\ (pc = "begin-commit" => ENABLED (Next /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' \in {"idle", "passive"}))
  /\ (window = "passive" => ENABLED (Next /\ window' = "idle"))
  /\ (window \in {"idle", "passive"} /\ visible.id > painted =>
       ENABLED (Paint /\ Next /\ painted' = visible.id /\ UNCHANGED sv))

\* @ref LLP 0024#b4
StrictModeContractAgrees == SM!Allows(smObs)

\* @ref LLP 0024#b4
DoubleRenderAndReplayAddNoPublication ==
  [][(pc' # pc /\ pc \in {"render-2", "replay-layout-clean", "replay-passive-clean",
              "replay-layout-setup", "replay-passive-setup"}) =>
       UNCHANGED <<rv, rcv>>]_vars

AfterEffects == IF dev /\ strict /\ op = "mount" THEN "replay-layout-clean" ELSE "complete"
CompletedObservation ==
  SM!Event(dev, strict, op, val, LayoutList(op, prevVal, val, hasLayout),
           PassiveList(op, prevVal, val, hasPassive), trace, SM!NoWindow)

ExpectedCleanup(entries) ==
  [i \in DOMAIN entries |-> <<"cleanup", entries[i][2]>>]

TraceDelta ==
  LET event == CompletedObservation
  IN CASE pc \in {"render-1", "render-2"} -> <<<<"render", val>>>>
       [] pc = "publish" -> SelectSeq(event.layout, LAMBDA item : item[1] = "cleanup")
                              \o <<<<"publish", event.value>>>>
       [] pc = "layout" -> SelectSeq(event.layout, LAMBDA item : item[1] = "setup")
       [] pc = "passive" -> event.passive
       [] pc = "replay-layout-clean" -> ExpectedCleanup(event.layout)
       [] pc = "replay-passive-clean" -> ExpectedCleanup(event.passive)
       [] pc = "replay-layout-setup" -> event.layout
       [] pc = "replay-passive-setup" -> event.passive
       [] OTHER -> <<>>

OperationTurn ==
  /\ UNCHANGED <<dev, strict, hasLayout, hasPassive, painted>>
  /\ IF pc = "complete" THEN smObs' = CompletedObservation
     ELSE UNCHANGED smObs
  /\ trace' = (IF pc = "idle" THEN <<>> ELSE trace \o TraceDelta)
  /\ IF pc = "idle"
     THEN /\ prevVal' = val
          /\ requests' = Append(requests, [context |-> val', children |-> CompDesc(op')])
     ELSE UNCHANGED <<op, val, prevVal, requests>>
  /\ IF pc = "publish"
     THEN /\ mounted' = (op \in {"mount", "update"})
          /\ tokenGen' = tokenGen + (IF op = "mount" THEN 1 ELSE 0)
          /\ visible'.context = val /\ visible'.applied = DOMAIN requests
          /\ visible'.children = NextChildren(visible.children, op, tokenGen)
     ELSE UNCHANGED <<mounted, tokenGen>>
  /\ ops' = (IF pc = "complete" THEN 1 + ops ELSE ops)
  /\ CASE pc = "idle" ->
            /\ ops < MaxOps
            /\ op' \in (IF mounted THEN {"update", "unmount"} ELSE {"mount"})
            /\ val' \in (IF op' = "unmount" THEN {0} ELSE Values)
            /\ pc' = (IF op' = "unmount" THEN "begin-commit" ELSE "render-1")
       [] pc = "render-1" -> pc' = (IF dev /\ strict THEN "render-2" ELSE "begin-commit")
       [] pc = "render-2" -> pc' = "begin-commit"
       [] pc = "begin-commit" ->
            /\ pc' = "publish" /\ window' = "mutation"
            /\ ticket'.id = visible.id + 1
            /\ ticket'.values = <<[op |-> op, val |-> val,
                                    mutClean |-> MutClean(op, hasLayout),
                                    laySetup |-> LaySetup(op, hasLayout),
                                    pasLog |-> PasLog(op, hasPassive)]>>
       [] pc = "publish" -> pc' = "layout"
       [] pc = "layout" -> pc' = (IF hasPassive THEN "passive" ELSE AfterEffects)
       [] pc = "passive" -> pc' = AfterEffects
       [] pc = "replay-layout-clean" -> pc' = "replay-passive-clean"
       [] pc = "replay-passive-clean" -> pc' = "replay-layout-setup"
       [] pc = "replay-layout-setup" -> pc' = "replay-passive-setup"
       [] pc = "replay-passive-setup" -> pc' = "complete"
       [] pc = "complete" -> pc' = "idle"
       [] OTHER -> FALSE

\* @ref LLP 0024#b4
RefinesRenderCommitAndReconciler ==
  /\ C!Init /\ RC!Init
  /\ [][ /\ (OperationTurn \/ (UNCHANGED sv /\ C!Paint /\ RC!Paint))
         /\ (C!Begin(ticket')
             \/ (window = "mutation" /\ C!Mutation(ticket.values[1].mutClean))
             \/ (window = "layout" /\ C!Layout(screen.values[1].laySetup, screen.values[1].pasLog # <<>>))
             \/ (window = "passive" /\ C!Passive(screen.values[1].pasLog))
             \/ C!Paint
             \/ UNCHANGED rv)
         /\ ((requests' # requests /\ RC!Request(requests'[Len(requests')]))
             \/ (visible' # visible /\ RC!Publication(visible', ticket.values[1].mutClean))
             \/ (phase = "layout" /\ RC!Layout(screen.values[1].laySetup, screen.values[1].pasLog # <<>>))
             \/ (phase = "passive" /\ RC!Passive(screen.values[1].pasLog))
             \/ RC!Paint
             \/ UNCHANGED rcv)
       ]_vars
====
