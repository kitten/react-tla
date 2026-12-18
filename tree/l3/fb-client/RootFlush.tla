---- MODULE RootFlush ----
EXTENDS Naturals, Sequences

VARIABLES fork, queues, sync, phase, shown
vars == <<fork, queues, sync, phase, shown>>
Roots == 1..2
Public == {<<>>, <<"D">>}
Private == {<<"I">>, <<"C">>, <<"I","D">>, <<"D","I">>, <<"I","C">>, <<"C","I">>}
Init ==
  /\ fork \in {"npm","classic","modern"}
  /\ queues \in [Roots -> (IF fork = "npm" THEN Public ELSE Public \cup Private)]
  /\ sync \in [Roots -> BOOLEAN]
  /\ phase = "queued" /\ shown = <<<<>>, <<>>>>

\* Only roots with a discrete append enter this flush. Default and
\* continuous updates on the selected root join that append.
Word(i) == IF sync[i] THEN Append(queues[i],"S") ELSE queues[i]
Cut(i) == IF sync[i] THEN SelectSeq(Word(i), LAMBDA x : x # "I") ELSE <<>>
Next ==
  /\ UNCHANGED <<fork,queues,sync>>
  /\ \/ /\ phase = "queued" /\ phase' = "flush"
        /\ shown' = [i \in Roots |-> Cut(i)]
     \/ /\ phase = "flush" /\ phase' = "settled"
        /\ shown' = [i \in Roots |-> Word(i)]
Spec == Init /\ [][Next]_vars

DuringFlush(i) ==
  IF ~sync[i] THEN <<>>
  ELSE CASE queues[i] \in {<<"D">>, <<"I","D">>, <<"D","I">>} -> <<"D","S">>
         [] queues[i] \in {<<"C">>, <<"I","C">>, <<"C","I">>} -> <<"C","S">>
         [] OTHER -> <<"S">>

\* @ref LLP 0415#b4
LocalFlush ==
  \A i \in Roots :
    shown[i] = CASE phase = "queued" -> <<>>
                 [] phase = "flush" -> DuringFlush(i)
                 [] phase = "settled" -> queues[i] \o (IF sync[i] THEN <<"S">> ELSE <<>>)
====
