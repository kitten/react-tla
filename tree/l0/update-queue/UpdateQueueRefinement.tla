---- MODULE UpdateQueueRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js:1304, 1379–1457, 1566, 1631, 3724.
EXTENDS UpdateQueue

Call(u) == [id |-> u.id, kind |-> u.kind]
Adjustments(ids) == [i \in DOMAIN ids |-> [id |-> ids[i], kind |-> "append"]]
Project(items) ==
  [i \in DOMAIN items |-> LET u == items[i]
                          IN [id |-> u.id, call |-> Call(u), adjustments |-> Adjustments(u.adjustments),
                              classes |-> IF u.lane = "none" THEN {} ELSE {u.lane}]]
ApplyRequest(value, request) ==
  IF request.kind = "value" THEN <<request.id>>
  ELSE IF request.kind = "identity" THEN value ELSE Append(value, request.id)

Public == INSTANCE UpdateQueueContract WITH
  InitialValue <- <<>>, Apply <- ApplyRequest,
  requests <- Project(history), acknowledged <- shown, value <- screen

PublicStep ==
  \/ \E kind \in {"append", "identity", "value"}, requestClass \in {"sync", "deferred-1"} :
       Public!Submit([id |-> nextId, kind |-> kind], requestClass, {Adjustments(preparedAdjustments)})
  \/ Public!Publish(wipIncludedClasses, wipVisibleBelow, [i \in DOMAIN wipPhase |-> Call(wipPhase[i])])

\* @ref LLP 0010#b3 @source COMMENTED
RefinesPublicContract == Public!Behavior(PublicStep)
====
