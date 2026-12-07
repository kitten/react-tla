----------------------- MODULE FlightPublicationBlocks -----------------------
\* LLP 0151: several publication blocks of LLP 0146 in one regular word, as
\* the record yields of a generator give them. Each element of Spans is
\* 100 * first entry + owner entry of one block. Every block is pushed by one
\* synchronous job with no flush, pipe, drain or user code between its pushes;
\* each entry outside the blocks is pushed by its own job. A later block can
\* be pushed while an earlier one is still queued. A pass covers only the
\* finite profiles. It is not the proof for every number of blocks or every
\* block length; the proof is LLP 0151.
EXTENDS FlightIteratorHintsFlush

CONSTANT Spans
First(b) == b \div 100
Last(b) == b % 100
ASSUME Spans \subseteq Nat /\ Spans # {}
ASSUME \A b \in Spans :
  First(b) \in NRoot + 1 .. NReg /\ Last(b) \in First(b) .. NReg
\* The blocks are disjoint.
ASSUME \A b, c \in Spans : b # c => Last(b) < First(c) \/ Last(c) < First(b)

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
=============================================================================
