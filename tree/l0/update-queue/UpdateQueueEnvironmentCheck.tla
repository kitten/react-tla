---- MODULE UpdateQueueEnvironmentCheck ----
EXTENDS Naturals, Sequences
CONSTANTS MaxCalls, DeferredClasses
ASSUME MaxCalls \in Nat /\ MaxCalls >= 2
VARIABLES requests, acknowledged, value, calculations, nextId, urgentIds, sawSyncOvertake

ApplyRequest(current, request) == Append(current, request.id)
Env == INSTANCE UpdateQueueEnvironment WITH
  InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- DeferredClasses
ASSUME Env!ValidClasses

Init ==
  /\ Env!Init
  /\ nextId = 1
  /\ urgentIds = {}
  /\ sawSyncOvertake = FALSE

SubmitUrgent ==
  /\ nextId <= MaxCalls
  /\ Env!SubmitUrgent([id |-> nextId])
  /\ nextId' = nextId + 1
  /\ urgentIds' = urgentIds \cup {nextId}
  /\ UNCHANGED sawSyncOvertake

SubmitDeferred ==
  /\ nextId <= MaxCalls
  /\ \E cls \in DeferredClasses : Env!SubmitDeferred([id |-> nextId], cls)
  /\ nextId' = nextId + 1
  /\ UNCHANGED <<urgentIds, sawSyncOvertake>>

PublishStep ==
  /\ Len(requests) > 0
  /\ \E included \in ((SUBSET Env!Classes) \ {{}}) :
       /\ Env!Publish(included, nextId, <<>>)
       /\ sawSyncOvertake' = (sawSyncOvertake \/
            (/\ included = {Env!Sync}
             /\ \E i \in DOMAIN requests :
                  requests[i].id \in urgentIds /\ requests[i].id \in acknowledged'
             /\ \E j \in DOMAIN requests :
                  requests[j].id \notin urgentIds /\ requests[j].id \notin acknowledged'))
  /\ UNCHANGED <<nextId, urgentIds>>

DrainStep ==
  /\ Len(requests) > 0
  /\ ~Env!Quiescent
  /\ Env!Drain(nextId, <<>>)
  /\ UNCHANGED <<nextId, urgentIds, sawSyncOvertake>>

Next == SubmitUrgent \/ SubmitDeferred \/ PublishStep \/ DrainStep

ExpectedOrder == [i \in DOMAIN requests |-> requests[i].id]

\* @ref LLP 0010#b7 @source DERIVED
UrgentSharesSync ==
  \A i \in DOMAIN requests :
    /\ requests[i].classes \subseteq Env!Classes
    /\ (requests[i].id \in urgentIds => requests[i].classes = {Env!Sync})
    /\ (requests[i].id \notin urgentIds => requests[i].classes \subseteq DeferredClasses)

\* @ref LLP 0010#b7 @source DERIVED
QuiescentMatchesSubmissionOrder ==
  Env!Quiescent => value = ExpectedOrder
====
