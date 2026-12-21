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
  /\ stage \in 0..2 /\ left = 0
  /\ (ENABLED CallerNext) = (stage < 2)
  /\ ~ENABLED (CallerNext /\ stage' # 1 + stage)
  /\ source = (IF stage = 0 THEN 0 ELSE 1)
  /\ owed = (IF stage = 1 THEN {1} ELSE {})
  /\ publishedSource = (IF stage = 2 THEN 1 ELSE 0)
  /\ screen = (IF stage = 2 THEN <<1,0>> ELSE <<0,0>>)
====
