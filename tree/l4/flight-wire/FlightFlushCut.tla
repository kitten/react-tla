---------------------------- MODULE FlightFlushCut ----------------------------
\* LLP 0135: cuts of the main Node Flight flush over a healthy writable.
\* Abstract model of the six main queues of flushCompletedChunks. The
\* omissions are listed in LLP 0135 Model.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS NImp, NHint, NLed, NDbg, NDbgPair, NReg, NPair, NErr, Accepting, Fault

\* Queue indices in source loop order (ReactFlightServer.js:8050-8202).
Imp == 1
Hint == 2
Led == 3
Dbg == 4
Reg == 5
Err == 6
Qs == 1 .. 6
Bound(m) == CASE m = Imp -> NImp [] m = Hint -> NHint [] m = Led -> NLed
              [] m = Dbg -> NDbg + NDbgPair [] m = Reg -> NReg + NPair [] OTHER -> NErr
\* The debug and regular loops admit atomic pairs (ReactFlightServer.js:5602).
PairBound(m) == CASE m = Dbg -> NDbgPair [] m = Reg -> NPair [] OTHER -> 0
Total == NImp + NHint + NLed + NDbg + 2 * NDbgPair + NReg + 2 * NPair + NErr
Order == IF Fault = "errfirst" THEN <<1, 2, 3, 4, 6, 5>> ELSE <<1, 2, 3, 4, 5, 6>>
NoFF == [l |-> 0, k |-> 0]
\* In-loop capacity is sticky until completeWriting (ReactServerStreamConfigNode.js:200).
Sticky == Fault # "nonsticky"
\* The host returns false only when it is not an accepting writable.
Rets == IF Accepting THEN {TRUE} ELSE BOOLEAN

VARIABLES q, n, pairs, attached, inFlush, pos, k, cap, view, hostW,
          needDrain, snap, seg, ff, ended, closed, early

vars == <<q, n, pairs, attached, inFlush, pos, k, cap, view, hostW,
          needDrain, snap, seg, ff, ended, closed, early>>

\* A row is <<queue, entry ordinal, part>>. Part 0 is a single row, parts 1
\* and 2 are the header and content of an atomic pair (ReactFlightServer.js:5602).
\* An entry is the sequence of rows that one loop iteration submits.
\* ProdDone is a producer premise, stronger than the source close test, which
\* counts no hint or ledger rows (ReactFlightServer.js:8211): every queue,
\* hint and ledger included, has had all its rows pushed. Development debug
\* rows owed but not yet queued are excluded (LLP 0135 Boundary contract).
Counted == IF Fault = "uncounted" THEN {Imp, Dbg, Reg, Err} ELSE Qs
ProdDone == \A m \in Counted : n[m] = Bound(m)

Enq(m) ==
  /\ ~inFlush /\ ~closed /\ n[m] < Bound(m)
  /\ \/ /\ n[m] - pairs[m] < Bound(m) - PairBound(m)
        /\ q' = [q EXCEPT ![m] = Append(@, <<<<m, n[m] + 1, 0>>>>)]
        /\ UNCHANGED pairs
     \/ /\ pairs[m] < PairBound(m)
        /\ q' = [q EXCEPT ![m] = Append(@, <<<<m, n[m] + 1, 1>>, <<m, n[m] + 1, 2>>>>)]
        /\ pairs' = [pairs EXCEPT ![m] = @ + 1]
  /\ n' = [n EXCEPT ![m] = @ + 1]
  /\ ended' = FALSE
  /\ UNCHANGED <<attached, inFlush, pos, k, cap, view, hostW, needDrain, snap,
                 seg, ff, closed, early>>

\* beginWriting resets the view and capacity (ReactServerStreamConfigNode.js:56).
Begin ==
  /\ inFlush' = TRUE /\ pos' = 1 /\ k' = 0 /\ cap' = TRUE /\ view' = <<>>
  /\ snap' = q /\ seg' = <<>> /\ ff' = NoFF /\ ended' = FALSE

\* A scheduled or work-completion flush runs only with the destination set.
StartFlush ==
  /\ attached /\ ~inFlush /\ ~closed
  /\ (\E m \in Qs : q[m] # <<>>) \/ ProdDone
  /\ Begin
  /\ UNCHANGED <<q, n, pairs, attached, hostW, needDrain, closed, early>>

\* drain calls startFlowing on the same writable (ReactFlightDOMServerNode.js:79,
\* ReactFlightServer.js:8357). It returns when the destination is still set.
Drain ==
  /\ needDrain /\ ~inFlush
  /\ needDrain' = FALSE
  /\ IF ~attached /\ ~closed
     THEN attached' = TRUE /\ Begin /\ UNCHANGED <<q, n, pairs, hostW, closed, early>>
     ELSE UNCHANGED <<q, n, pairs, attached, inFlush, pos, k, cap, view, hostW,
                      snap, seg, ff, ended, closed, early>>

Cur == Order[pos]

\* The current loop has no entry left.
Skip ==
  /\ inFlush /\ pos <= 6 /\ q[Cur] = <<>>
  /\ pos' = pos + 1 /\ k' = 0
  /\ UNCHANGED <<q, n, pairs, attached, inFlush, cap, view, hostW, needDrain,
                 snap, seg, ff, ended, closed, early>>

\* One loop iteration. Its rows enter the view; hw = 1 hands the view to the
\* host, which accepts it in order and returns ret. The loop samples the
\* sticky flag after the whole entry. A false sample clears the destination,
\* keeps the submitted entry and moves to the next loop with the same local
\* destination; in the ledger loop it returns (ReactFlightServer.js:8092).
Submit ==
  /\ inFlush /\ pos <= 6 /\ q[Cur] # <<>>
  /\ LET m == Cur
         e0 == Head(q[m])
     IN \E hw \in {0, 1}, ret \in Rets,
           sp \in (IF Fault = "splitpair" /\ Len(e0) = 2 THEN BOOLEAN ELSE {FALSE}) :
        LET e == IF sp THEN <<e0[1]>> ELSE e0
            v == view \o e
            inv == hw = 1 /\ Fault = "directfirst" /\ view # <<>>
            hand == IF hw = 0 THEN <<>> ELSE IF inv THEN e ELSE v
            keep == IF hw = 0 THEN v ELSE IF inv THEN view ELSE <<>>
            lost == hw = 1 /\ ~ret /\ Fault = "dropfalse"
            c == IF hw = 0 THEN cap \/ ~Sticky ELSE ret /\ (cap \/ ~Sticky)
            stop == ~c
            left == IF stop /\ Fault = "noincr" THEN q[m]
                    ELSE IF sp THEN <<<<e0[2]>>>> \o Tail(q[m]) ELSE Tail(q[m])
        IN /\ sp => stop
           /\ q' = [q EXCEPT ![m] = left]
           /\ view' = keep
           /\ hostW' = hostW \o (IF lost THEN <<>> ELSE hand)
           /\ cap' = c
           /\ seg' = seg \o e
           \* Queues of earlier loops that still hold rows queued before this flush.
           /\ early' = early \cup {<<a, m>> : a \in {x \in Qs : x < m /\ q[x] # <<>>}}
           /\ needDrain' = IF hw = 1 /\ ~ret THEN Fault # "syncdrain" ELSE needDrain
           /\ IF stop
              THEN /\ attached' = FALSE
                   /\ ff' = IF ff = NoFF THEN [l |-> m, k |-> k + 1] ELSE ff
                   /\ k' = 0
                   /\ pos' = IF m = Led /\ Fault # "ledgerbreak" THEN 8 ELSE pos + 1
              ELSE /\ k' = k + 1 /\ pos' = pos
                   /\ UNCHANGED <<attached, ff>>
  /\ UNCHANGED <<n, pairs, inFlush, snap, ended, closed>>

\* completeWriting writes the staged view and ignores its result
\* (ReactServerStreamConfigNode.js:211). After the loops, and only then, the
\* close test runs; it does not count hint or ledger rows (ReactFlightServer.js:8211).
End ==
  /\ inFlush /\ pos > 6
  /\ \E fr \in Rets :
       LET final == IF Fault = "nofinal" THEN <<>> ELSE view IN
       /\ hostW' = hostW \o final
       /\ needDrain' = IF view # <<>> /\ ~fr THEN TRUE ELSE needDrain
  /\ view' = <<>> /\ inFlush' = FALSE /\ ended' = TRUE
  /\ closed' = (pos = 7 /\ attached /\ ProdDone /\ q[Imp] = <<>> /\ q[Dbg] = <<>>
                /\ q[Reg] = <<>> /\ q[Err] = <<>>)
  /\ UNCHANGED <<q, n, pairs, attached, pos, k, cap, snap, seg, ff, early>>

Init ==
  /\ q = [m \in Qs |-> <<>>] /\ n = [m \in Qs |-> 0] /\ pairs = [m \in Qs |-> 0]
  /\ attached = TRUE /\ inFlush = FALSE /\ pos = 1 /\ k = 0 /\ cap = TRUE
  /\ view = <<>> /\ hostW = <<>> /\ needDrain = FALSE
  /\ snap = [m \in Qs |-> <<>>] /\ seg = <<>>
  /\ ff = NoFF /\ ended = FALSE /\ closed = FALSE /\ early = {}

Next == (\E m \in Qs : Enq(m)) \/ StartFlush \/ Drain \/ Skip \/ Submit \/ End

\* Producer service, flush service and the later drain are premises.
Fairness == /\ \A m \in Qs : WF_vars(Enq(m))
            /\ WF_vars(StartFlush) /\ WF_vars(Drain)
            /\ WF_vars(Skip) /\ WF_vars(Submit) /\ WF_vars(End)

Spec == Init /\ [][Next]_vars /\ Fairness

RECURSIVE Flat(_)
Flat(s) == IF s = <<>> THEN <<>> ELSE Head(s) \o Flat(Tail(s))

\* The abstract cut: whole queues before the first false sample at ff,
\* the prefix through that entry, then at most one entry per later loop,
\* and nothing after a ledger entry submitted after the stop.
LedStop == ff.l = Led \/ (ff.l < Led /\ snap[Led] # <<>>)
SubN(m) == IF ff = NoFF \/ m < ff.l THEN Len(snap[m])
           ELSE IF m = ff.l THEN ff.k
           ELSE IF m > Led /\ LedStop THEN 0
           ELSE IF snap[m] = <<>> THEN 0 ELSE 1
RECURSIVE CutFrom(_)
CutFrom(m) == IF m > 6 THEN <<>>
              ELSE Flat(SubSeq(snap[m], 1, SubN(m))) \o CutFrom(m + 1)

Proj(s, m) == LET In(x) == x[1] = m IN SelectSeq(s, In)
Succ(a, b) == IF a[3] = 1 THEN b = <<a[1], a[2], 2>>
              ELSE b[1] = a[1] /\ b[2] = a[2] + 1 /\ b[3] \in {0, 1}
\* No row of queue b is submitted while queue a still holds a row queued
\* before that flush. With QueueFifo the host accepts rows in submission order.
EdgeHolds(a, b) == <<a, b>> \notin early

\* @ref LLP 0135#b2
FlushRefines ==
  ended =>
    /\ seg = CutFrom(1)
    /\ \A m \in Qs : q[m] = SubSeq(snap[m], SubN(m) + 1, Len(snap[m]))

\* @ref LLP 0135#b3
QueueFifo ==
  \A m \in Qs : LET p == Proj(hostW, m) IN
    p # <<>> =>
      /\ p[1][2] = 1 /\ p[1][3] \in {0, 1}
      /\ \A i \in 2 .. Len(p) : Succ(p[i - 1], p[i])

\* @ref LLP 0135#b3
CloseComplete ==
  closed => Len(hostW) = Total /\ view = <<>> /\ \A m \in Qs : q[m] = <<>>

\* @ref LLP 0135#b4
PairAdjacent ==
  \A i \in 1 .. Len(hostW) : hostW[i][3] = 1 =>
    IF i < Len(hostW) THEN hostW[i + 1] = <<hostW[i][1], hostW[i][2], 2>>
    ELSE ~closed

\* @ref LLP 0135#b5
LedgerFirst == \A b \in {Dbg, Reg, Err} : EdgeHolds(Led, b)

\* Holds only with an accepting writable or a local role premise.
\* @ref LLP 0135#b5
ErrorAfterRegular == EdgeHolds(Reg, Err)

\* @ref LLP 0135#b6
EventuallyClosed == <>closed

\* Witnesses. A violation shows that the edge is not invariant in this model.
ImportFirst == \A b \in {Hint, Led, Dbg, Reg, Err} : EdgeHolds(Imp, b)
HintFirst == \A b \in {Led, Dbg, Reg, Err} : EdgeHolds(Hint, b)
DebugFirst == \A b \in {Reg, Err} : EdgeHolds(Dbg, b)
=============================================================================
