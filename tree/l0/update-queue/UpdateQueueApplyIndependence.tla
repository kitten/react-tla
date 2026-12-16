---- MODULE UpdateQueueApplyIndependence ----
\* Checks Apply independence directly on React's update-queue algorithm
\* (skip/rebase, "none" lane cloning, eager caching, identity no-op retirement,
\* discard, and commit) parameterized by InitialValue and Apply(_, _).
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS InitialValue, Apply(_, _), MaxCalls, Classes
ASSUME MaxCalls \in Nat /\ MaxCalls >= 1

VARIABLES nextId, pending, curBaseState, curBaseQueue, rendering,
          wipBaseState, wipBaseQueue, wipState, markedSkipped, wipApplied,
          wipIncludedClasses, wipVisibleBelow, screen, lastRenderedState,
          history, shown, publication, finishedNoops

vars == <<nextId, pending, curBaseState, curBaseQueue, rendering,
          wipBaseState, wipBaseQueue, wipState, markedSkipped, wipApplied,
          wipIncludedClasses, wipVisibleBelow, screen, lastRenderedState,
          history, shown, publication, finishedNoops>>

\* Non-commutative, non-injective integer reducer (primary profile).
ApplyMod5(state, request) ==
  IF request.kind = "value" THEN request.id % 5
  ELSE IF request.kind = "identity" THEN state
  ELSE (state * 2 + request.id) % 5

\* Non-commutative, non-injective pair reducer (alternate profile).
InitialPair == <<0, 0>>
ApplyPairMod3(state, request) ==
  IF request.kind = "value" THEN <<request.id % 3, 0>>
  ELSE IF request.kind = "identity" THEN state
  ELSE <<state[2], (state[1] + request.id) % 3>>

Call(u) == [id |-> u.id, kind |-> u.kind]
Included(lane, lanes) == lane = "none" \/ lane \in lanes

RECURSIVE Replay(_, _, _, _)
Replay(queue, idx, lanes, pass) ==
  IF idx > Len(queue) THEN pass
  ELSE LET u == queue[idx]
       IN IF ~Included(u.lane, lanes)
          THEN Replay(queue, idx + 1, lanes, [
                 state |-> pass.state,
                 baseState |-> IF Len(pass.baseQueue) = 0 THEN pass.state ELSE pass.baseState,
                 baseQueue |-> Append(pass.baseQueue, u),
                 applied |-> pass.applied
               ])
          ELSE Replay(queue, idx + 1, lanes, [
                 state |-> IF u.eager THEN u.eagerState ELSE Apply(pass.state, Call(u)),
                 baseState |-> pass.baseState,
                 baseQueue |-> IF Len(pass.baseQueue) = 0 THEN pass.baseQueue
                               ELSE Append(pass.baseQueue, [u EXCEPT !.lane = "none"]),
                 applied |-> pass.applied \cup {u.id}
               ])

Init ==
  /\ nextId = 1
  /\ pending = <<>>
  /\ curBaseState = InitialValue
  /\ curBaseQueue = <<>>
  /\ rendering = FALSE
  /\ wipBaseState = InitialValue
  /\ wipBaseQueue = <<>>
  /\ wipState = InitialValue
  /\ markedSkipped = {}
  /\ wipApplied = {}
  /\ wipIncludedClasses = {}
  /\ wipVisibleBelow = 1
  /\ screen = InitialValue
  /\ lastRenderedState = InitialValue
  /\ history = <<>>
  /\ shown = {}
  /\ publication = <<>>
  /\ finishedNoops = {}

Enqueue(lane, kind, eager) ==
  /\ nextId <= MaxCalls
  /\ LET queued == curBaseQueue \o pending
     IN ~(eager /\ (markedSkipped # {} \/
           \E i \in DOMAIN queued : ~queued[i].eager \/ queued[i].kind # "identity"))
  /\ LET req == [id |-> nextId, lane |-> lane, kind |-> kind]
         entry == [id |-> nextId, lane |-> lane, kind |-> kind, eager |-> eager,
                   eagerState |-> IF eager THEN Apply(lastRenderedState, Call(req)) ELSE InitialValue]
     IN /\ nextId' = nextId + 1
        /\ pending' = Append(pending, entry)
        /\ history' = Append(history, req)
        /\ UNCHANGED <<curBaseState, curBaseQueue, rendering, wipBaseState, wipBaseQueue,
                       wipState, markedSkipped, wipApplied, wipIncludedClasses, wipVisibleBelow,
                       screen, lastRenderedState, shown, publication, finishedNoops>>

BeginRender(lanes) ==
  /\ ~rendering
  /\ lanes \subseteq Classes
  /\ lanes # {}
  /\ LET queue == curBaseQueue \o pending
         pass == Replay(queue, 1, lanes, [
                   state |-> curBaseState,
                   baseState |-> curBaseState,
                   baseQueue |-> <<>>,
                   applied |-> {}
                 ])
         skippedIds == {pass.baseQueue[i].id : i \in {j \in DOMAIN pass.baseQueue : pass.baseQueue[j].lane # "none"}}
         appliedNoop == Len(queue) > 0
                        /\ (\A i \in DOMAIN queue : Included(queue[i].lane, lanes) /\ queue[i].kind = "identity")
                        /\ pass.state = curBaseState
         finished == IF appliedNoop THEN {queue[i].id : i \in DOMAIN queue} ELSE {}
     IN /\ pending' = <<>>
        /\ curBaseQueue' = IF appliedNoop THEN <<>> ELSE queue
        /\ rendering' = TRUE
        /\ wipBaseState' = IF Len(pass.baseQueue) = 0 THEN pass.state ELSE pass.baseState
        /\ wipBaseQueue' = pass.baseQueue
        /\ wipState' = pass.state
        /\ lastRenderedState' = IF Len(queue) > 0 THEN pass.state ELSE lastRenderedState
        /\ markedSkipped' = (markedSkipped \cup skippedIds) \ finished
        /\ finishedNoops' = finishedNoops \cup finished
        /\ wipApplied' = pass.applied
        /\ wipIncludedClasses' = lanes
        /\ wipVisibleBelow' = nextId
        /\ UNCHANGED <<nextId, curBaseState, screen, history, shown, publication>>

AcknowledgeFinished ==
  LET ids == {history[i].id : i \in {j \in DOMAIN history :
                history[j].id \in (finishedNoops \ shown) /\ history[j].kind = "identity"}}
  IN /\ ids # {}
     /\ shown' = shown \cup ids
     /\ UNCHANGED <<nextId, pending, curBaseState, curBaseQueue, rendering, wipBaseState,
                    wipBaseQueue, wipState, markedSkipped, wipApplied, wipIncludedClasses,
                    wipVisibleBelow, screen, lastRenderedState, history, publication, finishedNoops>>

Visible(req) ==
  req.id < wipVisibleBelow /\ (req.id \in shown \/ Included(req.lane, wipIncludedClasses))

Commit ==
  /\ rendering
  /\ ~(\E i \in DOMAIN history : history[i].id \in (finishedNoops \ shown))
  /\ LET selected == SelectSeq(history, Visible)
         retireIds == {history[i].id : i \in {j \in DOMAIN history :
                         history[j].id \in finishedNoops /\ Included(history[j].lane, wipIncludedClasses)}}
     IN /\ curBaseState' = wipBaseState
        /\ curBaseQueue' = wipBaseQueue
        /\ rendering' = FALSE
        /\ markedSkipped' = markedSkipped \ wipApplied
        /\ screen' = wipState
        /\ shown' = shown \cup wipApplied \cup retireIds
        /\ publication' = selected
        /\ UNCHANGED <<nextId, pending, wipBaseState, wipBaseQueue, wipState, wipApplied,
                       wipIncludedClasses, wipVisibleBelow, lastRenderedState, history, finishedNoops>>

Discard ==
  /\ rendering
  /\ rendering' = FALSE
  /\ UNCHANGED <<nextId, pending, curBaseState, curBaseQueue, wipBaseState, wipBaseQueue,
                 wipState, markedSkipped, wipApplied, wipIncludedClasses, wipVisibleBelow,
                 screen, lastRenderedState, history, shown, publication, finishedNoops>>

Next ==
  \/ \E lane \in Classes, kind \in {"append", "identity", "value"}, eager \in BOOLEAN :
       Enqueue(lane, kind, eager)
  \/ \E lanes \in ((SUBSET Classes) \ {{}}) : BeginRender(lanes)
  \/ AcknowledgeFinished
  \/ Commit
  \/ Discard

Spec == Init /\ [][Next]_vars

Project(items) ==
  [i \in DOMAIN items |-> [id |-> items[i].id, call |-> Call(items[i]),
                           adjustments |-> <<>>, classes |-> {items[i].lane}]]

Public == INSTANCE UpdateQueueContract WITH
  InitialValue <- InitialValue, Apply <- Apply,
  requests <- Project(history), acknowledged <- shown, value <- screen,
  calculations <- {}

PublicStep ==
  \/ \E kind \in {"append", "identity", "value"}, lane \in Classes :
       nextId \in 1..MaxCalls /\ Public!Submit([id |-> nextId, kind |-> kind], lane, {})
  \/ Public!Publish(wipIncludedClasses, wipVisibleBelow, <<>>)
  \/ LET ids == {history[i].id : i \in {j \in DOMAIN history :
                   history[j].id \in (finishedNoops \ shown) /\ history[j].kind = "identity"}}
     IN ids # {} /\ Public!AcknowledgeNoops(ids)

\* @ref LLP 0010#b8 @source DERIVED
ScreenMatchesApplyFold ==
  /\ screen = Public!Result(Public!Effects(Project(publication)))
  /\ (~rendering /\ pending = <<>> /\ curBaseQueue = <<>> =>
       screen = Public!Result(Public!Effects(Project(history))))

\* @ref LLP 0010#b8 @source DERIVED
RefinesContractWithApply ==
  Public!Init /\ [][PublicStep]_<<Project(history), shown, screen, {}>>
====
