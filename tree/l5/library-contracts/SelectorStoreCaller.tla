---- MODULE SelectorStoreCaller ----
EXTENDS SelectorStore
VARIABLE stage
CallerVars == <<vars, stage>>
CallerInit == Init /\ stage = 0
CallerNext ==
  /\ CASE stage = 0 -> Write(1)
       [] stage = 1 -> Present(<<1,0>>)
       [] OTHER -> FALSE
  /\ stage' = stage + 1
  /\ UNCHANGED left
CallerSpec == CallerInit /\ [][CallerNext]_CallerVars

\* @ref LLP 0329#b3
CallerCanDrain ==
  IF stage < 2 THEN ENABLED CallerNext ELSE screen = <<1,0>>
====
