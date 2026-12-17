---- MODULE TraceRejectionCuts ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
One == R.kind = "one"
Extra == R.kind = "extra"
Empty == R.kind = "empty"
Owed == R.late /\ R.pressure
Early == R.index < 2
Size == IF R.kind = "null" THEN 7 ELSE 5
Last == IF R.kind = "null" THEN "null" ELSE "empty"
N == IF One THEN 3 ELSE 4

\* @ref LLP 0136#b8
Submission ==
  /\ R.events = IF R.late THEN <<"error","pipe">> ELSE <<"pipe","error">>
  /\ R.writes = CASE One -> <<24,33>>
                [] Extra -> <<4094,59,5,5>>
                [] Owed -> <<4096,44,Size>>
                [] R.late -> <<4096,44+Size>>
                [] OTHER -> <<24,4096,20+Size>>
  /\ R.returns = [i \in DOMAIN R.writes |-> ~R.pressure \/
                (IF R.late THEN i>2 ELSE i=1)]
  /\ R.drains = IF R.pressure THEN IF R.late THEN <<2>> ELSE <<3>> ELSE <<>>

\* @ref LLP 0138#b9
PipeOrder ==
  /\ R.x[1] = IF One THEN "1" ELSE "text"
  /\ R.x[2] = IF One \/ Owed THEN "error" ELSE Last

\* @ref LLP 0139#b8
ReservedSuffix ==
  /\ Len(R.x) = N
  /\ R.x[N] = IF Early THEN "error" ELSE "done"
  /\ ~One => R.x[3] = IF Owed /\ ~Early THEN IF Empty THEN "done" ELSE Last ELSE "error"
  /\ R.z = IF Owed /\ Early /\ ~Empty THEN <<Last>> ELSE <<"done">>

\* @ref LLP 0130#b18
ReaderCells ==
  /\ Len(R.y) = N+1
  /\ R.y[1] = IF One THEN "1" ELSE "text"
  /\ R.y[2] = IF One \/ Owed THEN "error" ELSE Last
  /\ R.y[N] = IF Early THEN "error" ELSE "done"
  /\ ~One => R.y[3] = IF Owed /\ ~Early THEN IF Empty THEN "done" ELSE Last ELSE "error"
  /\ R.y[N+1] = IF Owed /\ Early /\ ~Empty THEN Last ELSE "done"
  /\ R.same = [i \in 1..(N+1) |-> i <= (IF Early THEN N ELSE IF One \/ (Owed /\ Empty) THEN 2 ELSE 3)
                       \/ (Owed /\ Early /\ ~Empty)]

\* @ref LLP 0140#b8
EmptyResidue ==
  LET start == << <<1,88,0>>, <<0,0,IF Extra THEN 30 ELSE 17>> >>
      err == <<1,69,25>>
      item == IF R.kind = "null" THEN <<1,0,4>> ELSE <<1,84,0>>
      rest == CASE One -> << <<1,0,1>>,err >>
              [] Extra -> << <<1,84,4080>>,err,item,<<2,0,2>> >>
              [] Empty /\ Owed -> << <<1,84,4080>>,err >>
              [] Owed -> << <<1,84,4080>>,err,item >>
              [] OTHER -> << <<1,84,4080>>,item,err >>
  IN /\ R.rows = start \o rest
     /\ R.residue = IF Owed /\ Empty THEN <<4,1,84,0>> ELSE <<0,0,0,0>>
====
