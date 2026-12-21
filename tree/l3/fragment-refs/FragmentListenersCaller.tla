---- MODULE FragmentListenersCaller ----
EXTENDS FragmentListeners
VARIABLE pos
CallerInit == Init /\ pos = 0
Word ==
  CASE pos = 0 -> Mount("a")
    [] pos = 1 -> Register(FALSE)
    [] pos = 2 -> Insert("b")
    [] pos = 3 -> Click("b")
    [] pos = 4 -> Delete("a")
    [] pos = 5 -> Click("a")
    [] pos = 6 -> Click("b")
    [] pos = 7 -> Remove
    [] pos = 8 -> Insert("a")
    [] pos = 9 -> Register(TRUE)
    [] pos = 10 -> Click("b")
    [] pos = 11 -> Click("a")
    [] pos = 12 -> Unmount
Advance == /\ pos < 13 /\ Word /\ UNCHANGED left /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0324#b3
CallerProgress ==
  pos < 13 => ENABLED (Advance /\ pos' = pos + 1 /\
    CASE pos \in {5, 11} -> ~called' /\ prior' = delivered /\ delivered' = delivered
      [] pos = 8 -> live' = {"a", "b"} /\ bound' = {}
      [] pos = 9 -> bound' = {"a", "b"} /\ once'
      [] OTHER -> TRUE)

\* @ref LLP 0324#b3
CallerOutcome ==
  /\ (pos = 4 => delivered = 1)
  /\ (pos = 6 => delivered = 1)
  /\ (pos = 7 => delivered = 2)
  /\ (pos = 11 => delivered = 3 /\ ~registered)
  /\ (pos = 12 => delivered = 3)
  /\ (pos = 13 => held = "clear")
====
