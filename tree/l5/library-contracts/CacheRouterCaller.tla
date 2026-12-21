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

ExpectedStep ==
  /\ stage' = stage + 1 /\ left' = 0
  /\ revealed' = (stage \in {0, 4}) /\ waitingFrame' = (stage = 2)
  /\ navigating' = (stage \in 1..3)
  /\ wanted' = (IF stage = 0 THEN 1 ELSE 2)
  /\ cache' = (IF stage = 3 THEN [cache EXCEPT ![2] = 12] ELSE cache)
  /\ previous' = (IF stage \in {0, 2, 4} THEN screen ELSE previous)
  /\ screen' = CASE stage = 0 -> Frame("content", 1, 11, FALSE)
                  [] stage = 2 -> Frame("content", 1, 11, TRUE)
                  [] stage = 4 -> Frame("content", 2, 12, FALSE)
                  [] OTHER -> screen

\* @ref LLP 0330#b5
CallerCanNavigate ==
  /\ (ENABLED CallerNext) = (stage < 5)
  /\ ~ENABLED (CallerNext /\ ~ExpectedStep)
====
