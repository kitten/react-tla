---- MODULE TraceHostTargets ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
A == R.first
B == 1-A
Pic(i) == i=(IF R.flip THEN 1 ELSE 0)
Target(i) == IF i=1 THEN 3 ELSE IF R.flip THEN 1 ELSE 2
Owner(i) == IF Pic(i) THEN Target(i)-1 ELSE 0
Fmt(i) == IF Pic(i) THEN 2 ELSE 0
Tag(i) == IF Pic(i) THEN "img" ELSE "b"
Content(i) == IF i=0 THEN "a0" ELSE "b1"
Frame(i,k) == <<Target(i),"outer",i=0,Fmt(i),k>>
Save(i) == << <<"save",Frame(i,1),Owner(i),i>>, <<"restore",<<Owner(i),"",FALSE,Fmt(i),0>>>> >>
Attempt(i,k) == <<"attempt",Frame(i,k)>>
Edge(i) == <<Target(i),IF R.late THEN "resolved_model" ELSE "pending">>
Leaf(i) == <<Target(i),Tag(i),"outer,inner,leaf",Content(i)>>
Parent(i) == <<IF Pic(i) THEN "picture" ELSE "section",Tag(i),Content(i),IF i=0 THEN "0" ELSE "1">>

\* @ref LLP 0248#b9
TaskFrames ==
 /\ R.calls= <<0,1,A,B,B,A>>
 /\ R.events=Save(0) \o Save(1) \o <<Attempt(A,1),Attempt(B,1),Attempt(B,2),Attempt(A,2)>>

\* @ref LLP 0248#b9
LazyTargets ==
 /\ R.edges= <<Edge(0),Edge(1)>>
 /\ R.resolved=IF R.late THEN <<>> ELSE <<Target(B),Target(A)>>
 /\ R.values= <<Leaf(0),Leaf(1)>>

\* @ref LLP 0248#b9
CommittedHosts == R.dom= <<Parent(0),Parent(1)>>
====
