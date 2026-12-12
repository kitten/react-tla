---- MODULE UpdateQueueThreeClass ----
EXTENDS UpdateQueue

Classes == {"sync", "deferred-1", "deferred-2"}

ThreeClassNext ==
  \/ \E requestClass \in Classes, kind \in {"append", "identity", "value"},
         eager \in BOOLEAN : enqueue(requestClass, kind, eager, 3)
  \/ \E includedClasses \in SUBSET Classes : beginRender(includedClasses)
  \/ renderPhase(3)
  \/ acknowledgeFinished
  \/ commit
  \/ discard

ThreeClassSpec == Init /\ [][ThreeClassNext]_vars

(* @ref LLP 0010#b2 @invariant INV-UPDATES @source DERIVED *)
ThreeClassUpdates ==
  /\ screenMatchesReference
  /\ convergesToInsertionOrder
  /\ requestsRemainAvailable
  /\ finishedNoopsStayDone
====
