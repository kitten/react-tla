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
CallerProgress ==
  /\ (ENABLED Advance) = ~used
  /\ ~ENABLED (Advance /\ used' = FALSE)
  /\ remaining = 0

\* @ref LLP 0319#b4
CallerUsesOwnPaths == used =>
  /\ prefix = "caller"
  /\ ids = <<<<"server", "caller", "left", 0>>, <<"server", "caller", "left", 1>>>>
  /\ hydrated = ids /\ updated = ids
  /\ clients = <<<<"client", "caller", 1, 0>>, <<"client", "caller", 2, 0>>>>
====
