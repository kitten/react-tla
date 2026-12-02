---- MODULE RefsRefinement ----
\* One ref implements RefsContract. owed is 1 exactly while a cleanup is still armed.
EXTENDS Refs

Owed == IF cleanup THEN 1 ELSE 0
C == INSTANCE RefsContract WITH mode <- kind, owed <- Owed

\* @ref LLP 0017#b6 @source DERIVED
RefinesRefsContract == C!Init /\ [][C!Next]_C!vars
====
