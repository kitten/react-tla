---- MODULE TraceRenderService ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
A == IF R.reverse THEN 1 ELSE 0
B == 1-A
Mid == ~R.late /\ R.first=A
Values == IF R.reverse THEN <<"pear","lime">> ELSE <<"lime","pear">>
At == IF Mid THEN 1 ELSE 2

\* @ref LLP 0162#b50
Registrations ==
 /\ R.reg=IF R.late THEN (IF R.mixed THEN << <<2,0>> >> ELSE << <<2,A>>,<<2,B>> >>)
           ELSE << <<0,A>>,<<0,A>>,<<0,A>> >> \o
             (IF R.mixed /\ B=1 /\ ~Mid THEN <<>> ELSE << <<At,B>> >>)
 /\ R.wake=[i \in DOMAIN R.reg |-> <<IF R.reg[i][2]=A THEN At ELSE 2,R.reg[i][2],i-1>>]

\* @ref LLP 0162#b50
StableReads ==
 /\ R.reads=(IF Mid THEN << <<1,A,Values[1]>> >> ELSE <<>>) \o << <<2,A,Values[1]>>,<<2,B,Values[2]>> >>
 /\ R.submit= << <<2,<<A,B>>,Values>> >>

\* @ref LLP 0111#b6
PrimaryCommit ==
 /\ R.commits= << <<2,Values>> >>
 /\ R.commits[1][2]=R.submit[1][3]
====
