---- MODULE ConcurrentUpdatesClassSelectionRefinement ----
\* Checks that L1 ConcurrentUpdates refines L0 UpdateQueueClassSelection
\* without modifying ConcurrentUpdates.tla or LaneSelection.tla (Q76 item 4.2).
EXTENDS ConcurrentUpdates

Reserved == IF Idle THEN {} ELSE selected

ClassSel == INSTANCE UpdateQueueClassSelection WITH
  InitialValue <- InitialValue,
  Apply <- Apply,
  DeferredClasses <- DeferredClasses,
  requests <- requests,
  acknowledged <- acknowledged,
  value <- value,
  calculations <- calculations,
  reserved <- Reserved

ClassSelStep ==
  \/ ClassSel!SubmitUrgent([id |-> Len(submitted) + 1, lane |-> Sync])
  \/ \E cls \in DeferredClasses :
       ClassSel!SubmitDeferred([id |-> Len(submitted) + 1, lane |-> cls], cls)
  \/ ClassSel!Reserve({renderClass'}, selected' \ {renderClass'})
  \/ ClassSel!Abort
  \/ ClassSel!Publish(cut, <<>>)

\* @ref LLP 0010#b9 @source DERIVED
RefinesClassSelection ==
  ClassSel!Behavior(ClassSelStep)
====
