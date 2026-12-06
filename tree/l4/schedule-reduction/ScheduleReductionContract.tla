---- MODULE ScheduleReductionContract ----
EXTENDS Integers, FiniteSets

CONSTANTS MaxSites, FanInBudget, Fault

VARIABLES n, pred, done, value
vars == <<n, pred, done, value>>
Sites == 1..n
Terminal == n + 1
Events == 1..Terminal

Graphs(k) ==
  {p \in [1..k -> SUBSET (1..k)] :
    \A i \in 1..k :
      /\ p[i] \subseteq 1..(i - 1)
      /\ FanInBudget = 0 \/ Cardinality(p[i]) <= FanInBudget}

Prereqs(i) == IF i = Terminal THEN Sites ELSE pred[i]
Owed(i, d) == i \in Events \ d /\ Prereqs(i) \subseteq d

Allowed(i, d) ==
  /\ Owed(i, d)
  /\ (Fault # "gate" \/ ~\E j \in Events : j < i /\ Owed(j, d))
  /\ (Fault # "stall" \/ i # Terminal)

Result(i, d, v) ==
  IF Fault = "wrong" THEN {}
  ELSE IF Fault = "history" THEN d \cup {i}
  ELSE {i} \cup UNION {v[j] : j \in Prereqs(i)}

Write(i, d, v) == [v EXCEPT ![i] = Result(i, d, v)]

Init ==
  /\ n \in 0..MaxSites
  /\ pred \in Graphs(n)
  /\ done = {}
  /\ value = [i \in Events |-> {}]

Next ==
  \E i \in Events :
    /\ Allowed(i, done)
    /\ done' = done \cup {i}
    /\ value' = Write(i, done, value)
    /\ UNCHANGED <<n, pred>>

Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

RECURSIVE Certificate(_)
Certificate(i) == {i} \cup UNION {Certificate(j) : j \in Prereqs(i)}

\* @ref LLP 0105#b3 @invariant INV-SCHEDULEDIAMOND
LocalDiamond ==
  \A i, j \in Events :
    (i # j /\ Owed(i, done) /\ Owed(j, done)) =>
      /\ Allowed(i, done) /\ Allowed(j, done)
      /\ Allowed(j, done \cup {i}) /\ Allowed(i, done \cup {j})
      /\ Write(j, done \cup {i}, Write(i, done, value)) =
         Write(i, done \cup {j}, Write(j, done, value))

\* @ref LLP 0105#b3 @invariant INV-SCHEDULECERTIFICATE
CertifiedCommits ==
  \A i \in Events :
    value[i] = IF i \in done THEN Certificate(i) ELSE {}

\* @ref LLP 0105#b4
FixtureDrains == <>(done = Events)
====
