---- MODULE LegacyHTML ----
EXTENDS Naturals, Sequences
VARIABLES dev, platform, plain, step, output, diagnostic
vars == <<dev, platform, plain, step, output, diagnostic>>

Init ==
  /\ dev \in BOOLEAN /\ platform \in {"node","browser","edge","bun"}
  /\ plain \in BOOLEAN /\ step = 0 /\ output = <<>> /\ diagnostic = FALSE

Next ==
  /\ step < 4
  /\ LET n == step + 1
         text == IF plain THEN "joined" ELSE "separated"
         marker == IF plain THEN "none" ELSE IF n = 2 THEN "completed" ELSE "handoff"
     IN /\ step' = n
        /\ output' = CASE n = 1 -> <<"prefixed",text,"escaped">>
                       [] n = 4 -> <<"thrown">>
                       [] OTHER -> <<marker,IF n = 2 THEN "ready" ELSE "wait">>
        /\ diagnostic' = (dev /\ ~plain /\ n = 3)
  /\ UNCHANGED <<dev,platform,plain>>

Spec == Init /\ [][Next]_vars

\* @ref LLP 0420#b1
StaticOnly ==
  plain =>
    /\ ~diagnostic
    /\ output = (<<<<>>,<<"prefixed","joined","escaped">>,<<"none","ready">>,
                  <<"none","wait">>,<<"thrown">>>>)[step + 1]

\* @ref LLP 0420#b2
StringFallback ==
  ~plain =>
    /\ diagnostic = (step = 3 /\ dev)
    /\ output = (<<<<>>,<<"prefixed","separated","escaped">>,<<"completed","ready">>,
                  <<"handoff","wait">>,<<"thrown">>>>)[step + 1]
====
