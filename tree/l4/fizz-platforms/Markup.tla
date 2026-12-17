---- MODULE Markup ----
EXTENDS Naturals, Sequences
VARIABLES pin, flight, step, result, rejected, reported
vars == <<pin,flight,step,result,rejected,reported>>
Init ==
  /\ pin \in BOOLEAN /\ flight \in BOOLEAN
  /\ step = 0 /\ result = "" /\ rejected = FALSE /\ reported = FALSE

Next ==
  /\ step < (IF pin THEN 6 ELSE 1)
  /\ LET n == step + 1
     IN /\ step' = n
        /\ result' = CASE ~pin -> "missing"
                       [] n = 1 -> IF flight THEN "server-id" ELSE "tree-id"
                       [] n = 2 -> "pending"
                       [] n = 3 -> "complete"
                       [] n = 4 -> IF flight THEN "server-ref" ELSE "markup-ref"
                       [] n = 5 -> IF flight THEN "server-event" ELSE "markup-event"
                       [] OTHER -> "original"
        /\ rejected' = (n >= 4)
        /\ reported' = (n >= 4)
  /\ UNCHANGED <<pin,flight>>

Spec == Init /\ [][Next]_vars

\* @ref LLP 0423#b1
HTMLOnly ==
  step \in {4,5} =>
    /\ rejected /\ reported
    /\ result = (IF flight THEN <<"server-ref","server-event">> ELSE <<"markup-ref","markup-event">>)[step - 3]

\* @ref LLP 0423#b2
MarkupDelivery ==
  /\ (~pin /\ step = 1 => result = "missing")
  /\ (pin /\ step <= 3 =>
       /\ ~reported /\ ~rejected
       /\ result = (<<"", IF flight THEN "server-id" ELSE "tree-id", "pending", "complete">>)[step + 1])
  /\ (step = 6 => rejected /\ reported /\ result = "original")
====
