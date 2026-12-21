---- MODULE FlightSurrogateCaller ----
EXTENDS FlightSurrogate
CallerNext == /\ name = "none" /\ UNCHANGED left /\ Observe("large-lone")
CallerSpec == Init /\ [][CallerNext]_vars

\* @ref LLP 0327#b3
CallerRecovery ==
  /\ left = 0 /\ CaseMatches("large-lone")
  /\ IF name = "none"
     THEN /\ ENABLED CallerNext
          /\ ~ENABLED (CallerNext /\ (left' # 0 \/ name' # "large-lone"))
     ELSE /\ name = "large-lone" /\ route = "json" /\ decoded = "lone"
          /\ ~ENABLED CallerNext
====
