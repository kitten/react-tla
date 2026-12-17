---- MODULE TraceMixedBlobs ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
P == R.first=0
Extra == IF R.alias THEN 0 ELSE 2
N == 17+3*Extra
RootAt == IF P THEN 4+Extra ELSE 8+Extra
At(i) == IF R.late THEN N+1 ELSE i
Time(a,b) == At(IF P THEN a ELSE b)
Missing == R.alias /\ ~R.late

\* @ref LLP 0159#b40
BlobHolders ==
 /\ R.bytes[1]= <<63,65>> /\ R.bytes[2]= <<64,65>>
 /\ R.reads.base=At(RootAt) /\ R.reads.promise=Time(11+2*Extra,N)
 /\ Len(R.order)=N /\ R.order[RootAt]=(IF R.alias THEN "1:[" ELSE "2:[")
 /\ R.bytes[7]=IF Missing THEN <<>> ELSE <<63,65>>
 /\ R.bytes[8]=IF Missing THEN <<>> ELSE <<64,65>>

\* @ref LLP 0128#b6
YieldLeaves ==
 /\ R.reads.yield=Time(15+2*Extra,12+Extra) /\ R.reads.ready=Time(7+Extra,8+Extra)
 /\ R.bytes[3]= <<65,65>> /\ R.bytes[4]= <<65,65>>

\* @ref LLP 0127#b6
ReturnLeaves ==
 /\ R.order[IF P THEN 9+Extra ELSE 6]=(IF R.alias THEN "3:C" ELSE "4:C")
 /\ R.reads.return=Time(N,N-3-Extra) /\ R.reads.done=Time(9+Extra,8+Extra)
 /\ R.bytes[5]= <<66,65>>
 /\ R.bytes[6]= IF Missing THEN <<>> ELSE <<66,65>>

\* @ref LLP 0158#b38
AliasSites ==
 R.owners= <<1,2,3,4,5,IF Missing THEN 0 ELSE IF R.alias THEN 5 ELSE 6,
             IF Missing THEN 0 ELSE IF R.alias THEN 1 ELSE 7,
             IF Missing THEN 0 ELSE IF R.alias THEN 2 ELSE 8>>
====
