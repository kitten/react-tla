----------------------- MODULE FlightCapturePressure -----------------------
\* LLP 0112 B13: finite ledger and regular batches under Node backpressure.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS View, FirstLedger, EdgeSize, Captures, RootSize,
          Later, Writers, ResultSize, MayFalse, Fault

VARIABLES next, ledQ, regQ, handed, wire, view, cap, falseSeen,
          dest, handler, owed, phase, origin, rows, pending,
          closed, aborted, seen

vars == <<next, ledQ, regQ, handed, wire, view, cap, falseSeen,
          dest, handler, owed, phase, origin, rows, pending,
          closed, aborted, seen>>

Batches == 1 .. (1 + Later)
LedgerCount(b) == IF b = 1 THEN FirstLedger
                  ELSE IF b - 1 <= Writers THEN 2 ELSE 0
RegularCount(b) == IF b = 1 THEN Captures + 1 ELSE 1
LedgerRows(b) == [j \in 1 .. LedgerCount(b) |-> <<b, "L", j>>]
RegularRows(b) == [j \in 1 .. RegularCount(b) |-> <<b, "R", j>>]
AllRows(b) == {LedgerRows(b)[j] : j \in 1 .. LedgerCount(b)}
              \cup {RegularRows(b)[j] : j \in 1 .. RegularCount(b)}
LedgerUpTo(b) == UNION {{LedgerRows(c)[j] : j \in 1 .. LedgerCount(c)} : c \in 1 .. b}
Tasks(bs) == (IF 1 \in bs THEN Captures + 1 ELSE 0) + Cardinality(bs \ {1})

\* Sizes are abstract bytes. First-batch edge rows alternate with unit and
\* type rows. Result rows of Promise tasks are the only non-ASCII rows:
\* "$$" plus a four-byte character of two UTF-16 units.
NonAscii(r) == r[1] > 1
Size(r) == CASE r[2] = "L" /\ r[1] = 1 /\ r[3] % 2 = 0 -> EdgeSize
             [] r[2] = "L" -> 1
             [] r[1] = 1 /\ r[3] <= Captures -> 1
             [] r[1] = 1 -> RootSize
             [] OTHER -> ResultSize
Units(r) == IF NonAscii(r) THEN Size(r) - 2 ELSE Size(r)
Long(r) == 3 * Units(r) > View
Bytes(r) == [k \in 1 .. Size(r) |-> <<r, k>>]
RECURSIVE Flat(_)
Flat(s) == IF s = <<>> THEN <<>> ELSE Head(s) \o Flat(Tail(s))
FlatRows(h) == Flat([i \in 1 .. Len(h) |-> Bytes(h[i])])
Range(s) == {s[i] : i \in 1 .. Len(s)}
Results == IF MayFalse THEN BOOLEAN ELSE {TRUE}

\* Bytes encodeInto may leave unused at the end of the view when the next
\* character does not fit. Only result rows have multi-byte characters.
Cuts(r, room) == IF NonAscii(r)
                 THEN {c \in 0 .. room : c >= room - 3}
                 ELSE {room}

\* Host calls and the remaining staged view when row r is written.
Plans(r) ==
  LET t == Bytes(r)
      room == View - Len(view)
  IN IF Long(r)
     THEN {<<IF view = <<>> THEN <<t>> ELSE <<view, t>>, <<>>>>}
     ELSE IF Size(r) <= room
     THEN LET v == view \o t
          IN {IF Len(v) = View THEN <<<<v>>, <<>>>> ELSE <<<<>>, v>>}
     ELSE {LET rest == SubSeq(t, c + 1, Size(r))
               first == view \o SubSeq(t, 1, c)
           IN IF Len(rest) = View THEN <<<<first, rest>>, <<>>>>
              ELSE <<<<first>>, rest>> : c \in Cuts(r, room)}

Init ==
  /\ next = 1 /\ ledQ = <<>> /\ regQ = <<>> /\ handed = <<>>
  /\ wire = <<>> /\ view = <<>> /\ cap = TRUE /\ falseSeen = FALSE
  /\ dest = FALSE /\ handler = FALSE /\ owed = FALSE
  /\ phase = "idle" /\ origin = "none" /\ rows = 0
  \* Every task is created in the first pass and owes one regular row.
  /\ pending = IF Fault = "debt" THEN 0 ELSE Tasks(Batches)
  /\ closed = FALSE /\ aborted = FALSE /\ seen = {}

Note(w) == seen' = seen \cup w

\* flushCompletedChunks: beginWriting when a destination is set.
StartFlush(o) ==
  /\ origin' = o /\ rows' = 0
  /\ IF dest'
     THEN /\ phase' = "ledger" /\ view' = <<>> /\ cap' = TRUE
          /\ falseSeen' = FALSE
     ELSE /\ phase' = "close"
          /\ UNCHANGED <<view, cap, falseSeen>>

\* A ping batch: retries and completion queue the batch's rows, then flush.
Batch ==
  /\ phase = "idle" /\ next \in Batches
  /\ next' = next + 1
  /\ ledQ' = ledQ \o LedgerRows(next)
  /\ regQ' = regQ \o RegularRows(next)
  /\ pending' = IF Fault = "debt" THEN pending + RegularCount(next) ELSE pending
  /\ UNCHANGED dest /\ StartFlush("batch")
  /\ UNCHANGED <<handed, wire, handler, owed, closed, aborted, seen>>

\* pipe: startFlowing, then the drain handler is installed in the same call.
Pipe ==
  /\ phase = "idle" /\ ~handler
  /\ dest' = TRUE /\ StartFlush("pipe")
  /\ UNCHANGED <<next, ledQ, regQ, handed, wire, handler, owed, pending,
                 closed, aborted, seen>>

\* A drain on the same writable calls startFlowing outside every call.
Drain ==
  /\ Fault # "nodrain"
  /\ phase = "idle" /\ handler /\ owed
  /\ owed' = FALSE
  /\ IF closed \/ dest
     THEN /\ Note(IF dest THEN {"noop-drain"} ELSE {})
          /\ UNCHANGED <<dest, phase, origin, rows, view, cap, falseSeen>>
     ELSE /\ dest' = TRUE /\ StartFlush("drain")
          /\ UNCHANGED seen
  /\ UNCHANGED <<next, ledQ, regQ, handed, wire, handler, pending,
                 closed, aborted>>

\* Hand the head row to writeChunkAndReturn. Each host call accepts its
\* bytes, even when it returns false. The capacity flag joins every result
\* of the flush. A ledger stop returns before model rows; the bypass fault
\* breaks instead. A regular stop pays the row, breaks with i past it, and
\* splices the handed prefix after the loop.
HandRow(q) ==
  LET r == Head(q)
  IN \E plan \in Plans(r) :
     \E res \in [1 .. Len(plan[1]) -> Results] :
      LET calls == plan[1]
          bad == \E i \in DOMAIN res : ~res[i]
          keep == IF Fault = "nonsticky"
                  THEN IF calls = <<>> THEN cap ELSE res[Len(calls)]
                  ELSE cap /\ ~bad
          partial == \E i \in DOMAIN calls :
                       calls[i] # Bytes(r) /\ Len(calls[i]) < View
          ledger == r[2] = "L"
          stopPhase == IF ~ledger THEN "trail"
                       ELSE IF Fault = "bypass" THEN "regular" ELSE "return"
      IN /\ handed' = handed \o <<r>>
         /\ wire' = wire \o Flat(calls)
         /\ view' = plan[2]
         /\ cap' = (cap /\ ~bad)
         /\ falseSeen' = (falseSeen \/ bad)
         /\ owed' = (owed \/ bad)
         /\ rows' = rows + 1
         /\ IF keep THEN UNCHANGED <<phase, dest>>
            ELSE /\ dest' = FALSE /\ phase' = stopPhase
         /\ IF ledger
            THEN /\ ledQ' = Tail(ledQ) /\ UNCHANGED <<regQ, pending>>
            ELSE /\ pending' = pending - 1
                 /\ regQ' = IF ~keep /\ Fault = "keephanded"
                            THEN regQ ELSE Tail(regQ)
                 /\ UNCHANGED ledQ
         /\ Note((IF partial THEN {"partial-view"} ELSE {})
                  \cup (IF ledger /\ ~keep /\ origin = "drain"
                        THEN {"resumed-ledger-stop"} ELSE {}))

LedgerStep ==
  /\ phase = "ledger" /\ ledQ # <<>> /\ HandRow(ledQ)
  /\ UNCHANGED <<next, handler, origin, closed, aborted>>

LedgerDone ==
  /\ phase = "ledger" /\ ledQ = <<>>
  /\ phase' = "regular"
  /\ UNCHANGED <<next, ledQ, regQ, handed, wire, view, cap, falseSeen,
                 dest, handler, owed, origin, rows, pending, closed,
                 aborted, seen>>

RegularStep ==
  /\ phase = "regular" /\ regQ # <<>> /\ HandRow(regQ)
  /\ UNCHANGED <<next, handler, origin, closed, aborted>>

RegularDone ==
  /\ phase = "regular" /\ regQ = <<>>
  /\ phase' = "trail"
  /\ UNCHANGED <<next, ledQ, regQ, handed, wire, view, cap, falseSeen,
                 dest, handler, owed, origin, rows, pending, closed,
                 aborted, seen>>

\* completeWriting writes the staged bytes and ignores the result, but the
\* writable still owes a drain after a false return.
Trail ==
  /\ phase \in {"trail", "return"}
  /\ \E r \in (IF view = <<>> THEN {TRUE} ELSE Results) :
       /\ wire' = wire \o view
       /\ owed' = (owed \/ ~r)
       /\ Note(IF ~r THEN {"trailing-false"} ELSE {})
  /\ view' = <<>> /\ cap' = TRUE
  /\ phase' = IF phase = "return" THEN "idle" ELSE "close"
  /\ handler' = (handler \/ (phase = "return" /\ origin = "pipe"))
  /\ UNCHANGED <<next, ledQ, regQ, handed, falseSeen, dest, origin, rows,
                 pending, closed, aborted>>

\* The close test runs with or without a destination; only the end needs one.
CloseTest ==
  /\ phase = "close"
  /\ aborted' = (aborted \/ pending = 0)
  /\ IF pending = 0 /\ dest
     THEN /\ closed' = TRUE /\ dest' = FALSE
          /\ Note(IF origin = "drain" /\ rows = 0 THEN {"close-only-drain"} ELSE {})
     ELSE UNCHANGED <<closed, dest, seen>>
  /\ phase' = "idle"
  /\ handler' = (handler \/ origin = "pipe")
  /\ UNCHANGED <<next, ledQ, regQ, handed, wire, view, cap, falseSeen,
                 owed, origin, rows, pending>>

FlushStep == LedgerStep \/ LedgerDone \/ RegularStep \/ RegularDone
             \/ Trail \/ CloseTest

Next == Batch \/ Pipe \/ Drain \/ FlushStep

\* Healthy service: pings run, the pipe happens, flushes finish and every
\* owed drain is emitted. These are premises, not source facts.
Fairness == WF_vars(Batch) /\ WF_vars(Pipe) /\ WF_vars(Drain)
            /\ WF_vars(FlushStep)

Spec == Init /\ [][Next]_vars /\ Fairness

Run == UNION {AllRows(b) : b \in 1 .. (next - 1)}
Before(l, i) == \E j \in 1 .. (i - 1) : handed[j] = l

\* @ref LLP 0112#b13
LedgerFirst ==
  \A i \in 1 .. Len(handed) :
    handed[i][2] = "R" => \A l \in LedgerUpTo(handed[i][1]) : Before(l, i)

\* @ref LLP 0112#b13
DebtExact == pending = Len(regQ) + Tasks(Batches \ (1 .. (next - 1)))

\* @ref LLP 0112#b13
NoDuplicateOrLoss ==
  /\ \A i, j \in 1 .. Len(handed) : i # j => handed[i] # handed[j]
  /\ \A i, j \in 1 .. Len(regQ) : i # j => regQ[i] # regQ[j]
  /\ Range(handed) \cap (Range(ledQ) \cup Range(regQ)) = {}
  /\ Range(handed) \cup Range(ledQ) \cup Range(regQ) = Run
  /\ wire \o view = FlatRows(handed)

\* @ref LLP 0112#b13
StopAfterFalse == phase \in {"ledger", "regular"} => ~falseSeen

\* @ref LLP 0112#b13
CloseComplete ==
  closed => /\ next = 2 + Later /\ ledQ = <<>> /\ regQ = <<>>
            /\ view = <<>> /\ wire = FlatRows(handed)

\* @ref LLP 0112#b13
NoPostClose == [][closed => UNCHANGED <<handed, wire>>]_vars

\* @ref LLP 0112#b13
EventualClose == <>closed

\* Model witnesses. A violation shows the abstract scenario is reachable in
\* this model, not that a concrete author and writable produce it.
NoResumedLedgerStop == "resumed-ledger-stop" \notin seen
NoCloseOnlyDrain == "close-only-drain" \notin seen
NoPartialView == "partial-view" \notin seen
NoNoopDrain == "noop-drain" \notin seen
NoLedgerOvertake ==
  ~\E j, k \in 1 .. Len(handed) :
     /\ j < k /\ handed[j][2] = "L" /\ handed[k][2] = "R"
     /\ handed[k][1] < handed[j][1]
=============================================================================
