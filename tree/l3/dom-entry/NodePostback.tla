---- MODULE NodePostback ----
EXTENDS Naturals, Sequences

VARIABLES slot, variant, phase, path, method, shown, id, args, data, result, formState
vars == <<slot, variant, phase, path, method, shown, id, args, data, result, formState>>
First == slot = 0
Initial == <<10, 20>>
Ids == <<"add", "subtract">>
Keys == <<"p/add", "p/subtract">>
Index == slot + 1

Init ==
  /\ slot \in {0, 1} /\ variant \in {"match", "key", "identity", "arity"}
  /\ phase = "start" /\ path = "/" /\ method = "-" /\ shown = <<>>
  /\ id = "-" /\ args = <<>> /\ data = <<>> /\ result = 0 /\ formState = <<>>

Post ==
  /\ phase = "start" /\ phase' = "posted" /\ shown' = Initial
  /\ path' = IF First THEN "/add" ELSE "/subtract"
  /\ method' = "post"
  /\ UNCHANGED <<id, args, data, result, formState>>

Invoke ==
  LET value == IF First THEN shown[Index] + 2 * 3 ELSE shown[Index] - 2 * 5
  IN /\ phase = "posted" /\ phase' = "invoked"
     /\ id' = Ids[Index] /\ args' = <<"amount", 2, shown[Index]>>
     /\ data' = <<<<"amount", IF First THEN "3" ELSE "5">>>>
     /\ result' = value /\ formState' = <<value, Keys[Index], Ids[Index], 2>>
     /\ UNCHANGED <<path, method, shown>>

Render ==
  LET key == IF variant = "key" THEN "p/changed" ELSE Keys[Index]
      identity == IF variant = "identity" THEN Ids[2 - slot] ELSE Ids[Index]
      arity == IF variant = "arity" THEN 1 ELSE 2
      match == key = formState[2] /\ identity = formState[3] /\ arity = formState[4]
  IN /\ phase = "invoked" /\ phase' = "rendered"
     /\ shown' = IF match THEN [shown EXCEPT ![Index] = formState[1]] ELSE Initial
     /\ UNCHANGED <<path, method, id, args, data, result, formState>>

Next == UNCHANGED <<slot, variant>> /\ (Post \/ Invoke \/ Render)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0408#b4
ActionPostback ==
  /\ (phase # "start" => path = (IF First THEN "/add" ELSE "/subtract") /\ method = "post")
  /\ (phase = "posted" => shown = <<10, 20>>)
  /\ (phase = "invoked" =>
       /\ args = <<"amount", 2, IF First THEN 10 ELSE 20>>
       /\ data = (IF First THEN <<<<"amount", "3">>>> ELSE <<<<"amount", "5">>>>)
       /\ result = (IF First THEN 16 ELSE 10)
       /\ id = (IF First THEN "add" ELSE "subtract")
       /\ formState = (IF First THEN <<16, "p/add", "add", 2>> ELSE <<10, "p/subtract", "subtract", 2>>))
  /\ (phase = "rendered" =>
        shown = (IF variant # "match" THEN <<10, 20>>
                 ELSE IF First THEN <<16, 20>> ELSE <<10, 10>>))
====
