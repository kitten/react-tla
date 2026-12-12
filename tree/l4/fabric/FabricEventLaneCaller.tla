---- MODULE FabricEventLaneCaller ----
EXTENDS FabricEvents
CONSTANTS Sync, Deferred, DeferredClassCount
VARIABLES pending, selected, position
CallerVars == <<vars, pending, selected, position>>
Lane == INSTANCE LaneSelection

CallerInit == Init /\ Lane!Init /\ position = 0

PassRequest ==
  /\ Service
  /\ IF update' = "none" THEN UNCHANGED <<pending, selected>> ELSE Lane!Request(update')

Event(category) == [category |-> category, payload |-> "value",
                    target |-> TRUE, override |-> "none"]

Advance ==
  /\ position < 4
  /\ CASE position = 0 -> EnqueueInput(Event("discrete")) /\ UNCHANGED <<pending, selected>>
       [] position = 1 -> EnqueueInput(Event("idle")) /\ UNCHANGED <<pending, selected>>
       [] OTHER -> PassRequest
  /\ position' = position + 1

CallerSpec == CallerInit /\ [][Advance]_CallerVars

\* @ref LLP 0304#b3
RequestAdmission == [][IsService =>
  pending' = IF update' = "none" THEN pending ELSE pending \cup {update'}
]_CallerVars

\* @ref LLP 0304#b3
ServiceAvailable == position < 4 => ENABLED Advance

====
