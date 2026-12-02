---- MODULE LanesRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js:177, 199, 243.
\* The algorithm's pending and selected classes are a LaneSelection behavior.
EXTENDS Lanes

Contract == INSTANCE LaneSelection
  WITH Sync <- "sync", Deferred <- {"d1", "d2"}, DeferredClassCount <- 2,
       pending <- pending, selected <- selected

(* @ref LLP 0011#b9 @source DERIVED *)
RefinesLaneSelection ==
  Contract!Init /\ [][Contract!Next]_<<pending, selected>>

====
