---- MODULE FabricEvents ----
\* See react-native.sha and react.sha for the source pins.
\* Native EventQueueProcessor.cpp and UIManagerBinding.cpp, ReactFiberConfigFabric.js.
EXTENDS FabricEventContract, Sequences, Naturals

CONSTANTS Fixed, MaxEvents, Categories, Payloads, Overrides
VARIABLES queue, accepted, active, last, binding, update
vars == <<queue, accepted, active, last, binding, update>>
Requests == [category : Categories, payload : Payloads, target : BOOLEAN, override : Overrides]
Empty == [category |-> "none", payload |-> "missing", target |-> FALSE, override |-> "none"]

Init ==
  /\ queue = <<>>
  /\ accepted = 0
  /\ active = FALSE
  /\ last = Empty
  /\ binding = "default"
  /\ update = "none"

EnqueueInput(event) ==
  /\ accepted' = accepted + 1
  /\ queue' = Append(queue, event)
  /\ UNCHANGED <<active, last, binding, update>>

Enqueue(event) == accepted < MaxEvents /\ EnqueueInput(event)

Service ==
  /\ Len(queue) > 0
  /\ last' = Head(queue)
  /\ queue' = Tail(queue)
  /\ active' = Continues(Fixed, active, last'.category, last'.payload # "missing")
  /\ LET native == NativePriority(Fixed, active, last'.category)
     IN /\ update' = IF last'.payload = "value" /\ last'.target
                        THEN ResolvePriority(native, last'.override)
                        ELSE "none"
        /\ binding' = "default"
  /\ UNCHANGED accepted

Next == Service \/ \E event \in Requests : Enqueue(event)
Spec == Init /\ [][Next]_vars

IsService == Len(queue') < Len(queue)

\* @ref LLP 0304#b1
PriorityUpdate == [][(IsService /\ last'.payload = "value" /\ last'.target) =>
    update' = IF last'.override # "none" THEN last'.override
      ELSE CASE last'.category \in {"discrete", "end"} -> "sync"
             [] last'.category = "start" -> IF ~Fixed /\ active THEN "default" ELSE "sync"
             [] last'.category = "continuous" -> IF Fixed THEN "continuous" ELSE "default"
             [] Fixed /\ last'.category = "idle" -> "idle"
             [] Fixed -> IF active THEN "continuous" ELSE "default"
             [] OTHER -> IF active THEN "default" ELSE "sync"
]_vars

\* @ref LLP 0304#b2
GestureScope == [][IsService => active' =
  IF last'.category = "end" THEN FALSE
  ELSE active \/ (last'.category = "start" /\ (Fixed \/ last'.payload # "missing"))
]_vars

\* @ref LLP 0305#b1
DispatchOrder == [][
  IF IsService
  THEN last' = queue[1] /\ queue' = Tail(queue) /\ UNCHANGED accepted
  ELSE /\ accepted < MaxEvents /\ accepted' = accepted + 1
       /\ UNCHANGED <<active, last, binding, update>>
       /\ Len(queue') = Len(queue) + 1
       /\ SubSeq(queue', 1, Len(queue)) = queue
       /\ queue'[Len(queue')] \in [category : Categories, payload : Payloads, target : BOOLEAN, override : Overrides]
]_vars

\* @ref LLP 0305#b1
EventAvailability ==
  /\ (Init => accepted = 0 /\ queue = <<>>)
  /\ accepted \in 0..MaxEvents /\ Len(queue) <= accepted
  /\ (accepted = 0 => ~active /\ last = Empty /\ binding = "default" /\ update = "none")
  /\ (ENABLED (Next /\ IsService)) = (Len(queue) > 0)
  /\ (accepted < MaxEvents =>
       \A e \in [category : Categories, payload : Payloads, target : BOOLEAN, override : Overrides] :
         /\ ENABLED (Next /\ queue' = Append(queue, e))
         /\ ~ENABLED (Enqueue(e) /\ queue' # Append(queue, e)))

\* @ref LLP 0305#b2
DispatchWindow == [][IsService =>
  /\ binding' = "default"
  /\ (update' # "none") = (last'.payload = "value" /\ last'.target)
]_vars

====
