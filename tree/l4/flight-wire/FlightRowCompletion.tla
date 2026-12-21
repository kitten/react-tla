---- MODULE FlightRowCompletion ----
EXTENDS Naturals, Sequences, FlightRowReady
CONSTANTS Width, Budget, Fault

\* @ref LLP 0100#b1
Rows == {"bytes", "text", "entries", "root", "item"}
Deps == [r \in Rows |->
  CASE r = "entries" -> {"bytes", "text"}
    [] r = "root" -> {"entries", "bytes"}
    [] OTHER -> {}]
Alloc == [r \in Rows |-> CASE r = "text" -> "scalar"
  [] OTHER -> r]
Length(r) == CASE r = "bytes" -> Width + 1
                [] r = "text" \/ r = "item" -> 3
                [] OTHER -> 2
Plans == {<<"bytes","text","entries","root","item">>,
           <<"root","text","bytes","entries","item">>}
RECURSIVE Offset(_, _)
Offset(plan, i) == IF i = 1 THEN 0
                   ELSE Offset(plan, i-1) + Length(plan[i-1])
Last(plan, i) == Offset(plan,i) + Length(plan[i])
Boundary(plan, i) ==
  Last(plan,i) + IF plan[i] = "bytes" /\ Width = 0 THEN 1 ELSE 0
Total(plan) == Last(plan,Len(plan))
Closed(plan, n) ==
  {plan[i] : i \in {j \in 1..Len(plan) : Boundary(plan,j) <= n}}

Make(r, values) ==
  CASE r = "entries" -> <<Alloc[r], values["bytes"], values["text"]>>
    [] r = "root" -> <<Alloc[r], values["entries"], values["bytes"]>>
    [] OTHER -> <<Alloc[r], r, Length(r)-1>>
RECURSIVE Normal(_)
Normal(r) ==
  CASE r = "root" -> <<Alloc[r], Normal("entries"), Normal("bytes")>>
    [] r = "entries" -> <<Alloc[r], Normal("bytes"), Normal("text")>>
    [] OTHER -> <<Alloc[r], r, Length(r)-1>>

VARIABLES plan, cursor, complete, view, ended, demanded, seen
vars == <<plan,cursor,complete,view,ended,demanded,seen>>
Init ==
  /\ plan \in Plans
  /\ cursor = 0 /\ complete = {} /\ view = EmptyView(Rows)
  /\ ended = FALSE /\ demanded = FALSE /\ seen = FALSE

\* Advance a complete transport slice. Thresholds model dispatch, not
\* individual header digits or the implementation's UTF-8 decoder.
Receive ==
  \E n \in (cursor+1)..Total(plan):
    /\ Budget = 0 \/ n-cursor <= Budget
    /\ cursor' = n
    /\ complete' = complete \cup
      {plan[i] : i \in {j \in 1..Len(plan) :
        LET finish == Last(plan,j)
            emptyRow == plan[j] = "bytes" /\ Width = 0
        IN IF emptyRow /\ Fault # "empty"
           THEN n > finish
           ELSE IF Fault = "prefix" /\ plan[j] = "text"
                THEN n >= finish-1 ELSE n >= finish}}
    /\ UNCHANGED <<plan,view,ended,demanded,seen>>
Commit ==
  \E r \in Rows:
    /\ CanCommit(view,complete,Deps,r) \/
       (Fault = "debt" /\ r = "root" /\ r \in complete \ view.ready)
    /\ view' = IF Fault = "alias" /\ r = "root"
                THEN [Install(view,r,Make(r,view.value)) EXCEPT !.value[r][3][1] = "copy"]
                ELSE Install(view,r,Make(r,view.value))
    /\ UNCHANGED <<plan,cursor,complete,ended,demanded,seen>>
End ==
  /\ ~ended /\ cursor = Total(plan)
  /\ ended' = TRUE
  /\ view' = IF Fault = "forget" THEN EmptyView(Rows) ELSE view
  /\ UNCHANGED <<plan,cursor,complete,demanded,seen>>
Demand ==
  /\ ~demanded /\ demanded' = TRUE
  /\ UNCHANGED <<plan,cursor,complete,view,ended,seen>>
Observe ==
  /\ demanded /\ ~seen /\ "root" \in view.ready
  /\ seen' = TRUE
  /\ UNCHANGED <<plan,cursor,complete,view,ended,demanded>>
Next == Receive \/ Commit \/ End \/ Demand \/ Observe
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0100#b1 @invariant INV-WIRE
Framed ==
  /\ complete = Closed(plan,cursor)
  /\ cursor \in 0..Total(plan)
  /\ ended => cursor = Total(plan)
  /\ \A n \in (cursor+1)..Total(plan) :
       Budget = 0 \/ n <= cursor + Budget => ENABLED (Receive /\ Next /\ cursor' = n)
  /\ ~ENABLED (Next /\ (plan' # plan \/ cursor' < cursor \/
                        (Budget > 0 /\ cursor' > cursor + Budget)))
\* @ref LLP 0100#b2 @invariant INV-WIRE
Ready ==
  /\ "root" \in view.ready => {"entries", "bytes"} \subseteq view.ready
  /\ "entries" \in view.ready => {"text", "bytes"} \subseteq view.ready
  /\ view.ready \subseteq complete
  /\ \A r \in view.ready : Deps[r] \subseteq view.ready
\* @ref LLP 0100#b2 @invariant INV-WIRE
Identity == \A r \in view.ready : view.value[r] = Normal(r)
OneOperation ==
  \/ cursor' > cursor /\ UNCHANGED <<view,ended,demanded,seen>>
  \/ /\ UNCHANGED <<cursor,complete,ended,demanded,seen>>
     /\ \E r \in complete \ view.ready : view'.ready = {r} \cup view.ready
  \/ /\ ~ended /\ ended' /\ UNCHANGED <<cursor,complete,demanded,seen>>
     /\ view'.ready \subseteq view.ready
  \/ ~demanded /\ demanded' /\ UNCHANGED <<cursor,complete,view,ended,seen>>
  \/ demanded /\ ~seen /\ seen' /\ UNCHANGED <<cursor,complete,view,ended,demanded>>

\* @ref LLP 0100#b3 @invariant INV-WIRE
Progress ==
  /\ ~demanded => ENABLED (Demand /\ Next /\ demanded')
  /\ ~ended /\ Total(plan) = cursor => ENABLED (End /\ Next /\ ended')
  /\ demanded /\ "root" \in view.ready /\ ~seen => ENABLED (Observe /\ Next /\ seen')
  /\ \A r \in complete \ view.ready :
       Deps[r] \subseteq view.ready => ENABLED (Commit /\ Next /\ r \in view'.ready)
  /\ (ended /\ seen /\ view.ready = Rows) \/ ENABLED (Next /\ vars' # vars)
  /\ ~ENABLED (Next /\ ~OneOperation)
\* @ref LLP 0100#b3
Completes == <>(ended /\ seen /\ view.ready = Rows)
\* @ref LLP 0100#b3 @invariant INV-WIRE
Retained ==
  /\ seen => demanded /\ "root" \in view.ready
  /\ ~ENABLED (Next /\ ~(view.ready \subseteq view'.ready))
====
