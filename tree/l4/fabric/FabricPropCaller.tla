---- MODULE FabricPropCaller ----
EXTENDS FabricProp
VARIABLE position
CallerVars == <<vars, position>>
CallerInit == Init /\ position = 0
ExplicitReset == [kind |-> "set", value |-> Reset]
Advance ==
  /\ position < 5
  /\ CASE position = 0 -> WriteProp("local") /\ UNCHANGED remaining
       [] position = 1 -> PrepareProp(ExplicitReset) /\ UNCHANGED remaining
       [] position = 2 -> Discard
       [] position = 3 -> PrepareProp(Omit) /\ UNCHANGED remaining
       [] position = 4 -> Publish
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_CallerVars

\* @ref LLP 0303#b4
CallerIndependent ==
  /\ (CallerInit => position = 0 /\ Init)
  /\ position \in 0..5
  /\ (ENABLED Advance) = (position < 5)
  /\ ~ENABLED (Advance /\ position' # 1 + position)

\* @ref LLP 0303#b4
CallerObservations ==
  /\ remaining = 0
  /\ (position = 1 => holder = Own("local"))
  /\ resolution = (IF position < 3 THEN "none" ELSE IF position < 5 THEN "discard" ELSE "publish")
  /\ candidate = IF position \in {2, 4}
                 THEN [ready |-> TRUE, value |-> Reset,
                       patch |-> IF position = 2 THEN [kind |-> "set", value |-> Reset]
                                ELSE [kind |-> "omit", value |-> Initial]]
                 ELSE NoCandidate
  /\ (position \in 1..4 => committed = "local")
  /\ (position \in 2..5 => holder.owned /\ holder.value = Reset)
  /\ (position = 5 => committed = Reset)
====
