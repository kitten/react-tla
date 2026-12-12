---- MODULE UpdateQueueRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js:1304, 1379–1457, 1566, 1631, 3724.
EXTENDS UpdateQueue
CONSTANT MaxCalls
ASSUME MaxCalls \in Nat /\ MaxCalls >= 1

Call(u) == [id |-> u.id, kind |-> u.kind]
Adjustments(ids) == [i \in DOMAIN ids |-> [id |-> ids[i], kind |-> "append"]]
Project(items) ==
  [i \in DOMAIN items |-> LET u == items[i]
                          IN [id |-> u.id, call |-> Call(u), adjustments |-> Adjustments(u.adjustments),
                              classes |-> IF u.lane = "none" THEN {} ELSE {u.lane}]]
ApplyRequest(value, request) ==
  IF request.kind = "value" THEN <<request.id>>
  ELSE IF request.kind = "identity" THEN value ELSE Append(value, request.id)

PublicCalculations == {Adjustments(ids) : ids \in calculations}

Public == INSTANCE UpdateQueueContract WITH
  InitialValue <- <<>>, Apply <- ApplyRequest,
  requests <- Project(history), acknowledged <- shown, value <- screen,
  calculations <- PublicCalculations

PublicSubmission(kind, requestClass) ==
  /\ nextId \in 1..MaxCalls
  /\ Public!Submit([id |-> nextId, kind |-> kind], requestClass, PublicCalculations)

PublicCalculation == Public!Calculate(Adjustments(preparedAdjustments'))

PublicPublication ==
  Public!Publish(wipIncludedClasses, wipVisibleBelow, [i \in DOMAIN wipPhase |-> Call(wipPhase[i])])

PublicAcknowledge ==
  LET ids == { history[i].id : i \in { j \in DOMAIN history :
       history[j].id \in (finishedNoops \ shown) /\ history[j].kind = "identity" } }
  IN /\ ids # {}
     /\ Public!AcknowledgeNoops(ids)

PublicStep ==
  \/ \E kind \in {"append", "identity", "value"}, requestClass \in {"sync", "deferred-1"} :
       PublicSubmission(kind, requestClass)
  \/ PublicCalculation
  \/ PublicPublication
  \/ PublicAcknowledge

\* @ref LLP 0010#b3 @ref LLP 0010#b6 @source COMMENTED
RefinesPublicContract == Public!Init /\ [][PublicStep]_<<Project(history), shown, screen, PublicCalculations>>
====
