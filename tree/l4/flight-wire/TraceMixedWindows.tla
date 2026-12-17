---- MODULE TraceMixedWindows ----
EXTENDS Naturals, Sequences
CONSTANT Cases
VARIABLE idx
Start == idx \in DOMAIN Cases
Hold == UNCHANGED idx
R == Cases[idx]

\* @ref LLP 0242#b5
BinaryOwner ==
  /\ R.reservations = << <<1,1>>, <<2,3>>, <<3,5>>, <<6,2>>, <<7,4>> >>
  /\ R.emissions = << <<1,2,2>>, <<2,3,4>>, <<3,4,6>>, <<6,7,3>>, <<7,8,5>>,
                      <<5,8,2>>, <<5,8,4>> >>
  /\ R.owned = << <<1,"absent">>, <<2,"absent">>, <<3,"absent">>,
                  <<6,"absent">>, <<7,"absent">>, <<5,"fulfilled">>, <<5,"fulfilled">> >>

\* @ref LLP 0097#b3
WindowPlacement ==
  /\ R.aliases = <<TRUE,TRUE,TRUE>>
  /\ Len(R.windows) = 7
  /\ \A j \in DOMAIN R.windows :
       LET w == R.windows[j]
           reused == ~w[5] /\ (R.mode # "bytes" \/ w[6]) /\ w[3] % w[4] = 0
       IN /\ w[2] = reused
          /\ w[1] = IF reused THEN w[3] ELSE 0
          /\ w[8] = IF w[6] THEN <<>> ELSE [i \in 1..16 |-> i]
          /\ w[7] = IF reused THEN 246 ELSE IF w[6] THEN 0 ELSE 16
====
