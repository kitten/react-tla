----------------------- MODULE FlightPublicationBlocks -----------------------
\* LLP 0151: several publication blocks of LLP 0146 in one regular word, as
\* the record yields of a generator give them. The authored job sequence is
\* NItems and Recs of FlightYieldCertificate. The regular entries, the pairs
\* and the blocks are derived from it: the cfg substitutes NReg and RPair of
\* FlightIteratorHintsFlush with JobNReg and JobRPair, and Spans is defined.
\* Every block is pushed by one synchronous job with no flush, pipe, drain or
\* user code between its pushes; each entry outside the blocks is pushed by
\* its own job. A later block can be pushed while an earlier one is still
\* queued. YieldRefines maps this state to the producer and decoder state of
\* FlightYieldCertificate (LLP 0151 B11).
\* YieldRefines and block invariants are checked for the fixed four-item word.
\* LLP 0151 gives source guidance. R-109 records the checked bound. The general block count and length claims remain open.
EXTENDS FlightIteratorHintsFlush, FlightYieldJobs

\* Entries 1 and 2 are the start row and the root model row. Item a has one
\* entry, a text pair, or the p pairs and the yield row of its record. The
\* last entry is the done row C.
ASSUME NRoot = 2
Stream == 1
ItemWidth(a) == IF IsRec(a) THEN P(a) + 1 ELSE 1
\* R-109 records the configured block checks. The general layout instance remains open.
Lay == INSTANCE FlightItemLayout WITH N <- NItems, Width <- ItemWidth
EStart(a) == Lay!EStart(a)
ELast(a) == IF a = NItems + 1 THEN EStart(a) ELSE EStart(a + 1) - 1
JobNReg == EStart(NItems + 1)
ItemOf(k) == CHOOSE a \in 1 .. NItems + 1 : EStart(a) <= k /\ k <= ELast(a)
IsOwner(k) == k \in 3 .. JobNReg - 1 /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
JobRPair == {k \in 3 .. JobNReg - 1 : ~IsOwner(k)}
Spans == {<<EStart(a), ELast(a)>> : a \in {a \in 1 .. NItems : IsRec(a)}}
ASSUME NReg = JobNReg /\ RPair = JobRPair
\* A definition carries a long value, so its content is not empty.
ASSUME \A b \in Spans : \A k \in b[1] .. b[2] - 1 : RB(k) > 0

First(b) == b[1]
Last(b) == b[2]
Block(b) == First(b) .. Last(b)
Defs(b) == First(b) .. Last(b) - 1

\* Some job has pushed a strict nonempty prefix of its block.
InJob == \E b \in Spans : First(b) <= reg /\ reg < Last(b)

BlocksNext == Next /\ (InJob => Push \/ Read)
BlocksSpec == Init /\ [][BlocksNext]_vars
BlocksFairSpec ==
  /\ BlocksSpec
  /\ WF_vars(StartRender) /\ WF_vars(Call) /\ WF_vars(RootRow)
  /\ WF_vars(Push) /\ WF_vars(Pipe /\ ~InJob) /\ WF_vars(Begin /\ ~InJob)
  /\ WF_vars(HintEntry) /\ WF_vars(HintDone) /\ WF_vars(RegEntry)
  /\ WF_vars(RegDone) /\ WF_vars(End) /\ WF_vars(Drain /\ ~InJob)
  /\ WF_vars(Read)

Out == wire \o sub
In(b, c) == c[1] # "H" /\ c[2] \in Block(b)
Submitted(b) == \E j \in 1 .. Len(Out) : In(b, Out[j])
Queued(b) == \E j \in 1 .. Len(rq) : In(b, rq[j])

\* The certificate row of entry k. A definition ID counts the definitions
\* pushed before it; the owner refers to the IDs of its own block.
DefIdOf(k) == 1 + Cardinality({m \in 3 .. k : m \in JobRPair /\ IsRec(ItemOf(m))})
\* A constant table, computed once: DefId(k) = DefIdOf(k) for every k.
DefIdT == [k \in 1 .. JobNReg |-> DefIdOf(k)]
DefId(k) == IF k \in 1 .. JobNReg THEN DefIdT[k] ELSE DefIdOf(k)
CRowOf(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF k = JobNReg THEN Row(Stream, "C", {}, NItems + 1, 1)
  ELSE IF k \notin 3 .. JobNReg THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ~IsRec(ItemOf(k)) THEN Row(Stream, "V", {}, ItemOf(k), Len(Chunks(k)))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k),
               Len(Chunks(k)))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Len(Chunks(k)))
\* A constant table, computed once: CRow(k) = CRowOf(k) for every k.
CRowT == [k \in 1 .. JobNReg |-> CRowOf(k)]
CRow(k) == IF k \in 1 .. JobNReg THEN CRowT[k] ELSE CRowOf(k)
CRows(s) == [j \in 1 .. Len(s) |-> CRow(s[j])]

\* The mapping. Inside a job the certificate has not run the job yet; the
\* root rows are queued in its initial state. Hint rows are erased. The
\* certificate wire is every regular entry that a flush has submitted, and
\* its queue the pushed entries of finished jobs not yet submitted. The debt
\* counts the chunks of that queue and the stop unit until C is pushed; the
\* request is closed once C is submitted or the source closes.
JobStart == CHOOSE b \in Spans : First(b) <= reg /\ reg < Last(b)
YReg == IF InJob THEN First(JobStart) - 1 ELSE IF reg < 2 THEN 2 ELSE reg
YIt == 1 + Cardinality({a \in 1 .. NItems + 1 : ELast(a) <= YReg})
YNid == 2 + Cardinality({m \in 3 .. YReg : m \in JobRPair /\ IsRec(ItemOf(m))})
SubIds == RIds(Out)
Unsub == LET sids == SubIds IN
           SelectSeq([k \in 1 .. YReg |-> k], LAMBDA k : \A j \in 1 .. Len(sids) : sids[j] # k)
YQ == CRows(Unsub)
YWire == CRows(SubIds)
RECURSIVE ChunkCount(_)
ChunkCount(s) == IF s = <<>> THEN 0 ELSE Len(Chunks(Head(s))) + ChunkCount(Tail(s))
YDebt == ChunkCount(Unsub) + (IF YReg < JobNReg THEN 1 ELSE 0)
YClosed == closed \/ \E j \in 1 .. Len(SubIds) : SubIds[j] = JobNReg
\* The client: the rows processed so far, in order.
DecRows == CRows(dec)
ItemRows == SelectSeq(DecRows, LAMBDA r : r.k \in {"V", "Y"})
YChunk == [d \in 2 .. MaxId |->
               IF \E j \in 1 .. Len(DecRows) : DecRows[j].k = "T" /\ DecRows[j].id = d
                 THEN "init" ELSE "none"]
\* A definition read twice: the certificate Read sets bad for a reused ID.
\* No cell is reserved, so the other cause of bad cannot occur here.
YBad == \E i, j \in 1 .. Len(DecRows) :
          i < j /\ DecRows[i].k = "T" /\ DecRows[j].k = "T" /\ DecRows[i].id = DecRows[j].id
\* No call is made, so the terminal cell exists only once C is read, resolved.
YDone == IF \E j \in 1 .. Len(dec) : dec[j] = JobNReg
           THEN [st |-> "resolved", rec |-> NItems + 1, lis |-> FALSE]
           ELSE [st |-> "none", rec |-> 0, lis |-> FALSE]
YCells == [c \in 1 .. Len(ItemRows) |->
               [st |-> IF ItemRows[c].k = "V" THEN "init" ELSE "resolved",
                refs |-> ItemRows[c].refs, rec |-> ItemRows[c].job, val |-> 0,
                lis |-> FALSE]]

(* No flush submits an entry of a block before that whole block is queued.
   @ref LLP 0151#b5 *)
BlocksWhole == \A b \in Spans : Submitted(b) => reg >= Last(b)

(* A flush that ends with part of a block submitted and part still queued
   took a false sample and cleared the destination.
   @ref LLP 0151#b5 *)
BlocksInteriorPressure ==
  \A b \in Spans : fl = "end" /\ Submitted(b) /\ Queued(b) => ~cap /\ ~dest

(* No close while a job runs or an entry of any block is queued.
   @ref LLP 0151#b5 *)
BlocksNoClose == InJob \/ (\E b \in Spans : Queued(b)) => ~closed

(* The client completes every definition of each block before its owner.
   @ref LLP 0151#b5 *)
OwnersAfterDefs ==
  \A b \in Spans : \A j \in 1 .. Len(dec) :
    dec[j] = Last(b) => \A d \in Defs(b) : \E i \in 1 .. j - 1 : dec[i] = d

(* Across blocks, the client completes the whole of an earlier block before
   any entry of a later one.
   @ref LLP 0151#b5 *)
BlocksInOrder ==
  \A b, c \in Spans : Last(b) < First(c) =>
    \A j \in 1 .. Len(dec) :
      dec[j] \in Block(c) => \A d \in Block(b) : \E i \in 1 .. j - 1 : dec[i] = d

Y == INSTANCE FlightYieldCertificate WITH
       it <- YIt, nid <- YNid, debt <- YDebt, dd <- {0}, q <- YQ,
       wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- YChunk,
       cells <- YCells, wi <- Len(ItemRows), ri <- 0, objs <- 0, bad <- YBad,
       tc <- YDone

(* Under the mapping above, every behaviour of the blocks is a behaviour of
   the safety spec of FlightYieldCertificate with demand erased: each step
   is one certificate step or a stutter. The last push of a job is the
   Yield or Return step, one regular entry moved into a flush is a Flush
   step of one row, and one regular row read is a Read step.
   @ref LLP 0151#b11 *)
YieldRefines == Y!Spec

(* The certificate invariants of B3 and B4, evaluated on the mapped state
   of every reachable block state.
   @ref LLP 0151#b11 *)
YIdsMonotone == Y!IdsMonotone

(* @ref LLP 0151#b11 *)
YOwnRefs == Y!OwnRefs

(* @ref LLP 0151#b11 *)
YDebit == Y!Debit

(* @ref LLP 0151#b11 *)
YDefsReady == Y!DefsReady

(* @ref LLP 0151#b11 *)
YCellIdentity == Y!CellIdentity

(* Under BlocksFairSpec, the mapped behaviour meets weak fairness of the
   certificate's Yield, Return, Flush and Read. FiniteProducerFair checks the
   equivalent quiescence condition using the certificate's own enabledness
   guards, without asking for a concrete successor. A pass is a checked
   obligation of the concrete fairness, not an assumption. Demand is erased,
   so its fairness is not claimed.
   @ref LLP 0151#b11 *)
YieldFair == Y!FiniteProducerFair

(* Under BlocksFairSpec, the mapped request closes, the client reads every
   accepted row and every authored item has its cell. No demand or observer
   service is asserted.
   @ref LLP 0151#b11 *)
YDrained == Y!Drained
=============================================================================
