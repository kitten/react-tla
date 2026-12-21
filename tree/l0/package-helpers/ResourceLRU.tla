---- MODULE ResourceLRU ----
EXTENDS Naturals, Sequences
VARIABLES pin, touchA, step, reads, fetches
vars == <<pin,touchA,step,reads,fetches>>
Init ==
  /\ pin \in BOOLEAN /\ touchA \in BOOLEAN /\ step = 0
  /\ reads = <<>> /\ fetches = <<>>
Next ==
  /\ step < (IF pin THEN 5 ELSE 1)
  /\ LET n == step + 1
         victim == IF touchA THEN "b" ELSE "a"
     IN /\ step' = n
        /\ fetches' = CASE n = 2 -> <<"a","b">>
                        [] n = 5 -> Append(fetches,victim)
                        [] OTHER -> fetches
        /\ reads' = CASE ~pin -> <<"incompatible">>
                      [] n = 1 -> <<"outside","outside">>
                      [] n = 2 -> <<"void","wait-a","wait-b","void">>
                      [] n = 3 -> <<"value","bad">>
                      [] n = 4 -> <<IF touchA THEN "value" ELSE "bad">>
                      [] OTHER -> <<IF victim = "a" THEN "wait-a" ELSE "value",
                                    IF victim = "b" THEN "wait-b" ELSE "bad">>
  /\ UNCHANGED <<pin,touchA>>
Spec == Init /\ [][Next]_vars

\* @ref LLP 0428#b1
ResourceRead ==
  /\ pin \in BOOLEAN /\ touchA \in BOOLEAN
  /\ (step = 0 => reads = <<>>)
  /\ (ENABLED Next) = (step < (IF pin THEN 5 ELSE 1))
  /\ ~ENABLED (Next /\ (step' # step + 1 \/ pin' # pin \/ touchA' # touchA))
  /\ (~pin /\ step = 1 => reads = <<"incompatible">>)
  /\ (step <= 1 => fetches = <<>>)
  /\ (pin /\ step = 1 => reads = <<"outside","outside">>)
  /\ (step \in 2..4 => fetches = <<"a","b">>)
  /\ (step = 2 => reads = <<"void","wait-a","wait-b","void">>)
  /\ (step = 3 => reads = <<"value","bad">>)

\* @ref LLP 0428#b2
GlobalEviction ==
  /\ (step = 4 => reads = (IF touchA THEN <<"value">> ELSE <<"bad">>))
  /\ (step = 5 =>
       /\ fetches = (IF touchA THEN <<"a","b","b">> ELSE <<"a","b","a">>)
       /\ reads = (IF touchA THEN <<"value","wait-b">> ELSE <<"wait-a","bad">>))
====
