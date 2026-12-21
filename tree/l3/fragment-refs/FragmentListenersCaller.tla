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

ExpectedStep ==
  /\ pos' = pos + 1 /\ left' = 0
  /\ live' = CASE pos \in {0, 1} -> {"a"}
                [] pos \in 4..7 -> {"b"}
                [] pos = 12 -> {}
                [] OTHER -> {"a", "b"}
  /\ IF pos \in {3, 5, 6, 10, 11}
     THEN /\ prior' = delivered
          /\ called' = (pos \in {3, 6, 10} \/ (pos = 11 /\ registered))
          /\ delivered' = (IF called' THEN delivered + 1 ELSE delivered)
     ELSE UNCHANGED <<prior, called, delivered>>
  /\ (pos = 8 => bound' = {})
  /\ (pos = 9 => bound' = {"a", "b"} /\ once')

\* @ref LLP 0324#b3
CallerProgress ==
  /\ (ENABLED Advance) = (pos < 13)
  /\ ~ENABLED (Advance /\ ~ExpectedStep)

\* @ref LLP 0324#b3
CallerOutcome ==
  /\ registered = (pos \in 2..7 \/ pos = 10)
  /\ bound = (IF registered THEN live ELSE {})
  /\ held = (IF pos \in 1..12 THEN "fragment" ELSE "clear")
  /\ (pos = 4 => delivered = 1)
  /\ (pos = 6 => delivered = 1)
  /\ (pos = 7 => delivered = 2)
  /\ (pos = 11 => delivered = 3 /\ ~registered)
  /\ (pos = 12 => delivered = 3)
====
