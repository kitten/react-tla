---- MODULE UpdateQueueClassSelectionCheck ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS MaxCalls, DeferredClasses
ASSUME MaxCalls \in Nat /\ MaxCalls >= 2
VARIABLES requests, acknowledged, value, calculations, reserved, nextId

vars == <<requests, acknowledged, value, calculations, reserved, nextId>>

ApplyRequest(current, request) == Append(current, request.id)
Sel == INSTANCE UpdateQueueClassSelection WITH
  InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- DeferredClasses
ASSUME Sel!ValidClasses

Init ==
  /\ Sel!Init
  /\ nextId = 1

SubmitUrgent ==
  /\ nextId <= MaxCalls
  /\ Sel!SubmitUrgent([id |-> nextId])
  /\ nextId' = nextId + 1

SubmitDeferred ==
  /\ nextId <= MaxCalls
  /\ \E cls \in DeferredClasses : Sel!SubmitDeferred([id |-> nextId], cls)
  /\ nextId' = nextId + 1

ReserveStep ==
  /\ \E cls \in Sel!Classes, extra \in SUBSET DeferredClasses :
       Sel!Reserve({cls}, extra)
  /\ UNCHANGED nextId

AbortStep ==
  /\ Sel!Abort
  /\ UNCHANGED nextId

PublishStep ==
  /\ Sel!Publish(nextId, <<>>)
  /\ UNCHANGED nextId

Next == SubmitUrgent \/ SubmitDeferred \/ ReserveStep \/ AbortStep \/ PublishStep
Spec == Init /\ [][Next]_vars

\* @ref LLP 0010#b9 @source DERIVED
ReservedRespectsEntanglementPremise ==
  /\ nextId <= MaxCalls =>
       /\ ENABLED (SubmitUrgent /\ Next /\ requests'[nextId].classes = {Sel!Sync})
       /\ \A cls \in DeferredClasses :
            ENABLED (SubmitDeferred /\ Next /\ requests'[nextId].classes = {cls})
  /\ reserved = {} =>
       LET live == Sel!OutstandingClasses
           choices == IF Sel!Sync \in live THEN {{Sel!Sync}} ELSE (SUBSET live) \ {{}}
       IN \A group \in choices :
            ENABLED (ReserveStep /\ Next /\ reserved' = group)
  /\ reserved # {} /\ reserved \subseteq Sel!OutstandingClasses =>
       /\ ENABLED (AbortStep /\ Next /\ reserved' = {} /\ UNCHANGED <<requests, acknowledged, value>>)
       /\ (Sel!Sync \notin Sel!OutstandingClasses \/ reserved = {Sel!Sync}) =>
            ENABLED (PublishStep /\ Next /\ reserved' = {} /\ acknowledged' # acknowledged)
  /\ reserved \subseteq Sel!Classes
  /\ (Sel!Sync \in reserved => reserved = {Sel!Sync})

\* @ref LLP 0010#b9 @source DERIVED
ReservationMatchesPending ==
  [][reserved = {} /\ reserved' # {} =>
       /\ reserved' \subseteq Sel!OutstandingClasses
       /\ (Sel!Sync \in Sel!OutstandingClasses => reserved' = {Sel!Sync})]_vars
====
