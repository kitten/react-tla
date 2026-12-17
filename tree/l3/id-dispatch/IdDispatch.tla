---- MODULE IdDispatch ----
EXTENDS Naturals, Sequences
VARIABLES dispatcher, step, ids, allocated
vars == <<dispatcher, step, ids, allocated>>
Hosts == {"mutation", "persistence"}
Client == <<"_r_0_", "_r_1_", "_r_2_", "_r_3_">>
RequestOne == <<"_oneS_1_", "_oneS_2_", "_oneS_3_", "_oneS_4_">>
RequestTwo == <<"_twoS_1_", "_twoS_2_", "_twoS_3_", "_twoS_4_">>
Init ==
  /\ dispatcher \in Hosts \cup {"debug", "flight"}
  /\ step = 0 /\ ids = <<>> /\ allocated = 0
Fiber ==
  /\ dispatcher \in Hosts /\ step < 5
  /\ IF step \in {0, 3}
      THEN /\ ids' = SubSeq(Client, allocated + 1, allocated + 2)
           /\ allocated' = allocated + 2
      ELSE /\ ids' = (IF step = 4 THEN <<"invalid">> ELSE ids)
           /\ UNCHANGED allocated
Flight ==
  /\ dispatcher = "flight" /\ step < 3
  /\ ids' = (IF step < 2 THEN RequestOne ELSE RequestTwo)
  /\ allocated' = Len(ids')
Inspect ==
  /\ dispatcher = "debug" /\ step < 2
  /\ ids' = IF step = 0 THEN <<"", "">> ELSE SubSeq(Client, 3, 4)
  /\ UNCHANGED allocated
Next ==
  /\ UNCHANGED dispatcher /\ step' = step + 1
  /\ Fiber \/ Flight \/ Inspect
Spec == Init /\ [][Next]_vars

\* @ref LLP 0433#b1
FiberAllocation ==
  dispatcher \in Hosts /\ step > 0 =>
    /\ (step <= 3 => ids = <<"_r_0_", "_r_1_">> /\ allocated = 2)
    /\ (step = 4 => ids = <<"_r_2_", "_r_3_">>)
    /\ (step = 5 => ids = <<"invalid">>)
    /\ (step >= 4 => allocated = 4)

\* @ref LLP 0433#b2
FlightAllocation ==
  dispatcher = "flight" /\ step > 0 =>
    /\ allocated = 4
    /\ ids = (IF step = 3 THEN <<"_twoS_1_", "_twoS_2_", "_twoS_3_", "_twoS_4_">>
              ELSE <<"_oneS_1_", "_oneS_2_", "_oneS_3_", "_oneS_4_">>)

\* @ref LLP 0433#b3
InspectAllocation ==
  dispatcher = "debug" /\ step > 0 =>
    /\ allocated = 0
    /\ ids = (IF step = 1 THEN <<"", "">> ELSE <<"_r_2_", "_r_3_">>)
====
