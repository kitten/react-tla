---- MODULE TraceSurplusSource ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Count == Len(R.widths)
DefCount(i) == R.widths[i]
ReturnDefs == IF R.kind=3 THEN 2 ELSE IF R.kind=2 THEN 1 ELSE 0
ReturnKind == IF R.kind=3 THEN "ref" ELSE IF R.kind=2 THEN "text" ELSE "plain"
WriterId == 2+R.widths[1]+(IF Count=1 THEN 0 ELSE R.widths[2])
UnitsAt(i) == IF R.entries[i].pair THEN 2 ELSE 1
Layout == INSTANCE FlightSurplusEntryRows WITH M <- Count, Recs <- 1..Count,
  Ret <- ReturnKind, PW <- DefCount, RetP <- ReturnDefs, U <- WriterId, Units <- UnitsAt
Rows == Layout!Done
Entries == R.entries
Refs(s) == {s[i] : i \in DOMAIN s}
Tag(e) == CASE e.role="X" -> 120 [] e.role="T" -> 84 [] e.role="C" -> 67 [] OTHER -> 0

\* @ref LLP 0179#b7
LayoutMatch ==
 /\ Len(Entries) = Rows
 /\ \A i \in 1..Rows :
    LET e == Entries[i]
        target == Layout!EntryRow(i)
    IN /\ e.id=target.id /\ e.role=target.k
       /\ Refs(e.refs)=target.refs /\ Len(e.refs)=Cardinality(target.refs)
       /\ e.start = IF i=1 THEN 0 ELSE Entries[i-1].end
       /\ e.end > e.start

\* @ref LLP 0178#b8
SentPrefix ==
 /\ Len(R.bounds)=Len(R.returns)
 /\ R.bounds[Len(R.bounds)][2]=Entries[Rows].end
 /\ \A i \in DOMAIN R.bounds :
    /\ R.bounds[i][1] = IF i=1 THEN Entries[2].end ELSE Entries[Rows].end
    /\ R.bounds[i][2] <= R.bounds[i][1]
    /\ R.bounds[i][2] > (IF i=1 THEN 0 ELSE R.bounds[i-1][2])
 /\ R.drains = IF R.pressure THEN [i \in 1..(Count+IF ReturnDefs>0 THEN 1 ELSE 0) |-> 2*i+1] ELSE <<>>
 /\ \A i \in DOMAIN R.drains : ~R.returns[R.drains[i]]
 /\ R.dispatch = [i \in 1..Rows |-> <<Entries[i].id,Tag(Entries[i])>>]

Late == R.mode=2
Allocated == CASE R.mode \in {0,3} -> Count+3
                  [] R.mode=4 -> Count+2
                  [] OTHER -> Count+1
Initial == IF R.mode=3 THEN Count+1 ELSE Allocated
IssuedAt(i) == CASE Late -> i-1
                   [] i<=Initial -> 0
                   [] R.mode=3 -> 1
                   [] OTHER -> i-1
Answered(i) == IF Late THEN 0 ELSE Cardinality({a \in 1..Count : Layout!ELast(a)<i})

\* @ref LLP 0176#b13
Controller ==
 /\ R.prefix = [i \in 1..Rows |-> <<i-1,Answered(i)>>]
 /\ R.controller = [i \in 1..(Count+1) |->
       <<IF i<=Count THEN "item" ELSE "close",i-1,IF Late THEN i-1 ELSE IF i=1 THEN Initial ELSE Allocated,FALSE>>]
 /\ R.reads = [i \in 1..(Count+3) |->
     IF Late THEN <<IF i>Count+1 THEN Count+1 ELSE i-1,Count+1,Count+1,TRUE>>
     ELSE IF i<=Allocated THEN <<i-1,0,i-1,FALSE>>
     ELSE <<Allocated,IF R.mode=4 THEN Allocated ELSE Count,Allocated,TRUE>>]

\* @ref LLP 0155#b20
Surplus ==
  /\ R.atIssue=[i \in 1..(Count+3) |-> IssuedAt(i)]
  /\ R.answers = [i \in 1..(Count+3) |-> <<i-1,i<=Count+1 \/ i>Allocated>>]
====
