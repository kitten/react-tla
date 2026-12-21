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
  IF stage < 5 THEN
    ENABLED (CallerNext /\ stage' = stage + 1 /\ left' = 0 /\
      CASE stage = 0 -> screen' = Frame("content", 1, 11, FALSE) /\ revealed'
        [] stage = 1 -> wanted' = 2 /\ cache'[2] = Missing
        [] stage = 2 -> screen' = Frame("content", 1, 11, TRUE) /\ waitingFrame'
        [] stage = 3 -> cache'[2] = 12 /\ screen' = screen
        [] OTHER -> screen' = Frame("content", 2, 12, FALSE) /\ revealed')
  ELSE screen = Frame("content", 2, 12, FALSE)
====
