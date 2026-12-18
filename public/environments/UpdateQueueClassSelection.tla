---- MODULE UpdateQueueClassSelection ----
\* Consumer class-selection relation over UpdateQueueContract with explicit
\* attempt reservation and entanglement premises under class-selection refinement.
\*
\* A stateless publication-time relation cannot both refine ConcurrentUpdates
\* and reject deferred-over-sync tampered frames because ConcurrentUpdates
\* selects classes at Prepare (attempt start) and consumes them at Commit
\* (Publish), while allowing a Sync dispatch in between.
\*
\* Entanglement premises owned by this relation (LaneSelection.tla and
\* ConcurrentUpdates.tla are left unmodified):
\*   P1: entangled \subseteq (Pending \cap DeferredClasses) \ rootChoice
\*   P2: rootChoice = {Sync} => entangled = {}
\*
\* Class-selection refinement covers PublishReserved only. Public Publish adds the consumer observation
\* preemption premise of LLP 0445 B2 for single-root interrupt replay.
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS InitialValue, Apply(_, _), DeferredClasses
VARIABLES requests, acknowledged, value, calculations, reserved

Sync == "sync"
ValidClasses == DeferredClasses # {} /\ Sync \notin DeferredClasses
ASSUME ValidClasses
Classes == {Sync} \cup DeferredClasses

Queue == INSTANCE UpdateQueueContract WITH InitialValue <- InitialValue, Apply <- Apply

OutstandingClasses ==
  UNION {requests[i].classes : i \in {j \in DOMAIN requests : requests[j].id \notin acknowledged}}

AdmissibleSelection(pending, rootChoice, entangled) ==
  /\ pending # {}
  /\ \/ /\ Sync \in pending /\ rootChoice = {Sync}
     \/ /\ Sync \notin pending /\ Cardinality(rootChoice) = 1 /\ rootChoice \subseteq pending
  /\ entangled \subseteq (pending \cap DeferredClasses) \ rootChoice
  /\ (rootChoice = {Sync} => entangled = {})

Init ==
  /\ ValidClasses
  /\ Queue!Init
  /\ reserved = {}

SubmitUrgent(request) ==
  /\ Queue!Submit(request, Sync, calculations)
  /\ UNCHANGED reserved

SubmitDeferred(request, requestClass) ==
  /\ requestClass \in DeferredClasses
  /\ Queue!Submit(request, requestClass, calculations)
  /\ UNCHANGED reserved

Calculate(adjustments) ==
  /\ Queue!Calculate(adjustments)
  /\ UNCHANGED reserved

AcknowledgeNoops(ids) ==
  /\ Queue!AcknowledgeNoops(ids)
  /\ UNCHANGED reserved

Reserve(rootChoice, entangled) ==
  /\ reserved = {}
  /\ AdmissibleSelection(OutstandingClasses, rootChoice, entangled)
  /\ reserved' = rootChoice \cup entangled
  /\ UNCHANGED <<requests, acknowledged, value, calculations>>

\* @ref LLP 0010#b9
ReserveAny ==
  \E rootChoice \in SUBSET Classes, entangled \in SUBSET Classes :
    Reserve(rootChoice, entangled)

Abort ==
  /\ reserved # {}
  /\ reserved' = {}
  /\ UNCHANGED <<requests, acknowledged, value, calculations>>

PublishReserved(boundary, adjustments) ==
  /\ reserved # {}
  /\ Queue!Publish(reserved, boundary, adjustments)
  /\ reserved' = {}

\* @ref LLP 0445#b2
Publish(boundary, adjustments) ==
  /\ (Sync \in OutstandingClasses => reserved = {Sync})
  /\ reserved \subseteq OutstandingClasses
  /\ \A i \in DOMAIN requests : Sync \in requests[i].classes => requests[i].id < boundary
  /\ PublishReserved(boundary, adjustments)

Quiescent ==
  /\ reserved = {}
  /\ \A i \in DOMAIN requests : requests[i].id \in acknowledged

Behavior(step) ==
  Init /\ [][step]_<<requests, acknowledged, value, calculations, reserved>>
====
