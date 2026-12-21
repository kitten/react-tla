---- MODULE LaneSelection ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js:177, 199, 720.
\* The lanes leaf chooses the root class. Entanglement is an explicit extra set.
EXTENDS Naturals, FiniteSets

CONSTANTS Sync, Deferred, DeferredClassCount
ASSUME /\ DeferredClassCount \in Nat \ {0}
       /\ Cardinality(Deferred) = DeferredClassCount
       /\ Sync \notin Deferred

Classes == {Sync} \cup Deferred

VARIABLES pending, selected

Init == pending = {} /\ selected = {}

Request(class) ==
  /\ class \in Classes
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
  pending # Deferred \/ (\A class \in Deferred : ENABLED (Select({class}, {}) /\ Next))

(* @ref LLP 0005#b4 @source DERIVED *)
SyncRendersBeforeDeferred ==
  /\ \A root \in SUBSET Classes, joined \in SUBSET Deferred :
       (IF Sync \in pending THEN root # {Sync}
        ELSE Cardinality(root) # 1 \/ ~ (root \subseteq pending)) =>
          ~ENABLED Select(root, joined)
  /\ ~ENABLED (Next /\
       ~(\/ (selected' = selected /\ \E lane \in Classes : pending' = pending \cup {lane})
         \/ (pending' = pending \ selected' /\
              IF Sync \in pending THEN Sync \in selected' /\ selected' \subseteq Classes
              ELSE selected' \subseteq Deferred /\ selected' \cap pending # {})))

(* @ref LLP 0005#b4 @source DERIVED *)
ConfiguredClassesCanBeRequested ==
  \A class \in Classes :
    ENABLED (Request(class) /\ Next /\ pending' = pending \cup {class} /\ UNCHANGED selected)

(* @ref LLP 0005#b4 @source DERIVED *)
PendingRootCanBeSelected ==
  LET eligible == IF Sync \in pending THEN {Sync} ELSE pending
  IN \A class \in eligible, joined \in SUBSET Deferred :
       LET batch == {class} \cup joined
       IN ENABLED (Select({class}, joined) /\ Next /\
                   pending' = pending \ batch /\ selected' = batch)

====
