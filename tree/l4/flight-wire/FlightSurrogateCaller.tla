---- MODULE FlightSurrogateCaller ----
EXTENDS FlightSurrogate
CallerNext == /\ name = "none" /\ UNCHANGED left /\ Observe("large-lone")
CallerSpec == Init /\ [][CallerNext]_vars

\* @ref LLP 0327#b3
CallerRecovery ==
  IF name = "none" THEN ENABLED CallerNext ELSE route = "json" /\ decoded = "lone"
====
