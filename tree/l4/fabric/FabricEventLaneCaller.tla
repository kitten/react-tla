---- MODULE FabricEventLaneCaller ----
EXTENDS FabricEvents
CONSTANTS Sync, Deferred, DeferredClassCount, ExplorerBudget
VARIABLES pending, selected, probes
CallerVars == <<vars, pending, selected, probes>>
Lane == INSTANCE LaneSelection

CallerInit == Init /\ Lane!Init /\ probes = ExplorerBudget

PassRequest ==
  /\ Service
  /\ IF update' = "none" THEN UNCHANGED <<pending, selected>> ELSE Lane!Request(update')
  /\ UNCHANGED probes

CallerNext ==
  \/ PassRequest
  \/ /\ \E event \in Requests : Enqueue(event)
     /\ UNCHANGED <<pending, selected, probes>>
  \/ /\ probes > 0
     /\ probes' = probes - 1
     /\ UNCHANGED <<vars, pending, selected>>

CallerSpec == CallerInit /\ [][CallerNext]_CallerVars

\* @ref LLP 0304#b3
RequestAdmission == [][IsService =>
  pending' = IF update' = "none" THEN pending ELSE pending \cup {update'}
]_CallerVars

\* @ref LLP 0304#b3
ServiceAvailable == Len(queue) > 0 => ENABLED PassRequest

====
