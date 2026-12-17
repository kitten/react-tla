---- MODULE UpdateQueueEnvironment ----
\* Standard React scheduling environment for UpdateQueueContract.
\* Urgent requests share Sync (Q28); deferred requests use DeferredClasses (R-008).
EXTENDS Naturals, Sequences
CONSTANTS InitialValue, Apply(_, _), DeferredClasses
VARIABLES requests, acknowledged, value, calculations

Sync == "sync"
ValidClasses == DeferredClasses # {} /\ Sync \notin DeferredClasses
ASSUME ValidClasses
Classes == {Sync} \cup DeferredClasses

Queue == INSTANCE UpdateQueueContract WITH InitialValue <- InitialValue, Apply <- Apply

Init == ValidClasses /\ Queue!Init

SubmitUrgent(request) ==
  Queue!Submit(request, Sync, calculations)

SubmitDeferred(request, requestClass) ==
  /\ requestClass \in DeferredClasses
  /\ Queue!Submit(request, requestClass, calculations)

Calculate(adjustments) ==
  Queue!Calculate(adjustments)

Publish(includedClasses, boundary, adjustments) ==
  /\ includedClasses \subseteq Classes
  /\ includedClasses # {}
  /\ Queue!Publish(includedClasses, boundary, adjustments)

\* @ref LLP 0010#b7
PublishAny(boundary, adjustments) ==
  \E includedClasses \in (SUBSET Classes) \ {{}} :
    Publish(includedClasses, boundary, adjustments)

AcknowledgeNoops(ids) ==
  Queue!AcknowledgeNoops(ids)

Drain(boundary, adjustments) ==
  Publish(Classes, boundary, adjustments)

Quiescent ==
  \A i \in DOMAIN requests : requests[i].id \in acknowledged

Behavior(step) == Queue!Behavior(step)
====
