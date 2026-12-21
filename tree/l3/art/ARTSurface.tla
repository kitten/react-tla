---- MODULE ARTSurface ----
EXTENDS Naturals, Sequences
VARIABLES phase, result
vars == <<phase, result>>
Init == phase = "start" /\ result = <<>>
Draw(moved, listener) ==
  [width |-> IF moved THEN "120" ELSE "80", height |-> "60",
   same |-> TRUE, position |-> IF moved THEN 1 ELSE 0,
   path |-> IF moved THEN "M0,0L5,5" ELSE "M0,0L2,2",
   transform |-> IF moved THEN "matrix(1,0,0,1,6,0)" ELSE "matrix(1,0,0,1,2,0)",
   fill |-> IF moved THEN "rgb(255, 0, 0)" ELSE "gradient",
   resources |-> IF moved THEN 0 ELSE 1,
   calls |-> CASE listener = "function" -> <<"click">>
               [] listener = "object" -> <<"object-click">>
               [] OTHER -> <<>>]
Step(from, to, view) == phase = from /\ phase' = to /\ result' = view
Next ==
  \/ Step("start", "mounted", Draw(FALSE, "function"))
  \/ Step("mounted", "updated", Draw(TRUE, "object"))
  \/ Step("updated", "removed", Draw(TRUE, "none"))
  \/ Step("removed", "unmounted", [cleared |-> TRUE, calls |-> <<>>])
Spec == Init /\ [][Next]_vars
Drawing == phase \in {"mounted", "updated", "removed"}

\* @ref LLP 0425#b1
SurfaceDrawing ==
  /\ (Init => phase = "start" /\ result = <<>>)
  /\ ENABLED (phase' = "start" /\ result' = <<>> /\ Init')
  /\ phase \in {"start","mounted","updated","removed","unmounted"}
  /\ (phase = "start" => result = <<>>)
  /\ (ENABLED Next) = (phase # "unmounted")
  /\ LET successor == CASE phase = "start" -> "mounted"
                         [] phase = "mounted" -> "updated"
                         [] phase = "updated" -> "removed"
                         [] OTHER -> "unmounted"
     IN ~ENABLED (Next /\ phase' # successor)
  /\ Drawing =>
       /\ result.same /\ result.height = "60"
       /\ IF phase = "mounted"
          THEN /\ result.width = "80" /\ result.position = 0 /\ result.path = "M0,0L2,2"
               /\ result.transform = "matrix(1,0,0,1,2,0)"
          ELSE /\ result.width = "120" /\ result.position = 1 /\ result.path = "M0,0L5,5"
               /\ result.transform = "matrix(1,0,0,1,6,0)"
  /\ phase = "unmounted" => result.cleared

\* @ref LLP 0425#b2
FillResource ==
  Drawing =>
    IF phase = "mounted" THEN result.resources = 1 /\ result.fill = "gradient"
    ELSE result.resources = 0 /\ result.fill = "rgb(255, 0, 0)"

\* @ref LLP 0425#b3
ListenerSwap ==
  phase # "start" =>
    result.calls = (CASE phase = "mounted" -> <<"click">>
                      [] phase = "updated" -> <<"object-click">>
                      [] OTHER -> <<>>)
====
