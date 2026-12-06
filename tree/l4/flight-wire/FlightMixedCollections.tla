---- MODULE FlightMixedCollections ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Keys, RootHomes, Fault
ASSUME Keys \in Nat /\ RootHomes \subseteq BOOLEAN
VARIABLES winner, rooted, receipts, done, inputs, results, handles, paths
vars == <<winner, rooted, receipts, done, inputs, results, handles, paths>>

Owners == {"p", "q"}
Outlines == {"map", "set"}
Rows == Owners \cup Outlines \cup {"root"}
Ordinary == Owners \cup {"root"}
Other(p) == IF p = "p" THEN "q" ELSE "p"
First(p) == IF p = "p" THEN "map" ELSE "set"
Second(p) == IF p = "p" THEN "set" ELSE "map"
Queue(p) == <<"root", First(p), Second(p), p, Other(p)>>
Ordinals == 1..Keys
Home == IF rooted THEN "root" ELSE First(winner)
KeyRef(i) == <<Home, i>>
Constructor(c) == <<winner, c>>

(* Each input has a distinct scalar position label and a reference whose
   body is identical at every key. Map pairs also carry an authored value. *)
Index(c, j) == IF c = "map" THEN j ELSE Keys + 1 - j
Entry(c, j, bad) ==
  LET i == Index(c, j) IN
    <<i, IF bad /\ Fault = "merge" THEN KeyRef(1) ELSE KeyRef(i),
      IF c = "map" THEN <<"value", i>> ELSE <<"member">> >>
List(c, bad) == [j \in Ordinals |-> Entry(c, j, bad)]
Reversed(s) == [j \in 1..Len(s) |-> s[Len(s) + 1 - j]]
Written(c, early) ==
  LET s == IF early THEN <<>> ELSE inputs[c] IN
    IF Fault = "reverse" /\ c = "set" THEN Reversed(s) ELSE s

Init ==
  /\ winner \in Owners
  /\ rooted \in RootHomes
  /\ receipts = 0
  /\ done = {}
  /\ inputs = [c \in Outlines |-> <<>>]
  /\ results = [p \in Owners |-> [c \in Outlines |-> <<>>]]
  /\ handles = [p \in Owners |-> "unset"]
  /\ paths = [r \in Ordinary |-> <<>>]

Receive ==
  /\ receipts < 5
  /\ receipts' = receipts + 1
  /\ UNCHANGED <<winner, rooted, done, inputs, results, handles, paths>>

Prereqs(r) ==
  CASE r = "root" -> {}
    [] r \in Outlines -> IF r = Home THEN {} ELSE {Home}
    [] r = winner -> IF Fault = "early" THEN {} ELSE Outlines
    [] OTHER -> {winner}

Commit(r) ==
  /\ r \in {Queue(winner)[j] : j \in 1..receipts} \ done
  /\ Prereqs(r) \subseteq done
  /\ done' = done \cup {r}
  /\ inputs' = IF r \in Outlines THEN [inputs EXCEPT ![r] = List(r, TRUE)]
                 ELSE inputs
  /\ handles' = IF r = "root"
                 THEN [p \in Owners |-> IF Fault = "rebind" THEN Other(p) ELSE p]
                 ELSE handles
  /\ paths' = IF r \in Owners \/ (r = "root" /\ rooted)
               THEN [paths EXCEPT ![r] = [i \in Ordinals |-> KeyRef(i)]]
               ELSE paths
  /\ results' =
      IF r = winner THEN
        [results EXCEPT ![r] = [c \in Outlines |->
                            <<Constructor(c), Written(c, c \notin done)>>]]
      ELSE IF r = Other(winner) THEN
        [results EXCEPT ![r] = [c \in Outlines |->
          <<IF Fault = "copy" THEN <<r, c>> ELSE results[winner][c][1],
            results[winner][c][2]>>]]
      ELSE results
  /\ UNCHANGED <<winner, rooted, receipts>>

Work == \E r \in Rows : Commit(r)
Next == Receive \/ Work
Spec == Init /\ [][Next]_vars /\ WF_vars(Receive) /\ WF_vars(Work)

\* @ref LLP 0117#b2 @invariant INV-MIXEDREADY
WriterReady ==
  /\ \A c \in Outlines \cap done : c = Home \/ Home \in done
  /\ winner \in done => Outlines \subseteq done
  /\ Other(winner) \in done => winner \in done

\* @ref LLP 0117#b2 @invariant INV-MIXEDBINDING
RoleBinding ==
  /\ "root" \in done => \A p \in Owners : handles[p] = p
  /\ \A p \in Owners \cap done, c \in Outlines :
       /\ results[p][c][1] = Constructor(c)
       /\ \A j \in Ordinals :
            results[p][c][2][j][2] = KeyRef(Index(c, j))

\* @ref LLP 0117#b3 @invariant INV-MIXEDPAYLOAD
Payload ==
  \A p \in Owners \cap done, c \in Outlines :
    LET s == results[p][c][2] IN
      /\ Len(s) = Keys
      /\ \A j \in Ordinals :
           /\ s[j][1] = List(c, FALSE)[j][1]
           /\ s[j][3] = List(c, FALSE)[j][3]
           /\ s[j][2][1] = Home
           /\ s[j][2][2] \in Ordinals

\* @ref LLP 0117#b3 @invariant INV-MIXEDALIASES
AliasPartition ==
  /\ "root" \in done => handles["p"] # handles["q"]
  /\ \A r \in Ordinary \cap done, p \in Owners \cap done,
        c \in Outlines, j \in Ordinals : \A i \in 1..Len(paths[r]) :
       (paths[r][i] = results[p][c][2][j][2]) <=> (i = Index(c, j))
  /\ \A p, q \in Owners \cap done, c, d \in Outlines :
       /\ (results[p][c][1] = results[q][d][1]) <=> (c = d)
       /\ \A i, j \in Ordinals :
            (results[p][c][2][i][2] = results[q][d][2][j][2]) <=>
            (Index(c, i) = Index(d, j))

\* @ref LLP 0117#b3 @invariant INV-MIXEDCOMPLETES
Completes == <>(done = Rows)
====
