---------------------- MODULE FlightOrdinaryHintsFlush ----------------------
\* LLP 0142 B10: a loop-level refinement of FlightOrdinaryHints for the
\* normal family. The root render runs the hint calls and queues its rows
\* with no flush in between. Each flush starts a fresh staged view with no
\* import prefix, runs the hint loop and then the regular loop one entry per
\* step, and samples the sticky capacity flag after each entry (LLP 0135 B2,
\* LLP 0137 B2-B3). Only write-bearing entries take a host result. Rows are
\* single chunks with a byte length and a direct flag. The view has View
\* bytes. The omissions are listed in LLP 0142 B10. A pass covers only the
\* finite profiles.
EXTENDS Naturals, Sequences

CONSTANTS
  NCalls,    \* public calls of the hint site, in program order
  Repeats,   \* calls whose dedupe key an earlier call already used
  NReg,      \* regular rows of the ordinary run
  NRoot,     \* regular rows queued by the root render, the root model last
  Accepting, \* no in-loop write returns false
  View,      \* bytes of the staged view (4096 in source)
  HBytes,    \* 100 * i + the UTF-8 bytes of the hint row of call i
  HDirect,   \* calls whose hint row is a direct chunk
  RBytes,    \* 100 * k + the UTF-8 bytes of regular row k
  RDirect,   \* regular rows that are direct chunks
  Prefix     \* staged bytes before the hint loop (0: no import prefix)

ASSUME NReg \in Nat /\ NReg >= 1 /\ NRoot \in 1 .. NReg
ASSUME NCalls \in Nat /\ Repeats \subseteq 2 .. NCalls
ASSUME Accepting \in BOOLEAN /\ View \in Nat /\ View >= 2
ASSUME HDirect \subseteq 1 .. NCalls /\ RDirect \subseteq 1 .. NReg
\* A staged string row has at most View - 1 bytes (1365 units, 4095 bytes);
\* a staged regular chunk may be binary with up to View bytes.
\* A .cfg holds no tuple, so each length is written as 100 * index + bytes.
Len100(S, i) == (CHOOSE x \in S : x \div 100 = i) % 100
ASSUME View < 100 /\ HBytes \subseteq Nat /\ RBytes \subseteq Nat
ASSUME \A i \in 1 .. NCalls : \E x \in HBytes : x \div 100 = i
ASSUME \A k \in 1 .. NReg : \E x \in RBytes : x \div 100 = k
ASSUME \A x, y \in HBytes : x \div 100 = y \div 100 => x = y
ASSUME \A x, y \in RBytes : x \div 100 = y \div 100 => x = y
HB(i) == Len100(HBytes, i)
RB(k) == Len100(RBytes, k)
ASSUME \A i \in 1 .. NCalls : HB(i) \in 1 .. View - 1
ASSUME \A k \in 1 .. NReg : RB(k) \in 1 .. View
ASSUME Prefix \in 0 .. View - 1

\* The dedupe key and certificate of FlightOrdinaryHints.
Key(i) == IF i \in Repeats THEN 1 ELSE i
Cert == SelectSeq([i \in 1 .. NCalls |-> i], LAMBDA i : i \notin Repeats)

RECURSIVE SumBytes(_)
SumBytes(s) == IF s = <<>> THEN 0 ELSE HB(Head(s)) + SumBytes(Tail(s))
\* LLP 0142 B5 byte bound: no certified hint row is direct and all of them
\* fit in View - 1 bytes together. Computed from the certificate alone.
ShortHints ==
  /\ \A k \in 1 .. Len(Cert) : Cert[k] \notin HDirect
  /\ SumBytes(Cert) <= View - 1

Bytes(row) == IF row[1] = "H" THEN HB(row[2]) ELSE RB(row[2])
Direct(row) == IF row[1] = "H" THEN row[2] \in HDirect ELSE row[2] \in RDirect
RECURSIVE RowBytes(_)
RowBytes(s) == IF s = <<>> THEN 0 ELSE Bytes(Head(s)) + RowBytes(Tail(s))

VARIABLES
  pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire, rd, disp, dec,
  rendering, \* the root render is running (no flush, pipe or drain)
  fl,        \* "idle", or the loop of the running flush: "hint", "reg", "end"
  st,        \* staged byte count of the view
  cap,       \* sticky capacity flag of the running flush
  sub,       \* rows submitted by the running flush, in order
  acc,       \* bytes handed to host writes so far
  hstop      \* some hint entry sampled false
vars == <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire, rd,
          disp, dec, rendering, fl, st, cap, sub, acc, hstop>>

HPart(s) == [k \in 1 .. Len(SelectSeq(s, LAMBDA x : x[1] = "H")) |->
              SelectSeq(s, LAMBDA x : x[1] = "H")[k][2]]
RPart(s) == [k \in 1 .. Len(SelectSeq(s, LAMBDA x : x[1] = "R")) |->
              SelectSeq(s, LAMBDA x : x[1] = "R")[k][2]]
\* The abstract queues before the running flush, and its destination.
AbsHq == HPart(sub) \o hq
AbsRq == RPart(sub) \o rq
AbsDest == IF fl = "idle" THEN dest ELSE TRUE

A == INSTANCE FlightOrdinaryHints WITH
       Short <- ShortHints, Dollar <- FALSE, Late <- FALSE,
       hq <- AbsHq, rq <- AbsRq, dest <- AbsDest, touch <- 0


Live == reg < NReg

Init ==
  /\ pc = 1 /\ seen = {} /\ reg = 0 /\ ids = 0 /\ hq = <<>> /\ rq = <<>>
  /\ hpush = <<>> /\ piped = FALSE /\ dest = FALSE /\ closed = FALSE
  /\ wire = <<>> /\ rd = 0 /\ disp = <<>> /\ dec = <<>>
  /\ rendering = FALSE /\ fl = "idle" /\ st = 0 /\ cap = TRUE /\ sub = <<>>
  /\ acc = 0 /\ hstop = FALSE

Idle == fl = "idle"
FlushVars == <<fl, st, cap, sub, acc, hstop>>

\* performFirstPass runs the root task (ReactFlightServer.js:7901): the hint
\* calls, then the rows of the root walk. No flush, pipe or drain runs until
\* the render has queued its rows.
StartRender ==
  /\ ~rendering /\ pc = 1 /\ reg = 0 /\ Idle
  /\ rendering' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, FlushVars>>

Call ==
  /\ rendering /\ pc <= NCalls
  /\ pc' = pc + 1
  /\ IF Key(pc) \in seen
       THEN UNCHANGED <<seen, hq, hpush>>
       ELSE /\ seen' = seen \cup {Key(pc)}
            /\ IF Live
                 THEN hq' = Append(hq, pc) /\ hpush' = Append(hpush, pc)
                 ELSE UNCHANGED <<hq, hpush>>
  /\ UNCHANGED <<reg, ids, rq, piped, dest, closed, wire, rd, disp, dec,
                 rendering, FlushVars>>

QueueRow ==
  /\ reg' = reg + 1 /\ ids' = ids + 1 /\ rq' = Append(rq, reg + 1)

\* The root walk queues its rows after the hint site.
RootRow ==
  /\ rendering /\ pc > NCalls /\ reg < NRoot
  /\ QueueRow
  /\ rendering' = (reg + 1 < NRoot)
  /\ UNCHANGED <<pc, seen, hq, hpush, piped, dest, closed, wire, rd, disp,
                 dec, FlushVars>>

\* A later task queues one more row, outside any flush.
Push ==
  /\ ~rendering /\ Idle /\ pc > NCalls /\ NRoot <= reg /\ reg < NReg
  /\ QueueRow
  /\ UNCHANGED <<pc, seen, hq, hpush, piped, dest, closed, wire, rd, disp,
                 dec, rendering, FlushVars>>

Pipe ==
  /\ ~rendering /\ Idle /\ ~piped /\ piped' = TRUE /\ dest' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, closed, wire, rd, disp,
                 dec, rendering, FlushVars>>

\* beginWriting: a fresh view and a true flag (ReactServerStreamConfigNode.js:56).
\* The import loop submits nothing in the family; Prefix is a control.
Begin ==
  /\ ~rendering /\ Idle /\ dest /\ ~closed
  /\ hq # <<>> \/ rq # <<>> \/ reg = NReg
  /\ fl' = "hint" /\ st' = Prefix /\ cap' = TRUE /\ sub' = <<>>
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, rendering, acc, hstop>>

Rets == IF Accepting THEN {TRUE} ELSE BOOLEAN

\* Submit one entry (LLP 0137 B2-B3): the staged count after it, the bytes
\* handed to in-loop writes, and whether it makes an in-loop write.
After(row) ==
  LET b == Bytes(row) IN
  IF Direct(row) THEN <<0, st + b, TRUE>>
  ELSE IF st + b < View THEN <<st + b, 0, FALSE>>
  ELSE IF st + b = View THEN <<0, View, TRUE>>
  ELSE <<st + b - View, View, TRUE>>

Entry(row, next) ==
  LET a == After(row) IN
  /\ st' = a[1] /\ acc' = acc + a[2] /\ sub' = Append(sub, row)
  /\ \E r \in (IF a[3] THEN Rets ELSE {TRUE}) :
       /\ cap' = (cap /\ r)
       \* A false sample clears the destination and ends the loop.
       /\ IF cap /\ r THEN UNCHANGED <<dest>> /\ fl' = fl
          ELSE dest' = FALSE /\ fl' = next

HintEntry ==
  /\ fl = "hint" /\ hq # <<>>
  /\ Entry(<<"H", Head(hq)>>, "reg") /\ hq' = Tail(hq)
  /\ hstop' = (hstop \/ ~cap')
  /\ UNCHANGED <<pc, seen, reg, ids, rq, hpush, piped, closed, wire, rd, disp,
                 dec, rendering>>

HintDone ==
  /\ fl = "hint" /\ hq = <<>> /\ fl' = "reg"
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, rendering, st, cap, sub, acc, hstop>>

RegEntry ==
  /\ fl = "reg" /\ rq # <<>>
  /\ Entry(<<"R", Head(rq)>>, "end") /\ rq' = Tail(rq)
  /\ UNCHANGED <<pc, seen, reg, ids, hq, hpush, piped, closed, wire, rd, disp,
                 dec, rendering, hstop>>

RegDone ==
  /\ fl = "reg" /\ rq = <<>> /\ fl' = "end"
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, rendering, st, cap, sub, acc, hstop>>

\* completeWriting hands over the staged tail and ignores the result. The
\* close test counts regular rows and pending tasks, not hint rows, and
\* needs the destination still set (ReactFlightServer.js:8204, 8211).
End ==
  /\ fl = "end"
  /\ wire' = wire \o sub /\ acc' = acc + st /\ st' = 0 /\ sub' = <<>>
  /\ cap' = TRUE /\ fl' = "idle"
  /\ closed' = (dest /\ reg = NReg /\ rq = <<>>)
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, rd, disp, dec,
                 rendering, hstop>>

\* drain on the same writable calls startFlowing (LLP 0135 B6).
Drain ==
  /\ ~rendering /\ Idle /\ piped /\ ~dest /\ ~closed /\ dest' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, closed, wire, rd,
                 disp, dec, rendering, FlushVars>>

\* The client processes the next complete row of a finished flush.
Read ==
  /\ rd < Len(wire)
  /\ rd' = rd + 1
  /\ IF wire[rd + 1][1] = "H"
       THEN disp' = Append(disp, wire[rd + 1][2]) /\ UNCHANGED dec
       ELSE dec' = Append(dec, wire[rd + 1][2]) /\ UNCHANGED disp
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rendering, FlushVars>>

Next ==
  \/ StartRender \/ Call \/ RootRow \/ Push \/ Pipe \/ Begin \/ HintEntry
  \/ HintDone \/ RegEntry \/ RegDone \/ End \/ Drain \/ Read
Spec == Init /\ [][Next]_vars
FairSpec ==
  /\ Spec
  /\ WF_vars(StartRender) /\ WF_vars(Call) /\ WF_vars(RootRow)
  /\ WF_vars(Push) /\ WF_vars(Pipe) /\ WF_vars(Begin) /\ WF_vars(HintEntry)
  /\ WF_vars(HintDone) /\ WF_vars(RegEntry) /\ WF_vars(RegDone)
  /\ WF_vars(End) /\ WF_vars(Drain) /\ WF_vars(Read)

\* Every step is a step of FlightOrdinaryHints or a stutter of it.
\* @ref LLP 0142#b10
Refines == A!Spec

\* No flush runs inside the root render, and when the first regular row is
\* queued the hint queue already holds the certificate.
\* @ref LLP 0142#b10
RenderAtomic ==
  /\ rendering => sub = <<>> /\ wire = <<>>
  /\ reg > 0 => hpush = Cert

\* Under the byte bound no hint entry samples false.
\* @ref LLP 0142#b10
NoHintStop == ShortHints => ~hstop

\* Submitted bytes are handed over or staged, and no flush leaves bytes staged.
\* @ref LLP 0142#b10
StagedBytes ==
  /\ RowBytes(wire \o sub) = acc + st
  /\ fl = "idle" => st = 0 /\ sub = <<>>

\* A flush submits a hint prefix, then a regular prefix, and after a hint
\* stop at most one regular entry.
\* @ref LLP 0142#b10
CutShape ==
  /\ sub = [k \in 1 .. Len(HPart(sub)) |-> <<"H", HPart(sub)[k]>>]
           \o [k \in 1 .. Len(RPart(sub)) |-> <<"R", RPart(sub)[k]>>]
  /\ hq # <<>> /\ fl \in {"reg", "end"} => Len(RPart(sub)) <= 1

\* The source close test counts no hint rows, yet close follows every row.
\* @ref LLP 0142#b10
SafeClose ==
  closed =>
    /\ hpush = Cert /\ reg = NReg /\ hq = <<>> /\ rq = <<>> /\ sub = <<>>
    /\ st = 0 /\ acc = RowBytes(wire) /\ Len(wire) = Len(Cert) + NReg

\* With the byte bound or an accepting writable, every hint is dispatched
\* before the client processes a regular row.
\* @ref LLP 0142#b10
HintsFirst == ShortHints \/ Accepting => A!HintsFirst

\* Under service the request closes and the client reads to EOF.
\* @ref LLP 0142#b10
Completes == <>(closed /\ rd = Len(wire))
=============================================================================
