---- MODULE LaneSelection ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js:177, 199, 720.
\* The lanes leaf chooses the root class. Entanglement is an explicit extra set.
EXTENDS FiniteSets

Classes == {"sync", "d1", "d2"}
Sync == "sync"
Deferred == Classes \ {Sync}

VARIABLES pending, selected

Init == pending = {} /\ selected = {}

Request(class) ==
  /\ pending' = pending \cup {class}
  /\ UNCHANGED selected

\* rootChoice is the next render class. entangled may add classes the work
\* loop has already joined; this module does not decide that policy.
Select(rootChoice, entangled) ==
  /\ rootChoice \subseteq pending
  /\ \/ /\ Sync \in pending /\ rootChoice = {Sync}
     \/ /\ Sync \notin pending /\ Cardinality(rootChoice) = 1 /\ rootChoice \subseteq pending
  /\ entangled \subseteq Deferred
  /\ selected' = rootChoice \cup entangled
  /\ pending' = pending \ (rootChoice \cup entangled)

Next ==
  \/ \E class \in Classes : Request(class)
  \/ \E rootChoice \in SUBSET Classes, entangled \in SUBSET Deferred :
       Select(rootChoice, entangled)

(* @ref LLP 0005#b4 @source DERIVED *)
LaterDeferredRemainsEligible ==
  pending # {"d1", "d2"} \/ ENABLED Select({"d2"}, {})

(* @ref LLP 0005#b4 @source DERIVED *)
SyncRendersBeforeDeferred ==
  Sync \notin pending \/ ~ENABLED Select({"d1"}, {})

====
