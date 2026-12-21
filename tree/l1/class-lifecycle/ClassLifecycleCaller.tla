---- MODULE ClassLifecycleCaller ----
EXTENDS ClassLifecycle
VARIABLE position

CallerInit == Init /\ position = 0
Advance ==
  /\ position < 12
  /\ CASE position = 0 -> Offer(ExamplesFor("mount"))
       [] position = 4 -> Offer(ExamplesFor("deny"))
       [] position = 8 -> Offer(ExamplesFor("force"))
       [] position \in {1, 5, 9} -> Seal
       [] position \in {2, 6, 10} -> Mutate
       [] OTHER -> Layout
  /\ UNCHANGED remaining
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars, position>>

\* @ref LLP 0312#b7
CallerProgress ==
  /\ position \in 0..12
  /\ (ENABLED Advance) = (position < 12)
  /\ ~ENABLED (Advance /\ position' # 1 + position)

\* @ref LLP 0312#b7
CallerObserves ==
  /\ remaining = 0 /\ PreparedState /\ RenderDecision /\ EffectOrder
  /\ stage = <<"idle", "rendered", "sealed", "mutation">>[1 + (position % 4)]
  /\ (position > 0 => work.cmd = ExamplesFor(
       IF position <= 4 THEN "mount" ELSE IF position <= 8 THEN "deny" ELSE "force"))
  /\ (position \in 9..12 => work.cmd.payload.kind = "force" /\ ~work.cmd.context)
  /\ (position \in 10..12 => work.snapshot = <<1, 1, 1, 0, 1>>)
  /\ (position = 12 => trace[4].data = <<1, 1, 1, 0, 1, 1, 1>>)
  /\ (position = 8 => View(instance.state) = <<1, 1>> /\ host = <<0, 1>>
                      /\ Kinds = <<"callback">>)
  /\ (position = 12 => host = <<1, 1>> /\ Kinds = <<"render", "snapshot", "publish", "did-update", "callback">>)
====
