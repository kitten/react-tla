---- MODULE DebugLabels ----
EXTENDS Naturals, Sequences

\* Owner 0 is the component. Owners 2 and 3 have the same hook name.
Log(v) == << <<0, 0>>, <<1, v>>, <<2, v + 11>>, <<3, v + 12>>, <<1, v + 3>> >>
Collect(log, owner) ==
  LET labels == SelectSeq(log, LAMBDA e : e[1] = owner)
  IN [k \in 1..Len(labels) |-> labels[k][2]]

VARIABLES dev, value, route, calls, labels, states, count
vars == <<dev, value, route, calls, labels, states, count>>

Start(d, v, r, n, formatted, log, children) ==
  /\ d \in BOOLEAN
  /\ v = 1
  /\ r = "render"
  /\ n = 0
  /\ formatted = <<>>
  /\ log = <<>>
  /\ children = <<>>
Init == Start(dev, value, route, count, calls, labels, states)

Inspect(r) ==
  LET log == IF dev THEN Log(value) ELSE <<>>
      base == IF r = "fiber" THEN 1 ELSE value
  IN /\ route' = r
     /\ calls' = IF dev THEN <<value + 1, value + 2>> ELSE <<>>
     /\ labels' = [owner \in 1..4 |-> Collect(log, owner)]
     /\ states' = <<base + 1, base + 2>>
     /\ count' = count + 1
     /\ UNCHANGED <<dev, value>>

Next ==
  \/ /\ count < 3
     /\ \E r \in {"fiber", "function"} : Inspect(r)
  \/ /\ value = 1
     /\ value' = 5
     /\ route' = "render"
     /\ count' = 0
     /\ UNCHANGED dev
     /\ calls' = <<>> /\ labels' = <<>> /\ states' = <<>>

Spec == Init /\ [][Next]_vars

\* @ref LLP 0400#b2
Labels ==
  IF route = "render" THEN labels = <<>> /\ calls = <<>>
  ELSE IF dev
       THEN /\ labels = << <<value, value + 3>>, <<value + 11>>, <<value + 12>>, <<>> >>
            /\ calls = <<value + 1, value + 2>>
       ELSE labels = << <<>>, <<>>, <<>>, <<>> >> /\ calls = <<>>

\* @ref LLP 0400#b3
InspectedState ==
  /\ (Init => value = 1 /\ route = "render" /\ count = 0)
  /\ \A d \in BOOLEAN :
       ENABLED (states' = <<>> /\ dev' = d /\ value' = 1 /\ route' = "render" /\ count' = 0
                /\ calls' = <<>> /\ labels' = <<>> /\ Init')
  /\ dev \in BOOLEAN /\ value \in {1, 5} /\ count \in 0..3
  /\ route \in {"render", "fiber", "function"}
  /\ (count = 0) = (route = "render")
  /\ ~ENABLED (Next /\
       ~(dev' = dev /\
         ((value = 1 /\ route' = "render" /\ value' = 5 /\ count' = 0) \/
          (count < 3 /\ route' \in {"fiber", "function"} /\ value' = value /\ count' = count + 1))))
  /\ (count < 3 => \A r \in {"fiber", "function"} :
       ~ENABLED (Inspect(r) /\ route' # r))
  /\ states = (IF route = "render" THEN <<>>
               ELSE IF value = 5 /\ route = "function" THEN <<6, 7>> ELSE <<2, 3>>)
  /\ (count < 3 => \A r \in {"fiber", "function"} :
       ENABLED (Next /\ dev' = dev /\ route' = r /\ value' = value /\ count' = count + 1))
  /\ (value = 1 => ENABLED (Next /\ dev' = dev /\ route' = "render" /\ value' = 5 /\ count' = 0))
====
