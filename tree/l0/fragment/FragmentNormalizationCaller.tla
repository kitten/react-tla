---- MODULE FragmentNormalizationCaller ----
EXTENDS FragmentNormalization
VARIABLE pos
CallerInit == Init /\ pos = 0
Advance ==
  /\ pos < 2
  /\ Probe(IF pos = 0 THEN "transparent" ELSE "nested")
  /\ UNCHANGED remaining /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0316#b3
CallerProgress == pos < 2 => ENABLED Advance

\* @ref LLP 0316#b3
CallerContinuity == pos > 0 =>
  (observation.visible[1][2] = observation.before[1][2]) = (pos = 1)
====
