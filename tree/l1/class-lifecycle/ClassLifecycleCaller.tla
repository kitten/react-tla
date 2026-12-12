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
CallerProgress == position < 12 => ENABLED Advance

\* @ref LLP 0312#b7
CallerObserves ==
  /\ (position = 8 => View(instance.state) = <<1, 1>> /\ host = <<0, 1>>
                      /\ Kinds = <<"callback">>)
  /\ (position = 12 => host = <<1, 1>> /\ Kinds = <<"render", "snapshot", "publish", "did-update", "callback">>)
====
