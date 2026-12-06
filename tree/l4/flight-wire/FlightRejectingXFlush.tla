------------------------ MODULE FlightRejectingXFlush ------------------------
\* LLP 0136: Ordinary Rejecting X over a healthy Node writable. The producer
\* has the regular and error queues of LLP 0135. A flush takes the LLP 0135
\* B2 cut of those two queues. The client is the LLP 0130 indexed controller
\* with two readers. The omissions are listed in LLP 0136 Model.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS N, DA, DB, Accepting, Fault

Readers == {"A", "B"}
D(r) == IF r = "A" THEN DA ELSE DB

\* Rows and cells are tagged pairs, so that every comparison is between tuples.
X == <<"X", 0>>
Root == <<"R", 0>>
E == <<"E", 0>>
Item(j) == <<"Y", j>>
Pend == <<"P", 0>>
Rej == <<"J", 0>>
Done == <<"D", 0>>
IsItem(x) == x[1] = "Y"
IsRegular(x) == x[1] # "E"
IsE(x) == x[1] = "E"
IsBound(b) == b # 0
Full == <<X, Root>> \o [j \in 1 .. N |-> Item(j)]

\* Stop 0 means no false sample before the regular loop ends. A stop at k
\* submits regular entries 1..k and then the first error entry.
Stops(len) == IF Accepting THEN {0} ELSE 0 .. len

VARIABLES prod, reg, err, wire, owed, rx, inst, rootSeen, itemsIn, buf, wi,
          closed, wAtE, F, cur, calls, bind

vars == <<prod, reg, err, wire, owed, rx, inst, rootSeen, itemsIn, buf, wi,
          closed, wAtE, F, cur, calls, bind>>

Client == <<rx, inst, rootSeen, itemsIn, buf, wi, closed, wAtE, F, cur, calls, bind>>

\* The first pass has queued X and then the root model (LLP 0130 B2). Each
\* yield reaction queues one regular entry; the rejection queues E.
Init ==
  /\ prod = 0 /\ reg = <<X, Root>> /\ err = <<>> /\ wire = <<>> /\ owed = -1
  /\ rx = 0 /\ inst = FALSE /\ rootSeen = FALSE /\ itemsIn = 0
  /\ buf = <<>> /\ wi = 0 /\ closed = FALSE /\ wAtE = -1 /\ F = -1
  /\ cur = [r \in Readers |-> 0] /\ calls = [r \in Readers |-> 0]
  /\ bind = [r \in Readers |-> <<>>]

Produce ==
  /\ prod <= N
  /\ IF prod < N THEN reg' = Append(reg, Item(prod + 1)) /\ UNCHANGED err
     ELSE err' = <<E>> /\ UNCHANGED reg
  /\ prod' = prod + 1
  /\ UNCHANGED <<wire, owed>> /\ UNCHANGED Client

\* One flush (LLP 0135 B2). Flush timing is free.
Flush ==
  /\ reg # <<>> \/ err # <<>>
  /\ \E k \in Stops(Len(reg)) :
       LET sub == IF k = 0 THEN reg ELSE SubSeq(reg, 1, k)
           kept == IF k = 0 THEN <<>> ELSE SubSeq(reg, k + 1, Len(reg))
           rest == IF Fault = "dropresidue" THEN <<>> ELSE kept
           cut == IF Fault = "errfirst" THEN err \o sub ELSE sub \o err
       IN /\ wire' = wire \o cut
          /\ reg' = rest
          /\ err' = <<>>
          /\ owed' = IF err # <<>> THEN Len(SelectSeq(kept, IsItem)) ELSE owed
  /\ UNCHANGED prod /\ UNCHANGED Client

\* E dispatch (ReactFlightClient.js:4182): latch, add a pending terminal at
\* the boundary, and reject every slot from the write index to the end.
ErrorLatch ==
  LET b1 == IF wi = Len(buf) THEN Append(buf, Pend) ELSE buf
      from == IF Fault = "stalew" THEN wi - 1 ELSE wi
  IN /\ closed' = TRUE
     /\ buf' = [i \in 1 .. Len(b1) |-> IF i > from THEN Rej ELSE b1[i]]
     /\ wi' = Len(b1) /\ wAtE' = wi /\ F' = Len(b1)

\* Item dispatch (ReactFlightClient.js:4106): no closed test.
Enqueue(j) ==
  IF Fault = "closedguard" /\ closed THEN UNCHANGED <<buf, wi>>
  ELSE /\ buf' = IF wi = Len(buf) THEN Append(buf, Item(j))
                 ELSE [buf EXCEPT ![wi + 1] = Item(j)]
       /\ wi' = wi + 1

\* Complete FIFO framing dispatches accepted rows in order (LLP 0100).
Dispatch ==
  /\ rx < Len(wire)
  /\ rx' = rx + 1
  /\ LET row == wire[rx + 1] IN
     CASE row = X -> inst' = TRUE /\ UNCHANGED <<rootSeen, itemsIn, buf, wi, closed, wAtE, F>>
       [] row = Root -> rootSeen' = TRUE /\ UNCHANGED <<inst, itemsIn, buf, wi, closed, wAtE, F>>
       [] IsItem(row) -> /\ itemsIn' = itemsIn + 1 /\ Enqueue(row[2])
                         /\ UNCHANGED <<inst, rootSeen, closed, wAtE, F>>
       [] OTHER -> /\ IF closed THEN UNCHANGED <<buf, wi, closed, wAtE, F>> ELSE ErrorLatch
                   /\ UNCHANGED <<inst, rootSeen, itemsIn>>
  /\ UNCHANGED <<prod, reg, err, wire, owed, cur, calls, bind>>

\* A no-argument next call (ReactFlightClient.js:4207). A reader exists only
\* after root observation.
Call(r) ==
  /\ rootSeen /\ calls[r] < D(r)
  /\ calls' = [calls EXCEPT ![r] = @ + 1]
  /\ IF cur[r] < Len(buf)
     THEN /\ bind' = [bind EXCEPT ![r] = Append(@, cur[r] + 1)]
          /\ cur' = [cur EXCEPT ![r] = @ + 1]
          /\ UNCHANGED buf
     ELSE IF closed
     THEN /\ bind' = [bind EXCEPT ![r] = Append(@, 0)]
          /\ cur' = IF Fault = "fastadvance" THEN [cur EXCEPT ![r] = @ + 1] ELSE cur
          /\ UNCHANGED buf
     ELSE /\ buf' = Append(buf, Pend)
          /\ bind' = [bind EXCEPT ![r] = Append(@, cur[r] + 1)]
          /\ cur' = [cur EXCEPT ![r] = @ + 1]
  /\ UNCHANGED <<prod, reg, err, wire, owed, rx, inst, rootSeen, itemsIn, wi,
                 closed, wAtE, F>>

Next == Produce \/ Flush \/ Dispatch \/ \E r \in Readers : Call(r)

Spec == Init /\ [][Next]_vars

\* The current outcome at one call site: the bound cell, or done/undefined.
Obs(r, i) == IF bind[r][i] = 0 THEN Done ELSE buf[bind[r][i]]
\* The cell law after the latch: items before E, the frontier, late items.
Predict(i) == IF i <= wAtE THEN Item(i) ELSE IF i <= F THEN Rej
              ELSE Item(wAtE + i - F)
Sites(r) == 1 .. Len(bind[r])

\* @ref LLP 0136#b3
WireShape ==
  LET regp == SelectSeq(wire, IsRegular) IN
  /\ regp = SubSeq(Full, 1, Len(regp))
  /\ Len(SelectSeq(wire, IsE)) <= 1
  /\ \A i \in 1 .. Len(wire) : IsE(wire[i]) => \E h \in 1 .. i - 1 : wire[h] = X

\* @ref LLP 0136#b3
OwedMatchesClient == wAtE >= 0 => owed >= 0 /\ wAtE = N - owed

\* @ref LLP 0136#b4
Storage ==
  /\ ~closed => /\ wi = itemsIn
                /\ \A i \in 1 .. Len(buf) : buf[i] = IF i <= wi THEN Item(i) ELSE Pend
  /\ closed => /\ wi = F + itemsIn - wAtE /\ Len(buf) = wi
               /\ \A i \in 1 .. Len(buf) : buf[i] = Predict(i)

\* @ref LLP 0136#b4
ObservationLaw ==
  \A r \in Readers :
    /\ Len(bind[r]) = calls[r]
    /\ SelectSeq(bind[r], IsBound) = [i \in 1 .. cur[r] |-> i]
    /\ cur[r] <= Len(buf)

\* With no owed item at E, every site has its LLP 0130 B9 outcome.
\* @ref LLP 0136#b5
PreservedWithoutOwed ==
  owed = 0 =>
    \A r \in Readers : \A i \in Sites(r) :
      bind[r][i] # 0 =>
        Obs(r, i) \in {Pend, IF bind[r][i] <= N THEN Item(bind[r][i]) ELSE Rej}

\* Witnesses. Each holds when no item is owed at E, and fails otherwise.
\* @ref LLP 0136#b5
NoEarlyRejection ==
  \A r \in Readers : \A i \in Sites(r) : Obs(r, i) = Rej => i > N

\* @ref LLP 0136#b5
NoItemAfterRejection ==
  \A r \in Readers : \A i, j \in Sites(r) :
    i < j /\ Obs(r, i) = Rej => ~IsItem(Obs(r, j))
=============================================================================
