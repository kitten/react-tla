------------------------ MODULE FlightRepeatableReaders ------------------------
\* LLP 0157: a successful repeatable X handle with several readers beside a
\* single-shot handle in one merged regular word. One slot array, write index
\* and latch per handle; one cursor per reader. Abstract client model only.
\* The omissions are listed in LLP 0157 B9.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS Profile

ASSUME Profile \in {"main", "alt", "zero"}

\* The author and the call program, fixed before scheduling. Handle 1 is a
\* repeatable X with NR(1) factory readers. Handle 2 is a single-shot x with
\* one reader. N(h) items, then the return at T(h) = N(h) + 1.
Handles == {1, 2}
NR(h) == IF h = 2 THEN 1
         ELSE CASE Profile = "main" -> 3 [] Profile = "alt" -> 2 [] OTHER -> 2
N(h) == CASE Profile = "main" -> 1
          [] Profile = "alt" -> IF h = 1 THEN 2 ELSE 0
          [] OTHER -> 0
T(h) == N(h) + 1
Calls(h, r) ==
  CASE Profile = "main" -> IF h = 1 THEN (CASE r = 1 -> 3 [] r = 2 -> 3 [] OTHER -> 1) ELSE 3
    [] Profile = "alt" -> IF h = 1 THEN (IF r = 1 THEN 1 ELSE 4) ELSE 2
    [] OTHER -> IF h = 1 THEN (IF r = 1 THEN 0 ELSE 2) ELSE 0
Pairs == {<<h, r>> : h \in Handles, r \in 1 .. 4}
Readers == {p \in Pairs : p[2] <= NR(p[1])}

Max(S) == CHOOSE m \in S : \A x \in S : x <= m

\* Cell contents. A designated item or return keeps its own tag; a reserved
\* surplus cell gets done at C.
Pend == <<"pend", 0, 0>>
Done == <<"done", 0, 0>>
Item(h, k) == <<"item", h, k>>
Ret(h) == <<"ret", h, 0>>
Cert(h, k) == IF k <= N(h) THEN Item(h, k) ELSE IF k = T(h) THEN Ret(h) ELSE Done

\* A call site: a buffer cell of the handle, or a fast-path chunk that only
\* this invocation (reader, ordinal) owns.
Cell(h, i) == <<"cell", h, i, 0>>
Fast(p, k) == <<"fast", p[1], p[2], k>>

VARIABLES rootDone, pos, wire, rcv, rootSeen, buf, wi, latched, lenC,
          cur, calls, sel, late

prod == <<rootDone, pos, wire>>
client == <<rcv, rootSeen, buf, wi, latched, lenC, cur, calls, sel, late>>
vars == <<prod, client>>

\* The root walk queues both start rows and then the root. Each later job
\* of a handle adds its next same-ID row, an item or C; rows of the two
\* handles merge in any job order (LLP 0156 B4). Flush cuts are omitted:
\* the regular FIFO keeps this order (LLP 0135).
RootWalk ==
  /\ ~rootDone
  /\ rootDone' = TRUE
  /\ wire' = <<<<"start", 1, 0>>, <<"start", 2, 0>>, <<"root", 0, 0>>>>
  /\ UNCHANGED pos /\ UNCHANGED client

Emit(h) ==
  /\ rootDone /\ pos[h] < T(h)
  /\ pos' = [pos EXCEPT ![h] = pos[h] + 1]
  /\ wire' = Append(wire, IF pos[h] < N(h) THEN <<"item", h, pos[h] + 1>> ELSE <<"term", h, T(h)>>)
  /\ UNCHANGED rootDone /\ UNCHANGED client

Fill(b, w, v) == IF w = Len(b) THEN Append(b, v) ELSE [b EXCEPT ![w + 1] = v]
CloseLoop(b, w) == [j \in 1 .. Len(b) |-> IF j > w THEN Done ELSE b[j]]

\* Dispatch in word order. An item fills the next reserved cell in place or
\* appends at the boundary. C sets the latch, fills the terminal at T and
\* gives every reserved cell after it done (ReactFlightClient.js:4096-4190).
Dispatch ==
  /\ rcv < Len(wire)
  /\ LET r == wire[rcv + 1] IN
     /\ rcv' = rcv + 1
     /\ rootSeen' = (rootSeen \/ r[1] = "root")
     /\ IF r[1] \in {"item", "term"}
        THEN LET h == r[2]
                 b1 == Fill(buf[h], wi[h], IF r[1] = "item" THEN Item(h, r[3]) ELSE Ret(h))
             IN /\ buf' = [buf EXCEPT ![h] = IF r[1] = "term" THEN CloseLoop(b1, wi[h] + 1) ELSE b1]
                /\ wi' = [wi EXCEPT ![h] = IF r[1] = "term" THEN Len(buf'[h]) ELSE wi[h] + 1]
                /\ latched' = IF r[1] = "term" THEN latched \cup {h} ELSE latched
                /\ lenC' = IF r[1] = "term" THEN [lenC EXCEPT ![h] = Len(buf'[h])] ELSE lenC
        ELSE UNCHANGED <<buf, wi, latched, lenC>>
     /\ UNCHANGED <<cur, calls, sel, late>>
  /\ UNCHANGED prod

\* A reader calls once the root is observed. Its own cursor selects the next
\* cell. At the open boundary the call reserves one pending cell; a second
\* reader at that index takes the same cell. At the closed boundary the call
\* gets a new done chunk and its cursor stays (ReactFlightClient.js:4200-4226).
Call(p) ==
  /\ rootSeen /\ calls[p] < Calls(p[1], p[2])
  /\ LET h == p[1]
         k == calls[p] + 1
         fast == cur[p] = Len(buf[h]) /\ h \in latched
         grow == cur[p] = Len(buf[h]) /\ h \notin latched
     IN /\ calls' = [calls EXCEPT ![p] = k]
        /\ sel' = [sel EXCEPT ![p] = Append(sel[p], IF fast THEN Fast(p, k) ELSE Cell(h, cur[p] + 1))]
        /\ cur' = IF fast THEN cur ELSE [cur EXCEPT ![p] = cur[p] + 1]
        /\ buf' = IF grow THEN [buf EXCEPT ![h] = Append(buf[h], Pend)] ELSE buf
        /\ late' = IF h \in latched THEN [late EXCEPT ![p] = late[p] \cup {k}] ELSE late
  /\ UNCHANGED <<rcv, rootSeen, wi, latched, lenC>>
  /\ UNCHANGED prod

Init ==
  /\ rootDone = FALSE /\ pos = [h \in Handles |-> 0] /\ wire = <<>>
  /\ rcv = 0 /\ rootSeen = FALSE
  /\ buf = [h \in Handles |-> <<>>] /\ wi = [h \in Handles |-> 0]
  /\ latched = {} /\ lenC = [h \in Handles |-> 0]
  /\ cur = [p \in Readers |-> 0] /\ calls = [p \in Readers |-> 0]
  /\ sel = [p \in Readers |-> <<>>] /\ late = [p \in Readers |-> {}]

Producer == RootWalk \/ \E h \in Handles : Emit(h)
Next == Producer \/ Dispatch \/ \E p \in Readers : Call(p)

\* Producer, delivery and call service are premises, not source facts.
Fairness == WF_vars(Producer) /\ WF_vars(Dispatch) /\ \A p \in Readers : WF_vars(Call(p))
SafetySpec == Init /\ [][Next]_vars
Spec == SafetySpec /\ Fairness

Outcome(p, k) ==
  LET s == sel[p][k] IN
  IF s[1] = "fast" THEN Done
  ELSE IF s[3] <= Len(buf[s[2]]) THEN buf[s[2]][s[3]] ELSE <<"none", p[1], k>>
Completed ==
  \A p \in Readers : calls[p] = Calls(p[1], p[2]) /\ \A k \in 1 .. calls[p] : Outcome(p, k) # Pend
CursorsOf(h) == {cur[p] : p \in {q \in Readers : q[1] = h}}

\* One slot array per handle, shared by its readers. While open, its length
\* is the maximum of the write index and the cursors, not a sum. After the
\* latch the length is fixed, at least T, and each cursor stops there.
\* @ref LLP 0157#b4
Storage ==
  \A h \in Handles :
    IF h \notin latched
    THEN /\ Len(buf[h]) = Max({wi[h]} \cup CursorsOf(h))
         /\ \A p \in Readers : p[1] = h => cur[p] = calls[p]
    ELSE /\ Len(buf[h]) = lenC[h] /\ lenC[h] >= T(h) /\ wi[h] = lenC[h]
         /\ \A p \in Readers : p[1] = h =>
              cur[p] = IF calls[p] < lenC[h] THEN calls[p] ELSE lenC[h]

\* Call k of any reader selects cell k, or a fast-path chunk only after the
\* latch and only past the fixed length, which is at least T.
\* @ref LLP 0157#b4
SiteLaw ==
  \A p \in Readers : \A k \in 1 .. calls[p] :
    \/ sel[p][k] = Cell(p[1], k)
    \/ /\ sel[p][k] = Fast(p, k) /\ p[1] \in latched
       /\ k > lenC[p[1]] /\ k > T(p[1])

\* Every reader that makes call k <= T gets the same designated cell.
\* @ref LLP 0157#b5
SharedDesignated ==
  \A p, q \in Readers :
    p[1] = q[1] =>
      \A k \in 1 .. T(p[1]) :
        k <= calls[p] /\ k <= calls[q] => sel[p][k] = sel[q][k]

\* A handle with one reader never reads a retained cell after its latch
\* (LLP 0155 B5). The witness below shows that this fails for two readers.
\* @ref LLP 0157#b5
SingleReaderNoRetainedRead ==
  \A p \in Readers : NR(p[1]) = 1 =>
    \A k \in late[p] : sel[p][k] = Fast(p, k) \/ k <= T(p[1])

\* Each call settles with the certified outcome at its own ordinal.
\* @ref LLP 0157#b5
CursorAgrees ==
  \A p \in Readers : \A k \in 1 .. calls[p] : Outcome(p, k) \in {Pend, Cert(p[1], k)}

\* @ref LLP 0157#b5
CompletedAgrees ==
  Completed => \A p \in Readers : \A k \in 1 .. calls[p] : Outcome(p, k) = Cert(p[1], k)

\* @ref LLP 0157#b6
EventuallyCompletes == <>Completed

\* @ref LLP 0157#b23
TerminalAtClose ==
  \A p \in Readers :
    T(p[1]) <= calls[p] =>
      /\ sel[p][T(p[1])] = Cell(p[1], T(p[1]))
      /\ Outcome(p, T(p[1])) = IF p[1] \in latched THEN Ret(p[1]) ELSE Pend

\* @ref LLP 0157#b23
SurplusAtClose ==
  \A p \in Readers : \A k \in (T(p[1]) + 1) .. calls[p] :
    LET h == p[1] IN
    IF sel[p][k] = Fast(p, k)
    THEN h \in latched /\ k > lenC[h] /\ Outcome(p, k) = Done
    ELSE /\ sel[p][k] = Cell(h, k) /\ k <= Len(buf[h])
         /\ Outcome(p, k) = IF h \in latched THEN Done ELSE Pend

\* Witnesses. A violation shows the abstract scenario is reachable in this
\* model, not that a concrete author and schedule produce it.
\* A call after the latch reads a surplus cell that another reader reserved.
NoLateRetainedRead ==
  \A p \in Readers : \A k \in late[p] : sel[p][k] = Fast(p, k) \/ k <= T(p[1])
\* Two readers share the retained cell of one surplus ordinal.
NoSharedSurplus ==
  \A p, q \in Readers :
    p # q /\ p[1] = q[1] =>
      \A k \in (T(p[1]) + 1) .. 4 :
        k <= calls[p] /\ k <= calls[q] => sel[p][k] # sel[q][k]
\* Two readers get different sites for one surplus ordinal.
SurplusAlwaysShared ==
  \A p, q \in Readers :
    p # q /\ p[1] = q[1] =>
      \A k \in (T(p[1]) + 1) .. 4 :
        k <= calls[p] /\ k <= calls[q] => sel[p][k] = sel[q][k]
\* The alternate has no second surplus reader for X. Witness each route
\* separately on X, rather than borrowing the neighboring x's surplus.
NoXReservedSurplus == Len(buf[1]) <= T(1)
NoXFastSurplus ==
  \A p \in Readers : p[1] = 1 =>
    \A k \in (T(1) + 1) .. calls[p] : sel[p][k] # Fast(p, k)

=============================================================================
