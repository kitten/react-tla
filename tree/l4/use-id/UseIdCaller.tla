---- MODULE UseIdCaller ----
EXTENDS UseId
VARIABLE used
CallerInit == Init /\ used = FALSE
Advance ==
  /\ ~used
  /\ Observe("caller", <<<<"left", 0>>, <<"left", 1>>>>)
  /\ UNCHANGED remaining /\ used' = TRUE
CallerSpec == CallerInit /\ [][Advance]_<<vars,used>>

\* @ref LLP 0319#b4
CallerProgress == ~used => ENABLED Advance

\* @ref LLP 0319#b4
CallerUsesOwnPaths == used => Len(ids) = 2 /\ prefix = "caller" /\ ids[1] # ids[2]
====
