---------------------- MODULE FlightIteratorHintsFlush ----------------------
\* LLP 0143 B8: the loop-level refinement of LLP 0142 B10 with regular
\* header and content pairs. The hint site runs in the root render before the
\* stream start row. Later tasks push one regular entry at a time: a single
\* chunk or a text pair that is queued behind the atomic sentinel and sampled
\* once after its content (LLP 0135 B4). Each flush starts a fresh staged view
\* with no import prefix and runs the hint loop and then the regular loop one
\* entry per step (LLP 0137 B2-B3). Only write-bearing entries take a host
\* result. The wire holds chunks: H (hint row), R (single regular row), P
\* (pair header) and C (pair content). The omissions are listed in LLP 0143
\* B8. A pass covers only the finite profiles. With Gap > 0 the last Gap
\* calls run in the generator before its first suspension, after the start
\* row and before the root model row (LLP 0144).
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

ASSUME NReg \in Nat /\ NReg >= 1 /\ NRoot \in 1 .. NReg
ASSUME NCalls \in Nat /\ Repeats \subseteq 2 .. NCalls
ASSUME RPair \subseteq NRoot + 1 .. NReg
ASSUME Accepting \in BOOLEAN /\ View \in Nat /\ View >= 2
ASSUME HDirect \subseteq 1 .. NCalls /\ RDirect \subseteq 1 .. NReg
\* A .cfg holds no tuple, so each length is written as 100 * index + bytes.
Len100(S, i) == (CHOOSE x \in S : x \div 100 = i) % 100
ASSUME View < 100
ASSUME HBytes \subseteq Nat /\ PBytes \subseteq Nat /\ RBytes \subseteq Nat
ASSUME \A i \in 1 .. NCalls : \E x \in HBytes : x \div 100 = i
ASSUME \A k \in RPair : \E x \in PBytes : x \div 100 = k
ASSUME \A k \in 1 .. NReg : \E x \in RBytes : x \div 100 = k
ASSUME \A x, y \in HBytes : x \div 100 = y \div 100 => x = y
ASSUME \A x, y \in PBytes : x \div 100 = y \div 100 => x = y
ASSUME \A x, y \in RBytes : x \div 100 = y \div 100 => x = y
HB(i) == Len100(HBytes, i)
PB(k) == Len100(PBytes, k)
RB(k) == Len100(RBytes, k)
\* A header is a short staged string. A pair content can be empty (an empty
\* text yield); an empty chunk is not written. A single row is not empty.
ASSUME \A i \in 1 .. NCalls : HB(i) \in 1 .. View - 1
ASSUME \A k \in RPair : PB(k) \in 1 .. View - 1 /\ (k \in RDirect => RB(k) > 0)
ASSUME \A k \in 1 .. NReg : RB(k) \in 0 .. View /\ (k \notin RPair => RB(k) > 0)
ASSUME Prefix \in 0 .. View - 1
ASSUME Gap \in 0 .. NCalls /\ (Gap > 0 => NRoot >= 2)

\* The dedupe key and certificate of FlightOrdinaryHints.
Key(i) == IF i \in Repeats THEN 1 ELSE i
Cert == SelectSeq([i \in 1 .. NCalls |-> i], LAMBDA i : i \notin Repeats)

RECURSIVE SumBytes(_)
SumBytes(s) == IF s = <<>> THEN 0 ELSE HB(Head(s)) + SumBytes(Tail(s))
\* LLP 0142 B5 byte bound, computed from the certificate alone.
ShortHints ==
  /\ \A k \in 1 .. Len(Cert) : Cert[k] \notin HDirect
  /\ SumBytes(Cert) <= View - 1

\* The chunks of regular entry k, and the base word of LLP 0126 B2.
Chunks(k) == IF k \in RPair THEN <<<<"P", k>>, <<"C", k>>>> ELSE <<<<"R", k>>>>
RECURSIVE Word(_)
Word(n) == IF n = 0 THEN <<>> ELSE Word(n - 1) \o Chunks(n)
BaseWord == Word(NReg)

Bytes(c) ==
  CASE c[1] = "H" -> HB(c[2]) [] c[1] = "P" -> PB(c[2]) [] OTHER -> RB(c[2])
Direct(c) ==
  CASE c[1] = "H" -> c[2] \in HDirect [] c[1] = "P" -> FALSE
    [] OTHER -> c[2] \in RDirect
RECURSIVE ChunkBytes(_)
ChunkBytes(s) == IF s = <<>> THEN 0 ELSE Bytes(Head(s)) + ChunkBytes(Tail(s))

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

\* A chunk that starts a row, and the row it maps to in FlightOrdinaryHints.
Lead(c) == c[1] # "C"
Rows(s) == [k \in 1 .. Len(SelectSeq(s, Lead)) |->
             IF SelectSeq(s, Lead)[k][1] = "H"
               THEN <<"H", SelectSeq(s, Lead)[k][2]>>
               ELSE <<"R", SelectSeq(s, Lead)[k][2]>>]
HIds(s) == [k \in 1 .. Len(SelectSeq(s, LAMBDA c : c[1] = "H")) |->
             SelectSeq(s, LAMBDA c : c[1] = "H")[k][2]]
RIds(s) == [k \in 1 .. Len(SelectSeq(s, LAMBDA c : c[1] \in {"R", "P"})) |->
             SelectSeq(s, LAMBDA c : c[1] \in {"R", "P"})[k][2]]
\* The word with its hint rows erased (LLP 0143 B6).
Erase(s) == SelectSeq(s, LAMBDA c : c[1] # "H")

\* The abstract state: the queues before the running flush, rows not chunks.
\* Between the start row and the last generator call, the abstract run has
\* already made the next call and not yet queued the start row. The calls
\* are fixed, so the next call's effect is a function of the state.
InGap == rendering /\ reg = 1 /\ pc <= NCalls
Extra == IF InGap /\ Key(pc) \notin seen THEN <<pc>> ELSE <<>>
AbsPc == IF InGap THEN pc + 1 ELSE pc
AbsSeen == IF InGap THEN seen \cup {Key(pc)} ELSE seen
AbsReg == IF InGap THEN 0 ELSE reg
AbsIds == IF InGap THEN 0 ELSE ids
AbsHpush == hpush \o Extra
AbsHq == HIds(sub) \o hq \o Extra
AbsRq == IF InGap THEN <<>> ELSE RIds(sub) \o RIds(rq)
AbsDest == IF fl = "idle" THEN dest ELSE TRUE
AbsWire == Rows(wire)
AbsRd == Len(SelectSeq(SubSeq(wire, 1, rd), Lead))

A == INSTANCE FlightOrdinaryHints WITH
       Short <- ShortHints, Dollar <- FALSE, Late <- FALSE,
       pc <- AbsPc, seen <- AbsSeen, reg <- AbsReg, ids <- AbsIds,
       hpush <- AbsHpush, hq <- AbsHq, rq <- AbsRq, dest <- AbsDest, wire <- AbsWire,
       rd <- AbsRd, touch <- 0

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
FairSpec ==
  /\ Spec
  /\ WF_vars(StartRender) /\ WF_vars(Call) /\ WF_vars(RootRow)
  /\ WF_vars(Push) /\ WF_vars(Pipe) /\ WF_vars(Begin) /\ WF_vars(HintEntry)
  /\ WF_vars(HintDone) /\ WF_vars(RegEntry) /\ WF_vars(RegDone)
  /\ WF_vars(End) /\ WF_vars(Drain) /\ WF_vars(Read)

\* Every step is a step of FlightOrdinaryHints or a stutter of it, with a
\* pair as one abstract regular row.
(* @ref LLP 0143#b8
   @ref LLP 0144#b4 *)
Refines == A!Spec

(* No flush runs inside the root render. When the start row is queued the
   hint queue already holds the certificate, or, with generator calls,
   when the root model row is queued.
   @ref LLP 0143#b8
   @ref LLP 0144#b4 *)
RenderAtomic ==
  /\ rendering => sub = <<>> /\ wire = <<>>
  /\ reg > (IF Gap = 0 THEN 0 ELSE 1) => hpush = Cert

\* Under the byte bound no hint entry samples false.
\* @ref LLP 0143#b8
NoHintStop == ShortHints => ~hstop

\* Submitted bytes are handed over or staged, and no flush leaves bytes staged.
\* @ref LLP 0143#b8
StagedBytes ==
  /\ ChunkBytes(wire \o sub) = acc + st
  /\ fl = "idle" => st = 0 /\ sub = <<>>

\* A flush submits hint rows, then regular entries, and after a hint stop at
\* most one regular entry.
\* @ref LLP 0143#b8
CutShape ==
  /\ sub = [k \in 1 .. Len(HIds(sub)) |-> <<"H", HIds(sub)[k]>>]
           \o Erase(sub)
  /\ hq # <<>> /\ fl \in {"reg", "end"} => Len(RIds(sub)) <= 1

\* A pair is never cut: no content chunk waits at the queue head between
\* flushes, and every header on the wire is followed by its own content.
\* @ref LLP 0143#b4
PairAtomic ==
  /\ (Idle /\ rq # <<>>) => Head(rq)[1] # "C"
  /\ \A j \in 1 .. Len(wire \o sub) :
       (wire \o sub)[j][1] = "P" =>
         /\ j < Len(wire \o sub)
         /\ (wire \o sub)[j + 1] = <<"C", (wire \o sub)[j][2]>>

\* With the hint rows erased, the accepted word is a prefix of the base word
\* of LLP 0126 B2, and at close it is the whole base word.
\* @ref LLP 0143#b6
Erasure ==
  /\ SubSeq(BaseWord, 1, Len(Erase(wire))) = Erase(wire)
  /\ closed => Erase(wire) = BaseWord

\* The client processes the regular rows in push order, each once.
\* @ref LLP 0143#b6
RegularFifo == A!RegularFifo

\* The source close test counts no hint rows, yet close follows every row.
\* @ref LLP 0143#b7
SafeClose ==
  closed =>
    /\ hpush = Cert /\ reg = NReg /\ hq = <<>> /\ rq = <<>> /\ sub = <<>>
    /\ st = 0 /\ acc = ChunkBytes(wire)
    /\ Len(wire) = Len(Cert) + NReg + Cardinality(RPair)

\* With the byte bound or an accepting writable, every hint is dispatched
\* before the client processes the stream start row.
(* @ref LLP 0143#b5
   @ref LLP 0144#b4 *)
HintsFirst == ShortHints \/ Accepting => A!HintsFirst

\* Under service the request closes and the client reads to EOF.
\* @ref LLP 0143#b7
Completes == <>(closed /\ rd = Len(wire))
=============================================================================
