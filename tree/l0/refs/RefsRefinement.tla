---- MODULE RefsRefinement ----
\* One ref implements RefsContract. owed is 1 exactly while a cleanup is still armed.
EXTENDS Refs

Owed == IF cleanup THEN 1 ELSE 0
CurrentInstance == IF attached THEN "instance" ELSE "clear"
C == INSTANCE RefsContract WITH
  Instances <- {"instance"}, Handles <- {"h1", "h2"}, InitialHandle <- "h1",
  currentInstance <- CurrentInstance, mode <- kind, owed <- Owed

\* @ref LLP 0017#b6 @source DERIVED
RefinesRefsContract == C!Init /\ [][C!Next]_C!vars
====
