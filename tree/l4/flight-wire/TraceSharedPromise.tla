---- MODULE TraceSharedPromise ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLES idx, cursor, edges
R == Runs[idx]
Base == IF R.ledger THEN 3 ELSE 0
Cross == R.layout=3
Home == IF R.layout \in {0,3} THEN Base ELSE Base+1
Owner(i) == IF ~Cross THEN Home ELSE IF i<=2 THEN Base+2 ELSE Base+3
Uses == IF Cross THEN 5 ELSE 2
Start == /\ idx \in DOMAIN Runs /\ cursor=0 /\ edges={}
Next ==
  /\ cursor < Uses-1
  /\ cursor'=cursor+1 /\ UNCHANGED idx
  /\ edges'=edges \cup {R.refs[cursor+1][1]}

\* @ref LLP 0164#b14
FirstVisit ==
 /\ R.p=Home+1
 /\ R.tasks = << <<R.p,1,Home>> >>
 /\ R.visits = IF Cross THEN <<Base+2,Base+2,Base,Base+3,Base+3>> ELSE <<Home,Home>>
 /\ R.refs = [i \in 1..(Uses-1) |-> <<Owner(i),R.p>>]

\* @ref LLP 0164#b14
LedgerReferences ==
 /\ edges={Owner(i): i \in 1..cursor}
 /\ cursor=Uses-1 =>
    /\ R.edges = IF ~R.ledger THEN <<>> ELSE IF Cross THEN << <<5,4>>,<<6,4>> >>
                 ELSE << <<Home,R.p>> >>
    /\ ~R.total

\* @ref LLP 0164#b14
SharedReads ==
 /\ R.aliases = [i \in 1..Uses |-> TRUE]
 /\ R.results = [i \in 1..Uses |-> TRUE]
====
