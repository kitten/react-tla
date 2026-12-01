---- MODULE UpdateQueueRefinement ----
EXTENDS UpdateQueue

Project(items) == [i \in DOMAIN items |-> [id |-> items[i].id, kind |-> items[i].kind]]
ApplyRequest(value, request) ==
  IF request.kind = "identity" THEN value ELSE Append(value, request.id)

Public == INSTANCE UpdateQueueContract WITH
  InitialValue <- <<>>, Apply <- ApplyRequest,
  requests <- Project(history), acknowledged <- shown, value <- screen

PublicStep ==
  \/ \E kind \in {"append", "identity"} : Public!Submit([id |-> nextId, kind |-> kind])
  \/ Public!Publish(Public!Ids(Project(SelectSeq(history,
       LAMBDA u: visible(u, wipVisibleBelow, shown, wipLanes)))),
       wipVisibleBelow, Project(wipPhase))

\* @ref LLP 0010#b3 @source COMMENTED
RefinesPublicContract == Public!Behavior(PublicStep)
====
