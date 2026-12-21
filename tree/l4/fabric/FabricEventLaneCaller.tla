---- MODULE FabricEventLaneCaller ----
EXTENDS FabricEvents
CONSTANTS Sync, Deferred, DeferredClassCount
VARIABLES pending, selected, position
CallerVars == <<vars, pending, selected, position>>
Lane == INSTANCE LaneSelection

CallerInit == Init /\ Lane!Init /\ position = 0

Admit(request) ==
  IF request = "none" THEN UNCHANGED <<pending, selected>> ELSE Lane!Request(request)

PassRequest == Service /\ Admit(update')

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
ServiceAvailable ==
  /\ (CallerInit => position = 0 /\ Init /\ Lane!Init)
  /\ ENABLED Admit("none")
  /\ ~ENABLED (Admit("none") /\ (pending' # pending \/ selected' # selected))
  /\ position \in 0..4
  /\ (ENABLED Advance) = (position < 4)
  /\ ~ENABLED (Advance /\ position' # 1 + position)
  /\ LET input == [category |-> "discrete", payload |-> "value", target |-> TRUE, override |-> "none"]
         idle == [input EXCEPT !.category = "idle"]
     IN /\ queue = CASE position = 1 -> <<input>>
                     [] position = 2 -> <<input, idle>>
                     [] position = 3 -> <<idle>>
                     [] OTHER -> <<>>
        /\ last = (IF position < 3 THEN Empty ELSE IF position = 3 THEN input ELSE idle)
        /\ accepted = (IF position < 2 THEN position ELSE 2)
        /\ update = (IF position < 3 THEN "none" ELSE IF position = 3 THEN "sync" ELSE "idle")
        /\ ~active /\ binding = "default" /\ selected = {}
        /\ pending = (IF position < 3 THEN {} ELSE IF position = 3 THEN {"sync"} ELSE {"sync", "idle"})

====
