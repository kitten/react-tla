---- MODULE CacheRouterCaller ----
EXTENDS CacheRouter
VARIABLE stage
CallerVars == <<vars, stage>>
CallerInit == Init /\ stage = 0
CallerNext ==
  /\ CASE stage = 0 -> Present(Frame("content", 1, 11, FALSE))
       [] stage = 1 -> Navigate(2)
       [] stage = 2 -> Present(Frame("content", 1, 11, TRUE))
       [] stage = 3 -> Settle(2)
       [] stage = 4 -> Present(Frame("content", 2, 12, FALSE))
       [] OTHER -> FALSE
  /\ stage' = stage + 1
  /\ UNCHANGED left
CallerSpec == CallerInit /\ [][CallerNext]_CallerVars

\* @ref LLP 0330#b5
CallerCanNavigate ==
  IF stage < 5 THEN ENABLED CallerNext ELSE screen = Frame("content", 2, 12, FALSE)
====
