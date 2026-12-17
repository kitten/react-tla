---- MODULE TraceMixedCallbacks ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
D == R.dev
B == R.reverse
N == R.readers
Y(i,k,j) == <<i,k,j,IF i=0 THEN 0 ELSE 1>>
Early(i,j) == IF D THEN <<Y(i,0,j),Y(i,2,j)>> ELSE <<Y(i,0,j),Y(i,1,j),Y(i,2,j)>>
One(j) == Early(0,j) \o IF D THEN <<Y(0,1,j)>> ELSE <<>>
Many(j) ==
 IF N=0 THEN <<>> ELSE
 Early(1,j) \o (IF N=2 THEN Early(2,j) ELSE <<>>) \o
 (IF D THEN [i \in 1..N |-> Y(i,1,j)] ELSE <<>>)
Close(i,j) == <<Y(i,3,j),Y(i,4,j)>>
Ends(j) == IF N=0 THEN <<>> ELSE Close(1,j)
Late ==
 IF N<2 THEN <<>> ELSE IF D THEN
 <<Y(2,3,22), Y(3,0,22), Y(3,2,22), Y(2,4,22), Y(3,1,22)>> \o Close(3,22)
 ELSE Close(2,22) \o <<Y(3,0,22),Y(3,1,22)>> \o Close(3,22) \o <<Y(3,2,22)>>

\* @ref LLP 0141#b14
ServiceJobs == R.jobs= << <<0,17,~D>>, <<1,17,FALSE>>, <<2,17,FALSE>> >>

\* @ref LLP 0161#b30
HolderWake ==
 R.roots= (IF D THEN << <<0,6>>,<<2,6>>,<<1,6>>,<<3,17>>,<<4,17>>,<<3,17>>,<<5,17>> >>
           ELSE << <<0,6>>,<<1,6>>,<<2,6>>,<<3,17>>,<<4,17>>,<<5,17>>,<<3,17>> >>) \o << <<6,22>> >>

\* @ref LLP 0160#b12
CellWake ==
 R.callbacks= (IF B THEN Many(9) \o One(12) \o Close(0,19) \o Ends(21)
                ELSE One(9) \o Many(12) \o Ends(19) \o Close(0,21)) \o Late

\* @ref LLP 0156#b48
ControllerOrder ==
 R.tags=IF B THEN <<"4:x","5:X","5:{","4:{","4:C","5:C">>
         ELSE <<"4:x","5:X","4:{","5:{","5:C","4:C">>

\* @ref LLP 0157#b30
ReaderOwners ==
 /\ R.counts= <<2,2>> /\ R.factories=1
 /\ R.owners=IF N=0 THEN <<0>> ELSE IF N=1 THEN <<0,1>> ELSE <<0,1,1,1>>
====
