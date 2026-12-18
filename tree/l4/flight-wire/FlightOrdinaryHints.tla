------------------------- MODULE FlightOrdinaryHints -------------------------
\* LLP 0142: resource hints from one synchronous hint site beside the
\* ordinary DAG on the pinned webpack Node main transport. A hint row
\* carries its call index and a regular row its push ordinal. The import,
\* ledger, debug and error queues are empty in the family. LLP 0142
\* B2-B7 give the general source argument in prose. Under finite verification these
\* checks cover fixed profiles.
EXTENDS Naturals, Sequences

CONSTANTS
  NCalls,    \* public calls of the hint site, in program order
  Repeats,   \* calls whose dedupe key an earlier call already used
  NReg,      \* regular rows of the ordinary run, at least the root model
  Accepting, \* no in-loop write returns false
  Short,     \* the hint rows meet the LLP 0137 B3 byte bound
  Dollar,    \* a hint string begins with "$" (outside the family)
  Late       \* the last call runs after the last task (outside the family)

ASSUME NReg \in Nat /\ NReg >= 1
ASSUME Accepting \in BOOLEAN /\ Short \in BOOLEAN
ASSUME Dollar \in BOOLEAN /\ Late \in BOOLEAN
ASSUME NCalls \in Nat /\ Repeats \subseteq 2 .. NCalls
ASSUME Late => NCalls >= 1

\* The dedupe key of call i. A repeat uses the key of call 1.
Key(i) == IF i \in Repeats THEN 1 ELSE i
Fresh(i) == i \notin Repeats
\* The certificate: the first call of each key, in program order.
Cert == SelectSeq([i \in 1 .. NCalls |-> i], LAMBDA i : Fresh(i))

VARIABLES
  pc,     \* next public call of the hint site
  seen,   \* the request hint set
  reg,    \* regular rows queued by the ordinary walk
  ids,    \* IDs reserved after the root
  hq,     \* hint queue
  rq,     \* regular queue
  hpush,  \* every hint row queued, in order
  piped,  \* pipe was called
  dest,   \* the request destination is set
  closed, \* the main destination was closed
  wire,   \* rows accepted by the writable, in order
  rd,     \* rows the client has processed
  disp,   \* hint dispatches on the client, in order
  dec,    \* regular rows the client has processed, in order
  touch   \* response chunk writes made by hint rows
vars == <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire, rd,
          disp, dec, touch>>

\* A task is pending until the last regular row is queued.
Live == reg < NReg

Init ==
  /\ pc = 1 /\ seen = {} /\ reg = 0 /\ ids = 0 /\ hq = <<>> /\ rq = <<>>
  /\ hpush = <<>> /\ piped = FALSE /\ dest = FALSE /\ closed = FALSE
  /\ wire = <<>> /\ rd = 0 /\ disp = <<>> /\ dec = <<>> /\ touch = 0

\* One public call. Each call runs while the root task renders, before any
\* regular row. Under Late the last call runs after the last task.
Call ==
  /\ pc <= NCalls
  /\ IF Late /\ pc = NCalls THEN reg = NReg ELSE reg = 0
  /\ pc' = pc + 1
  /\ IF Key(pc) \in seen
       THEN UNCHANGED <<seen, hq, hpush>>
       ELSE /\ seen' = seen \cup {Key(pc)}
            /\ IF Live
                 THEN hq' = Append(hq, pc) /\ hpush' = Append(hpush, pc)
                 ELSE UNCHANGED <<hq, hpush>>
  /\ UNCHANGED <<reg, ids, rq, piped, dest, closed, wire, rd, disp, dec, touch>>

\* The ordinary walk queues a regular row with its own reservation.
Push ==
  /\ reg < NReg
  /\ pc > NCalls \/ (Late /\ pc = NCalls)
  /\ reg' = reg + 1 /\ ids' = ids + 1 /\ rq' = Append(rq, reg + 1)
  /\ UNCHANGED <<pc, seen, hq, hpush, piped, dest, closed, wire, rd, disp,
                 dec, touch>>

Pipe ==
  /\ ~piped /\ piped' = TRUE /\ dest' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, closed, wire, rd, disp,
                 dec, touch>>

HRows(s) == [k \in 1 .. Len(s) |-> <<"H", s[k]>>]
RRows(s) == [k \in 1 .. Len(s) |-> <<"R", s[k]>>]
\* 0 is no false sample; k > 0 is the first false sample on entry k.
HStops == IF Accepting \/ Short THEN {0} ELSE 0 .. Len(hq)
RStops == IF Accepting THEN {0} ELSE 0 .. Len(rq)

\* One flush: the hint loop, then the regular loop (LLP 0135 B2).
Flush ==
  /\ dest /\ ~closed
  /\ hq # <<>> \/ rq # <<>> \/ reg = NReg
  /\ \E h \in HStops, r \in RStops :
       IF h > 0
         THEN LET n == IF rq = <<>> THEN 0 ELSE 1 IN
              /\ wire' = wire \o HRows(SubSeq(hq, 1, h)) \o RRows(SubSeq(rq, 1, n))
              /\ hq' = SubSeq(hq, h + 1, Len(hq)) /\ rq' = SubSeq(rq, n + 1, Len(rq))
              /\ dest' = FALSE /\ UNCHANGED closed
       ELSE IF r > 0
         THEN /\ wire' = wire \o HRows(hq) \o RRows(SubSeq(rq, 1, r))
              /\ hq' = <<>> /\ rq' = SubSeq(rq, r + 1, Len(rq))
              /\ dest' = FALSE /\ UNCHANGED closed
         ELSE /\ wire' = wire \o HRows(hq) \o RRows(rq)
              /\ hq' = <<>> /\ rq' = <<>>
              /\ closed' = (reg = NReg) /\ UNCHANGED dest
  /\ UNCHANGED <<pc, seen, reg, ids, hpush, piped, rd, disp, dec, touch>>

\* A later drain on the same writable resumes flowing (LLP 0135 B6).
Drain ==
  /\ piped /\ ~dest /\ ~closed /\ dest' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, closed, wire, rd,
                 disp, dec, touch>>

\* The client processes the next complete row.
Read ==
  /\ rd < Len(wire)
  /\ rd' = rd + 1
  /\ IF wire[rd + 1][1] = "H"
       THEN /\ disp' = Append(disp, wire[rd + 1][2])
            /\ touch' = IF Dollar THEN 1 ELSE touch
            /\ UNCHANGED dec
       ELSE /\ dec' = Append(dec, wire[rd + 1][2])
            /\ UNCHANGED <<disp, touch>>
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire>>

Next == Call \/ Push \/ Pipe \/ Flush \/ Drain \/ Read
Spec == Init /\ [][Next]_vars
FairSpec ==
  /\ Spec
  /\ WF_vars(Call) /\ WF_vars(Push) /\ WF_vars(Pipe)
  /\ WF_vars(Flush) /\ WF_vars(Drain) /\ WF_vars(Read)

\* Once the program has run, the queued hint rows are the certificate.
\* @ref LLP 0142#b2
RegisteredCert == pc > NCalls => hpush = Cert

\* A hint reserves no ID.
\* @ref LLP 0142#b3
NoIdUse == ids = reg

\* A hint row writes no response chunk.
\* @ref LLP 0142#b4
NoSlotWrite == touch = 0

\* Dispatches follow the certificate, each once.
\* @ref LLP 0142#b5
DispatchFifo ==
  /\ Len(disp) <= Len(Cert)
  /\ \A k \in 1 .. Len(disp) : disp[k] = Cert[k]

\* With the byte bound or an accepting writable, every hint is dispatched
\* before the client processes a regular row.
\* @ref LLP 0142#b5
HintsFirst == dec # <<>> => disp = Cert

\* Regular rows reach the client in push order, each once.
\* @ref LLP 0142#b6
RegularFifo == \A k \in 1 .. Len(dec) : dec[k] = k

\* Close follows every queued row.
\* @ref LLP 0142#b7
CloseAfterHints == closed => hq = <<>> /\ rq = <<>>

\* At EOF every certified hint was dispatched and every regular row read.
\* @ref LLP 0142#b7
EofComplete == closed /\ rd = Len(wire) => disp = Cert /\ Len(dec) = NReg

\* Under service the request closes and the client reads to EOF.
\* @ref LLP 0142#b7
Completes == <>(closed /\ rd = Len(wire))
=============================================================================
