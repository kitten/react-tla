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

LoneCases == {"short-lone", "large-lone"}
TextCases == {"large-pair", "large-ascii"}
ExpectedTail(n) == IF n \in LoneCases THEN "lone" ELSE IF n = "large-pair" THEN "paired" ELSE "ascii"

CaseMatches(n) ==
  /\ Input(n).units = CASE n = "short-lone" -> 1
                        [] n = "large-lone" -> 1025
                        [] n = "large-pair" -> 1026
                        [] OTHER -> 1024
  /\ Input(n).tail = ExpectedTail(n)
  /\ n \in LoneCases => Decode(Input(n), "text") = "replacement"

\* @ref LLP 0327#b1
PreserveCodeUnitClass ==
  /\ Cases \subseteq LoneCases \cup TextCases
  /\ \A n \in Cases : CaseMatches(n)
  /\ left \in 0..Budget
  /\ IF left = Budget THEN name = "none" /\ route = "none" /\ decoded = "none"
     ELSE name \in Cases /\ decoded = ExpectedTail(name)
  /\ IF left = 0 THEN ~ENABLED Next
     ELSE /\ \A n \in Cases :
                ENABLED (Observe(n) /\ Next /\ name' = n /\ left' = left - 1)
          /\ ~ENABLED (Next /\ (left' # left - 1 \/ name' \notin Cases))

\* @ref LLP 0327#b2
PreserveTextRoute ==
  /\ (name \in TextCases => route = "text")
  /\ (name \in LoneCases => route = "json")
====
