------------------------ MODULE FlightPublicationBlock ------------------------
\* LLP 0146: a publication block is the regular entries BlockStart .. BlockEnd
\* that one synchronous reaction pushes, with no flush, pipe, drain or user
\* code between the pushes. The last entry is the owner and the others are
\* its definitions. BlockNext allows only a push or a client read while the
\* job is between its pushes, so it is Next of FlightIteratorHintsFlush with
\* that job made atomic. BlockStart = BlockEnd is a block of one entry. With
\* BlockEnd < NReg later entries follow the block, each pushed by its own
\* job.
\* BlockWhole and the other block properties are checked at entries 4..6.
\* LLP 0146 gives source guidance. R-109 records the checked bound. Arbitrary block lengths remain open.
EXTENDS FlightIteratorHintsFlush

CONSTANTS BlockStart, BlockEnd
ASSUME BlockStart \in NRoot + 1 .. NReg /\ BlockEnd \in BlockStart .. NReg

Block == BlockStart .. BlockEnd
Owner == BlockEnd
Defs == BlockStart .. BlockEnd - 1

\* The job has pushed a strict nonempty prefix of the block.
InJob == BlockStart <= reg /\ reg < BlockEnd

BlockNext == Next /\ (InJob => Push \/ Read)
BlockSpec == Init /\ [][BlockNext]_vars
BlockFairSpec ==
  /\ BlockSpec
  /\ WF_vars(StartRender) /\ WF_vars(Call) /\ WF_vars(RootRow)
  /\ WF_vars(Push) /\ WF_vars(Pipe /\ ~InJob) /\ WF_vars(Begin /\ ~InJob)
  /\ WF_vars(HintEntry) /\ WF_vars(HintDone) /\ WF_vars(RegEntry)
  /\ WF_vars(RegDone) /\ WF_vars(End) /\ WF_vars(Drain /\ ~InJob)
  /\ WF_vars(Read)

Out == wire \o sub
InBlock(c) == c[1] # "H" /\ c[2] \in Block
Submitted == \E j \in 1 .. Len(Out) : InBlock(Out[j])
Queued == \E j \in 1 .. Len(rq) : InBlock(rq[j])

(* No flush submits an entry of the block before the whole block is queued.
   @ref LLP 0146#b2 *)
BlockWhole == Submitted => reg >= BlockEnd

(* A flush that ends with part of the block submitted and part still queued
   took a false sample and cleared the destination: a pressure cut, never an
   empty queue.
   @ref LLP 0146#b3 *)
InteriorPressure == fl = "end" /\ Submitted /\ Queued => ~cap /\ ~dest

(* No close while the job runs or an entry of the block is queued.
   @ref LLP 0146#b4 *)
BlockNoClose == InJob \/ Queued => ~closed

(* The client completes every definition of the block before its owner.
   @ref LLP 0146#b5 *)
OwnerAfterDefs ==
  \A j \in 1 .. Len(dec) :
    dec[j] = Owner => \A d \in Defs : \E i \in 1 .. j - 1 : dec[i] = d
=============================================================================
