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
CallerProgress ==
  /\ position \in 0..2
  /\ (ENABLED Advance) = (position < 2)
  /\ ~ENABLED (Advance /\ position' # 1 + position)
  /\ remaining = 0

\* @ref LLP 0313#b2
CallerIdentity ==
  /\ tested = (IF position = 0 THEN "none" ELSE IF position = 1 THEN "shared" ELSE "copied")
  /\ SameOwnKeysAndIdentity
====
