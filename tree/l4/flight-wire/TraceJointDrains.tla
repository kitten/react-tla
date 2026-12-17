---- MODULE TraceJointDrains ----
EXTENDS Integers, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Size == R.n+2
Discard == R.mode = "cancel"
Lost == R.fail /\ R.after

\* @ref LLP 0126#b16
ChainWrites ==
  /\ R.calls = Append([i \in 1..R.n |-> i],0)
  /\ R.order = IF R.first=0 THEN <<"bytes","iterator">> ELSE <<"iterator","bytes">>
  /\ R.returns = [i \in 1..3 |-> ~R.pressure]
  /\ R.drains = IF R.pressure THEN <<1,2>> ELSE <<>>

\* @ref LLP 0110#b7
CellService ==
  /\ R.samples = IF R.after THEN <<>> ELSE <<0>>
  /\ ~Discard => R.seen = [i \in 1..Size |->
     <<i-1, IF i<=R.n THEN i ELSE IF i=Size THEN -1 ELSE R.n>>]

\* @ref LLP 0129#b6
SiblingService ==
  /\ R.stages = IF R.after THEN <<>> ELSE <<IF R.first=0 THEN 0 ELSE Size,Size>>
  /\ Discard => R.seen = [i \in 1..Size |->
     <<i-1, IF i<=R.n THEN i ELSE IF i=Size THEN -1 ELSE R.n>>]

\* @ref LLP 0094#b7
ByteReads ==
  /\ R.terminal = IF R.fail THEN "error" ELSE IF Discard THEN "cancel" ELSE "done"
  /\ R.data = IF Lost THEN <<>> ELSE IF Discard THEN <<1>> ELSE <<1,2,3,4,5>>
  /\ R.lengths = CASE Lost -> <<>>
                   [] Discard -> <<1>>
                   [] R.after /\ R.mode="byob" -> <<2,2,1>>
                   [] OTHER -> <<1,2,1,1>>
====
