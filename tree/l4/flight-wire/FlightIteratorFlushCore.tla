------------------------ MODULE FlightIteratorFlushCore ------------------------
\* LLP 0176 B8: the constants, variables and steps of FlightIteratorHintsFlush
\* up to Spec, with no RECURSIVE operator and no ASSUME, so the pinned prover
\* loads them. Each paragraph below is pinned by text to the live module.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS
  NCalls,    \* public calls of the hint site, in program order
  Repeats,   \* calls whose dedupe key an earlier call already used
  NReg,      \* regular entries of the base run, in push order
  NRoot,     \* regular entries queued by the root render
  RPair,     \* regular entries that are header and content pairs
  Accepting, \* no in-loop write returns false
  View,      \* bytes of the staged view (4096 in source)
  HBytes,    \* 100 * i + the UTF-8 bytes of the hint row of call i
  HDirect,   \* calls whose hint row is a direct chunk
  PBytes,    \* 100 * k + the bytes of the header of pair k
  RBytes,    \* 100 * k + the bytes of single row k or of the content of pair k
  RDirect,   \* single rows and pair contents that are direct chunks
  Prefix,    \* staged bytes before the hint loop (0: no import prefix)
  Gap        \* calls made by the generator before it first suspends

\* A .cfg holds no tuple, so each length is written as 100 * index + bytes.
Len100(S, i) == (CHOOSE x \in S : x \div 100 = i) % 100

HB(i) == Len100(HBytes, i)
PB(k) == Len100(PBytes, k)
RB(k) == Len100(RBytes, k)

Key(i) == IF i \in Repeats THEN 1 ELSE i

Chunks(k) == IF k \in RPair THEN <<<<"P", k>>, <<"C", k>>>> ELSE <<<<"R", k>>>>

Bytes(c) ==
  CASE c[1] = "H" -> HB(c[2]) [] c[1] = "P" -> PB(c[2]) [] OTHER -> RB(c[2])
Direct(c) ==
  CASE c[1] = "H" -> c[2] \in HDirect [] c[1] = "P" -> FALSE
    [] OTHER -> c[2] \in RDirect

VARIABLES
  pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire, rd, disp, dec,
  rendering, \* the root render is running (no flush, pipe or drain)
  fl,        \* "idle", or the loop of the running flush: "hint", "reg", "end"
  st,        \* staged byte count of the view
  cap,       \* sticky capacity flag of the running flush
  sub,       \* chunks submitted by the running flush, in order
  acc,       \* bytes handed to host writes so far
  hstop,     \* some hint entry sampled false
  bst,       \* ghost: staged count of the same flush with its hint rows erased
  wbdiff     \* ghost: some regular entry is write-bearing in one of the two
vars == <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire, rd,
          disp, dec, rendering, fl, st, cap, sub, acc, hstop, bst, wbdiff>>

Lead(c) == c[1] # "C"

Live == reg < NReg

Init ==
  /\ pc = 1 /\ seen = {} /\ reg = 0 /\ ids = 0 /\ hq = <<>> /\ rq = <<>>
  /\ hpush = <<>> /\ piped = FALSE /\ dest = FALSE /\ closed = FALSE
  /\ wire = <<>> /\ rd = 0 /\ disp = <<>> /\ dec = <<>>
  /\ rendering = FALSE /\ fl = "idle" /\ st = 0 /\ cap = TRUE /\ sub = <<>>
  /\ acc = 0 /\ hstop = FALSE /\ bst = 0 /\ wbdiff = FALSE

Idle == fl = "idle"
FlushVars == <<fl, st, cap, sub, acc, hstop, bst, wbdiff>>

\* performFirstPass runs the root task: the hint site at field h, then the
\* stream start row at field sequence, then the root model row.
StartRender ==
  /\ ~rendering /\ pc = 1 /\ reg = 0 /\ Idle
  /\ rendering' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, FlushVars>>

Call ==
  /\ rendering /\ pc <= NCalls
  /\ reg = (IF pc > NCalls - Gap THEN 1 ELSE 0)
  /\ pc' = pc + 1
  /\ IF Key(pc) \in seen
       THEN UNCHANGED <<seen, hq, hpush>>
       ELSE /\ seen' = seen \cup {Key(pc)}
            /\ IF Live
                 THEN hq' = Append(hq, pc) /\ hpush' = Append(hpush, pc)
                 ELSE UNCHANGED <<hq, hpush>>
  /\ UNCHANGED <<reg, ids, rq, piped, dest, closed, wire, rd, disp, dec,
                 rendering, FlushVars>>

\* queueRegularRow or queueAtomicPair: a pair enters the queue in one call.
QueueRow ==
  /\ reg' = reg + 1 /\ ids' = ids + 1 /\ rq' = rq \o Chunks(reg + 1)

RootRow ==
  /\ rendering /\ reg < NRoot
  /\ pc > (IF reg = 0 THEN NCalls - Gap ELSE NCalls)
  /\ QueueRow
  /\ rendering' = (reg + 1 < NRoot)
  /\ UNCHANGED <<pc, seen, hq, hpush, piped, dest, closed, wire, rd, disp,
                 dec, FlushVars>>

\* A later progress reaction pushes one entry, outside any flush.
Push ==
  /\ ~rendering /\ Idle /\ pc > NCalls /\ NRoot <= reg /\ reg < NReg
  /\ QueueRow
  /\ UNCHANGED <<pc, seen, hq, hpush, piped, dest, closed, wire, rd, disp,
                 dec, rendering, FlushVars>>

Pipe ==
  /\ ~rendering /\ Idle /\ ~piped /\ piped' = TRUE /\ dest' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, closed, wire, rd, disp,
                 dec, rendering, FlushVars>>

\* beginWriting: a fresh view and a true flag. Prefix is a control only.
Begin ==
  /\ ~rendering /\ Idle /\ dest /\ ~closed
  /\ hq # <<>> \/ rq # <<>> \/ reg = NReg
  /\ fl' = "hint" /\ st' = Prefix /\ cap' = TRUE /\ sub' = <<>>
  /\ bst' = Prefix
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, rendering, acc, hstop, wbdiff>>

Rets == IF Accepting THEN {TRUE} ELSE BOOLEAN

\* One chunk from staged count s (LLP 0137 B2-B3): the staged count after
\* it, the bytes handed to in-loop writes and whether it makes one.
After(s, c) ==
  LET b == Bytes(c) IN
  IF b = 0 THEN <<s, 0, FALSE>>
  ELSE IF Direct(c) THEN <<0, s + b, TRUE>>
  ELSE IF s + b < View THEN <<s + b, 0, FALSE>>
  ELSE IF s + b = View THEN <<0, View, TRUE>>
  ELSE <<s + b - View, View, TRUE>>

\* One entry of one or two chunks, sampled once after its last chunk. The
\* host result r stands for the conjunction of the results of the entry.
Run(s, cs) ==
  IF Len(cs) = 1 THEN After(s, cs[1])
  ELSE LET a1 == After(s, cs[1])
           a2 == After(a1[1], cs[2])
       IN <<a2[1], a1[2] + a2[2], a1[3] \/ a2[3]>>

Entry(cs, next) ==
  LET a == Run(st, cs) IN
  /\ st' = a[1] /\ acc' = acc + a[2] /\ sub' = sub \o cs
  /\ \E r \in (IF a[3] THEN Rets ELSE {TRUE}) :
       /\ cap' = (cap /\ r)
       /\ IF cap /\ r THEN UNCHANGED <<dest>> /\ fl' = fl
          ELSE dest' = FALSE /\ fl' = next

HintEntry ==
  /\ fl = "hint" /\ hq # <<>>
  /\ Entry(<<<<"H", Head(hq)>>>>, "reg") /\ hq' = Tail(hq)
  /\ hstop' = (hstop \/ ~cap')
  /\ UNCHANGED <<pc, seen, reg, ids, rq, hpush, piped, closed, wire, rd, disp,
                 dec, rendering, bst, wbdiff>>

HintDone ==
  /\ fl = "hint" /\ hq = <<>> /\ fl' = "reg"
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, rendering, st, cap, sub, acc, hstop, bst, wbdiff>>

\* The regular loop takes a pair as one entry (ReactFlightServer.js:8148).
Width == IF Head(rq)[1] = "P" THEN 2 ELSE 1

RegEntry ==
  /\ fl = "reg" /\ rq # <<>>
  /\ LET cs == SubSeq(rq, 1, Width)
         base == Run(bst, cs)
     IN /\ Entry(cs, "end")
        /\ rq' = SubSeq(rq, Width + 1, Len(rq))
        /\ bst' = base[1]
        /\ wbdiff' = (wbdiff \/ base[3] # Run(st, cs)[3])
  /\ UNCHANGED <<pc, seen, reg, ids, hq, hpush, piped, closed, wire, rd, disp,
                 dec, rendering, hstop>>

RegDone ==
  /\ fl = "reg" /\ rq = <<>> /\ fl' = "end"
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rd, disp, dec, rendering, st, cap, sub, acc, hstop, bst, wbdiff>>

\* completeWriting hands over the staged tail and ignores the result. The
\* close test counts regular rows and pending tasks, not hint rows, and
\* needs the destination still set.
End ==
  /\ fl = "end"
  /\ wire' = wire \o sub /\ acc' = acc + st /\ st' = 0 /\ sub' = <<>>
  /\ cap' = TRUE /\ fl' = "idle"
  /\ closed' = (dest /\ reg = NReg /\ rq = <<>>)
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, rd, disp, dec,
                 rendering, hstop, bst, wbdiff>>

Drain ==
  /\ ~rendering /\ Idle /\ piped /\ ~dest /\ ~closed /\ dest' = TRUE
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, closed, wire, rd,
                 disp, dec, rendering, FlushVars>>

\* The client processes the next complete row. A text header frames the
\* next chunk as its content (ReactFlightClient.js:6211); any other chunk
\* there is misframed, which the model records as row 0.
Read ==
  /\ rd < Len(wire) /\ Lead(wire[rd + 1])
  /\ CASE wire[rd + 1][1] = "H" ->
            /\ rd' = rd + 1 /\ disp' = Append(disp, wire[rd + 1][2])
            /\ UNCHANGED dec
       [] wire[rd + 1][1] = "R" ->
            /\ rd' = rd + 1 /\ dec' = Append(dec, wire[rd + 1][2])
            /\ UNCHANGED disp
       [] OTHER ->
            /\ rd + 2 <= Len(wire) /\ rd' = rd + 2
            /\ dec' = Append(dec, IF wire[rd + 2] = <<"C", wire[rd + 1][2]>>
                                    THEN wire[rd + 1][2] ELSE 0)
            /\ UNCHANGED disp
  /\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,
                 rendering, FlushVars>>

Next ==
  \/ StartRender \/ Call \/ RootRow \/ Push \/ Pipe \/ Begin \/ HintEntry
  \/ HintDone \/ RegEntry \/ RegDone \/ End \/ Drain \/ Read
Spec == Init /\ [][Next]_vars
=============================================================================
