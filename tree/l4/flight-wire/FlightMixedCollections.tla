---- MODULE FlightMixedCollections ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Keys, RootHomes, Fault
ASSUME Keys \in Nat /\ RootHomes \subseteq BOOLEAN
VARIABLES winner, rooted, emitted, charges, receipts, done, inputs, results, handles, paths, slots, outcomes
vars == <<winner, rooted, emitted, charges, receipts, done, inputs, results,
          handles, paths, slots, outcomes>>

Owners == {"p", "q"}
Outlines == {"map", "set"}
LeafOwners == IF Keys = 0 THEN {} ELSE {"h1", "h2"}
Rows == Owners \cup Outlines \cup {"root"} \cup LeafOwners
Ordinary == Owners \cup {"root"}
Other(p) == IF p = "p" THEN "q" ELSE "p"
First(p) == IF p = "p" THEN "map" ELSE "set"
Second(p) == IF p = "p" THEN "set" ELSE "map"
Queue(p) == <<"root", First(p), Second(p), p, Other(p)>> \o
            (IF LeafOwners = {} THEN <<>> ELSE <<"h1", "h2">>)
Ordinals == 1..Keys
Home == IF rooted THEN "root" ELSE First(winner)
KeyRef(i) == <<Home, i>>
Constructor(c) == <<winner, c>>
Positions == 1..(Keys + Cardinality(LeafOwners))
Leaf(i) == IF i = Keys + 1 THEN "h1" ELSE "h2"
(* Home labels the first marker emission in this abstraction, not a
   by-value path or an owner dependency of the client handle. *)
Handle(h) == <<"strong", Home, h>>
Occurrences(r) ==
  CASE LeafOwners = {} -> <<>>
    [] r = "map" -> <<"h1", "h1", "h2", "h2">>  \* key then value
    [] r = "set" -> <<"h2", "h1">>
    [] r \in Owners \/ (r = "root" /\ rooted) -> <<"h1", "h2">>
    [] OTHER -> <<>>
Visits(r) == {Occurrences(r)[j] : j \in 1..Len(Occurrences(r))}

Emit ==
  /\ emitted < Len(Queue(winner))
  /\ LET r == Queue(winner)[emitted + 1] IN
       /\ emitted' = emitted + 1
       /\ charges' = [h \in LeafOwners |->
           charges[h] + (IF Fault = "recharge" THEN
             Cardinality({j \in 1..Len(Occurrences(r)) : Occurrences(r)[j] = h})
             ELSE IF h \in Visits(r) /\ charges[h] = 0 THEN 1 ELSE 0)]
  /\ UNCHANGED <<winner, rooted, receipts, done, inputs, results,
                 handles, paths, slots, outcomes>>

(* Each input has a distinct scalar position label and a reference whose
   body is identical at every key. Map pairs also carry an authored value. *)
Index(c, j) == IF c = "map" THEN j ELSE Cardinality(Positions) + 1 - j
Entry(c, j, bad) ==
  LET i == Index(c, j) IN
    IF i \in Ordinals THEN
      <<i, IF bad /\ Fault = "merge" THEN KeyRef(1) ELSE KeyRef(i),
        IF c = "map" THEN <<"value", i>> ELSE <<"member">> >>
    ELSE
      LET h == Leaf(i) IN
        <<i, IF bad /\ Fault = "split" /\ c = "set"
              THEN <<"copy", Home, h>>
              ELSE Handle(IF bad /\ Fault = "coalesce" THEN "h1" ELSE h),
          IF c = "map" THEN Handle(h) ELSE <<"member">> >>
List(c, bad) == [j \in Positions |-> Entry(c, j, bad)]
Reversed(s) == [j \in 1..Len(s) |-> s[Len(s) + 1 - j]]
(* SameValueZero on the reference fragment is equality of key references.
   Position labels are ghost data, not Map keys or Set members. *)
RECURSIVE InsertAll(_, _, _)
InsertAll(c, s, j) ==
  IF j = 0 THEN <<>>
  ELSE LET prefix == InsertAll(c, s, j - 1)
           entry == s[j]
           hits == {i \in 1..Len(prefix) : prefix[i][2] = entry[2]}
       IN IF hits = {} THEN Append(prefix, entry)
          ELSE IF c = "set" THEN prefix
          ELSE LET i == CHOOSE i \in hits : TRUE
               IN [prefix EXCEPT ![i][3] = entry[3]]
Written(c, early) ==
  LET s == IF early THEN <<>> ELSE inputs[c]
      ordered == IF Fault = "reverse" /\ c = "set" THEN Reversed(s) ELSE s
  IN InsertAll(c, ordered, Len(ordered))

Init ==
  /\ winner \in Owners
  /\ rooted \in RootHomes
  /\ emitted = 0
  /\ charges = [h \in LeafOwners |-> 0]
  /\ receipts = 0
  /\ done = {}
  /\ inputs = [c \in Outlines |-> <<>>]
  /\ results = [p \in Owners |-> [c \in Outlines |-> <<>>]]
  /\ handles = [p \in Owners |-> "unset"]
  /\ paths = [r \in Ordinary |-> <<>>]
  /\ slots = [r \in Ordinary |-> [h \in LeafOwners |-> "unset"]]
  /\ outcomes = [h \in LeafOwners |-> "unset"]

Receive ==
  /\ receipts < emitted
  /\ receipts' = receipts + 1
  /\ UNCHANGED <<winner, rooted, emitted, charges, done, inputs, results,
                 handles, paths, slots, outcomes>>

ResultReads(r) == IF r = winner /\ Fault = "debt" THEN LeafOwners ELSE {}

Prereqs(r) ==
  CASE r = "root" -> {}
    [] r \in Outlines -> IF r = Home THEN {} ELSE {Home}
    [] r = winner -> IF Fault = "early" THEN {} ELSE Outlines \cup ResultReads(r)
    [] r \in LeafOwners -> {}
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
  /\ slots' = IF r \in Ordinary THEN
       [slots EXCEPT ![r] = [h \in LeafOwners |->
         IF h \in Visits(r) THEN Handle(h) ELSE "unset"]]
       ELSE slots
  /\ outcomes' = IF r \in LeafOwners THEN [outcomes EXCEPT ![r] = "equal"]
                  ELSE outcomes
  /\ results' =
      IF r = winner THEN
        [results EXCEPT ![r] = [c \in Outlines |->
                            <<Constructor(c), Written(c, c \notin done)>>]]
      ELSE IF r = Other(winner) THEN
        [results EXCEPT ![r] = [c \in Outlines |->
          <<IF Fault = "copy" THEN <<r, c>> ELSE results[winner][c][1],
            results[winner][c][2]>>]]
      ELSE results
  /\ UNCHANGED <<winner, rooted, emitted, charges, receipts>>

Work == \E r \in Rows : Commit(r)
Next == Emit \/ Receive \/ Work
Spec == Init /\ [][Next]_vars /\ WF_vars(Emit) /\ WF_vars(Receive) /\ WF_vars(Work)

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
       /\ \A j \in Positions :
            LET i == Index(c, j) IN
              i \in Ordinals => results[p][c][2][j][2] = KeyRef(i)

\* @ref LLP 0117#b1 @invariant INV-MIXEDCHARGE
HandleCharge ==
  \A h \in LeafOwners :
    LET seen == {j \in 1..emitted : h \in Visits(Queue(winner)[j])} IN
      /\ charges[h] = (IF seen = {} THEN 0 ELSE 1)
      /\ seen # {} => Queue(winner)[CHOOSE j \in seen : \A k \in seen : j <= k] = Home

\* @ref LLP 0117#b2 @invariant INV-MIXEDNODEBT
NoSettlementDebt ==
  LET ready == {Queue(winner)[j] : j \in 1..receipts} \ done IN
  /\ \A c \in Outlines \cap ready :
       (c = Home \/ Home \in done) => Prereqs(c) \subseteq done
  /\ winner \in ready /\ Outlines \subseteq done => Prereqs(winner) \subseteq done

\* @ref LLP 0117#b2 @invariant INV-MIXEDHANDLES
HandleRoles ==
  /\ \A h \in LeafOwners \cap done : outcomes[h] = "equal"
  /\ \A r \in Ordinary \cap done : \A h \in Visits(r) : slots[r][h] = Handle(h)
  /\ \A p \in Owners \cap done, c \in Outlines, j \in Positions :
       LET i == Index(c, j) IN
       i \notin Ordinals =>
         /\ results[p][c][2][j][2] = Handle(Leaf(i))
         /\ c = "map" => results[p][c][2][j][3] = Handle(Leaf(i))

\* @ref LLP 0117#b3 @invariant INV-MIXEDPAYLOAD
Payload ==
  \A p \in Owners \cap done, c \in Outlines :
    LET s == results[p][c][2] IN
      /\ Len(s) = Cardinality(Positions)
      /\ \A j \in Positions :
           /\ s[j][1] = List(c, FALSE)[j][1]
           /\ s[j][3] = List(c, FALSE)[j][3]
           /\ Index(c, j) \in Ordinals =>
                /\ s[j][2][1] = Home
                /\ s[j][2][2] \in Ordinals

\* @ref LLP 0117#b3 @invariant INV-MIXEDALIASES
AliasPartition ==
  /\ "root" \in done => handles["p"] # handles["q"]
  /\ \A r \in Ordinary \cap done, p \in Owners \cap done,
        c \in Outlines, j \in Positions : \A i \in 1..Len(paths[r]) :
       (paths[r][i] = results[p][c][2][j][2]) <=> (i = Index(c, j))
  /\ \A p, q \in Owners \cap done, c, d \in Outlines :
       /\ (results[p][c][1] = results[q][d][1]) <=> (c = d)
       /\ \A i, j \in Positions :
            (results[p][c][2][i][2] = results[q][d][2][j][2]) <=>
            (Index(c, i) = Index(d, j))

  /\ \A r \in Ordinary \cap done : \A h \in Visits(r),
        p \in Owners \cap done, c \in Outlines, j \in Positions :
       LET i == Index(c, j) IN
       (slots[r][h] = results[p][c][2][j][2]) <=>
         (i \notin Ordinals /\ h = Leaf(i))

\* @ref LLP 0117#b3 @invariant INV-MIXEDCOMPLETES
Completes == <>(done = Rows)
====
