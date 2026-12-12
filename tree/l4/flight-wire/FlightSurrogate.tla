---- MODULE FlightSurrogate ----
EXTENDS Naturals
CONSTANTS Budget, Cases
VARIABLES left, name, route, decoded
vars == <<left, name, route, decoded>>

Input(caseName) == CASE caseName = "short-lone" -> [units |-> 1, tail |-> "lone"]
                     [] caseName = "large-lone" -> [units |-> 1025, tail |-> "lone"]
                     [] caseName = "large-pair" -> [units |-> 1026, tail |-> "paired"]
                     [] OTHER -> [units |-> 1024, tail |-> "ascii"]
Route(input) == IF input.units >= 1024 /\ input.tail # "lone" THEN "text" ELSE "json"
Decode(input, transport) ==
  IF transport = "text" /\ input.tail = "lone" THEN "replacement" ELSE input.tail
Init == /\ left = Budget /\ name = "none" /\ route = "none" /\ decoded = "none"
Observe(caseName) ==
  LET input == Input(caseName)
      transport == Route(input)
  IN /\ name' = caseName /\ route' = transport /\ decoded' = Decode(input, transport)
Next == /\ left > 0 /\ left' = left - 1 /\ \E caseName \in Cases: Observe(caseName)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0327#b1
PreserveCodeUnitClass ==
  name # "none" => decoded = Input(name).tail

\* @ref LLP 0327#b2
PreserveTextRoute ==
  name \in {"large-pair", "large-ascii"} => route = "text"
====
