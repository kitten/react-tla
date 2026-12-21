---- MODULE StoreBoundary ----
EXTENDS Naturals, Sequences
Joint == INSTANCE StoreBoundaryEnvironment
Strict == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- 0

\* Comparable JSON tokens preserve zero, false, empty string and null
\* without TLA+ coercions. The last resource is a rejection.
Values == <<"0", "false", "\"\"", "null", "\"ready\"", "\"failed\"">>
Project(i) == Values[i]
VARIABLES i, step, view, payload, caught, pending, version
vars == <<i, step, view, payload, caught, pending, version>>
Failure == i = Len(Values)
Init ==
  /\ i \in DOMAIN Values /\ step = 0 /\ view = "fallback"
  /\ payload = "waiting" /\ caught = FALSE /\ pending = TRUE /\ version = 0
Next ==
  /\ step = 0 /\ step' = 1 /\ UNCHANGED i
  /\ view' = IF Failure THEN "error" ELSE "content"
  /\ payload' = Values[i] /\ caught' = Failure
  /\ pending' = FALSE /\ version' = i
Spec == Init /\ [][Next]_vars
Status == IF step = 0 THEN "pending" ELSE IF Failure THEN "rejected" ELSE "fulfilled"

\* @ref LLP 0446#b1
OutcomeAgrees == Joint!Settled(Status, Project(i), view, payload, caught)

\* @ref LLP 0446#b2
Drained ==
  /\ (step = 0 => ENABLED (Next /\ step' = 1 /\ UNCHANGED i))
  /\ ~ENABLED (Next /\ (step' # 1 \/ i' # i))
  /\ step = 1 =>
       Joint!Publication(Status, Project(i), view, payload, caught, pending, i, version, Project(i), Project)

Mount == Strict!Event(TRUE, TRUE, "mount", 0, <<>>, <<<<"setup", "store">>>>,
    <<<<"render",0>>, <<"render",0>>, <<"publish",0>>, <<"setup","store">>,
      <<"cleanup","store">>, <<"setup","store">>>>, Strict!Window("store", "seen", i))
Update == Strict!Event(TRUE, TRUE, "update", version, <<>>, <<>>,
    <<<<"render",version>>, <<"render",version>>, <<"publish",version>>>>, Strict!NoWindow)

\* @ref LLP 0446#b2
RefreshAgrees == step = 1 /\ ~Failure =>
  /\ Joint!Replay(Mount, Update, i, TRUE, payload, Project)
  /\ \A dev, strict \in BOOLEAN :
       LET changed == [Update EXCEPT !.dev = dev, !.strict = strict,
                          !.trace = <<<<"render",version>>, <<"publish",version>>>>]
       IN ~(dev /\ strict) =>
            /\ Strict!Allows(changed)
            /\ ~Joint!Replay(Mount, changed, i, TRUE, payload, Project)
====
