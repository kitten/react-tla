---- MODULE CompilerHelpers ----
EXTENDS Naturals, Sequences
VARIABLES fallback, delegated, step, before, same, tagged, guard, counts, errors, events, reads
vars == <<fallback, delegated, step, before, same, tagged, guard, counts, errors, events, reads>>
Empty == <<0,0>>
Init ==
  /\ fallback \in BOOLEAN /\ delegated = ~fallback /\ step = 0
  /\ before = <<>> /\ same = FALSE /\ tagged = FALSE
  /\ guard = <<>> /\ counts = <<>> /\ errors = <<>> /\ events = <<>> /\ reads = <<>>
Render ==
  /\ step < 4 /\ step' = step + 1
  /\ same' = (fallback /\ step \in {1,2})
  /\ tagged' = fallback
  /\ before' = IF step = 0 \/ step = 2 \/ step = 3 THEN Empty ELSE <<step,0>>
  /\ UNCHANGED <<fallback, delegated, guard, counts, errors, events, reads>>
Write(k) == <<"FORGET_MUTATE_IMMUT","props",k>>
Inspect ==
  /\ step = 4 /\ step' = 5
  /\ guard' = <<"missing","todo","blocked","2","allowed","blocked","allowed","underflow">>
  /\ counts' = <<1,0,0,1,0,2,2,0>>
  /\ errors' = <<".n",".a.b",".get(n)">>
  /\ events' = <<Write("n"), Write("m"), <<"FORGET_DELETE_PROP_IMMUT","props","old">>,
                <<"FORGET_CHANGE_PROP_IMMUT","props","swapped">>,
                <<"FORGET_ADD_PROP_IMMUT","props","added">>, Write("added")>>
  /\ reads' = <<1,2,2,3>>
  /\ UNCHANGED <<fallback, delegated, before, same, tagged>>
Spec == Init /\ [][Render \/ Inspect]_vars
\* @ref LLP 0441#b1
CacheReuse ==
  /\ delegated # fallback
  /\ (step \in 1..4 =>
        /\ same = (fallback /\ step \in {2,3}) /\ tagged = fallback
        /\ before = IF step = 2 THEN <<1,0>> ELSE Empty)
\* @ref LLP 0441#b2
GuardStack ==
  step = 5 =>
    /\ SubSeq(guard,1,2) = <<"missing","todo">>
    /\ guard[4] = "2" /\ guard[3] = "blocked" /\ guard[6] = guard[3]
    /\ guard[5] = "allowed" /\ guard[7] = guard[5] /\ guard[8] = "underflow"
\* @ref LLP 0441#b3
RegistryLifetime ==
  step = 5 =>
    /\ SubSeq(counts,1,2) = <<1,0>>
    /\ (\A i \in 1..2 : counts[2*i+1] = 0 /\ counts[2*i+2] = i)
    /\ counts[7] = counts[6] /\ counts[8] = 0
    /\ errors = <<".n",".a.b",".get(n)">>
\* @ref LLP 0441#b4
MutationLog ==
  step = 5 =>
    /\ Len(events) = 6
    /\ (\A i \in 1..6 :
          /\ events[i][2] = "props"
          /\ events[i][3] = <<"n","m","old","swapped","added","added">>[i])
    /\ (\A i \in {1,2,6} : events[i][1] = "FORGET_MUTATE_IMMUT")
    /\ events[3][1] = "FORGET_DELETE_PROP_IMMUT"
    /\ events[4][1] = "FORGET_CHANGE_PROP_IMMUT"
    /\ events[5][1] = "FORGET_ADD_PROP_IMMUT"
    /\ reads = <<1,2,2,3>>
====
