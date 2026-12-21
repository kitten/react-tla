---- MODULE TraceSplitSource ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Stop == R.large /\ R.pressure=1
E(k,m,d,attached) == <<k,m,d,attached,TRUE>>
F(m,d,a) == E("flush",m,d,a)
Main == E("end0",0,1,TRUE)
Debug == E("end1",0,0,FALSE)
Prefix == <<F(1,1,FALSE),F(1,0,TRUE),F(IF R.large THEN 4 ELSE 2,5,TRUE)>>
H == IF R.halt THEN <<E("halt",IF Stop THEN 1 ELSE 0,1,FALSE)>> ELSE <<>>
D == IF R.delay THEN 0 ELSE 1
TransportSuffix == IF Stop THEN
 H \o (IF R.delay THEN <<F(1,1,FALSE)>> ELSE <<>>) \o
 <<E("drain0",1,D,FALSE),F(1,D,TRUE),E("end1",0,0,TRUE),<<"end0",0,0,TRUE,FALSE>>>>
 ELSE <<Main>> \o H \o (IF R.pressure=2 THEN <<E("drain1",0,1,FALSE)>> ELSE <<>>) \o
 <<F(0,1,FALSE),Debug>>
T == IF R.first=2 THEN 2 ELSE 3

\* @ref LLP 0095#b4
EndpointDebt ==
 /\ SubSeq(R.transport,1,3)=Prefix
 /\ \A i \in DOMAIN R.transport:
    LET e == R.transport[i] IN
    /\ e[1]="end0" => e[2]=0
    /\ e[1]="end1" => e[2]=0 /\ e[3]=0

\* @ref LLP 0119#b6
GreetingRead ==
 /\ R.listeners= <<1,0>>
 /\ R.backlog= <<R.buffered /\ R.first=0, R.buffered /\ R.first#0>>
 /\ R.logs= <<IF R.first=0 THEN 2 ELSE 1>>
 /\ R.reads= <<IF R.late THEN 4 ELSE IF R.first=2 THEN 3 ELSE 2>>

\* @ref LLP 0120#b6
WriterReturns ==
 R.outcomes= <<[i \in 1..(IF R.large THEN 3 ELSE 1) |-> R.pressure#1],
               [i \in 1..3 |-> R.pressure#2]>>

\* @ref LLP 0121#b6
LateValue ==
 ~R.halt => R.status="fulfilled" /\ R.callbacks= << <<T,"answer">>, <<4,"answer">> >>

\* @ref LLP 0122#b6
HaltRead == R.halt => R.status="halted" /\ R.callbacks= <<>>

\* @ref LLP 0123#b6
DrainOrder == SubSeq(R.transport,4,Len(R.transport))=TransportSuffix
====
