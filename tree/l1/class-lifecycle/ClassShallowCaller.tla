---- MODULE ClassShallowCaller ----
EXTENDS ClassShallow
VARIABLE position
CallerInit == Init /\ position = 0
Advance ==
  /\ position < 2
  /\ Compare(IF position = 0 THEN "shared" ELSE "copied")
  /\ UNCHANGED remaining
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_<<position, remaining, tested, decision>>

\* @ref LLP 0313#b2
CallerProgress == position < 2 => ENABLED Advance

\* @ref LLP 0313#b2
CallerIdentity == position > 0 => decision = (position = 1)
====
