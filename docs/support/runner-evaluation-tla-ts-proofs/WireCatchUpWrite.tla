---- MODULE WireCatchUpWrite ----
EXTENDS WireCatchUpChain, WireFlushSuccessor

USE Inst

\* The extended witness starts at the actual detached tuple, but its
\* intermediate tuples and follower post are values, not a live trace.
THEOREM DetachedWriteTupleWitness ==
  ASSUME NEW keep, Detached("imp"), keep \in BOOLEAN
  PROVE \E reg, end, idle, flow, post : V!CatchUpWriteValues(PairState, reg, end, idle, flow, keep, post)
<1>1. Detached("imp") /\ keep \in BOOLEAN OBVIOUS
<1>2. V!DetachedAt(PairState, "imp") /\ V!KeptAt(PairState)
  BY ONLY <1>1, StartScope
<1>. QED BY ONLY <1>1, <1>2, V!CatchUpWriteWitness

THEOREM WriteVocabulary ==
  /\ (V!ImportAt(PairState) <=> SImportReady)
  /\ V!ResultsAt(PairState) = Sm!Results
<1>1. V!WC(PairState)[3] = scpc /\ V!WC(PairState)[17] = simp
  BY ONLY DEF V!WC, PairState, Sm!vars, Sm!callerV
<1>2. V!WS(PairState)[5] = sph /\ V!WS(PairState)[6] = sfd /\ V!WS(PairState)[18] = sncap
  BY ONLY DEF V!WS, PairState, Sm!vars, Sm!schedV
<1>. QED BY ONLY <1>1, <1>2 DEF V!ImportAt, V!ResultsAt, SImportReady, SImportPhase, Sm!Results

THEOREM WriteValueEquation ==
  ASSUME NEW keep
  PROVE V!WriteValue(PairState, keep) = FlushImpPost(keep)
<1>1. V!WC(PairState) = Sm!callerV /\ V!WS(PairState) = Sm!schedV
      /\ V!WD(PairState) = Sm!clientV /\ V!WGh(PairState) = Sm!ghostV
      /\ PairState[2][4] = Sm!joinV
  BY ONLY DEF V!WC, V!WS, V!WD, V!WGh, PairState, Sm!vars
<1>2. [kind |-> "imp", id |-> Head(simp).id, toks |-> {}, key |-> Head(simp).ref[2]]
      = Sm!ImpRow(Head(simp))
      /\ <<<<"", Head(simp).ref>>>> = Sm!ImpJ(Head(simp))
  BY ONLY DEF Sm!ImpRow, Sm!A!Row, Sm!ImpJ
<1>. QED BY ONLY <1>1, <1>2 DEF V!WriteValue, V!WithSchedule,
    Sm!callerV, Sm!schedV, Sm!clientV, Sm!joinV, Sm!ghostV, FlushImpPost,
    ImpDest, ImpPhase, ImpSkip, ImpDrain, ImpWire, ImpIQ

\* Check the equations at the current live pair state. This does not
\* identify that state with the generated final flow tuple.
THEOREM WriteEdgeEquation ==
  ASSUME NEW keep, NEW post
  PROVE V!WriteEdge(PairState, keep, post) <=> FlushImpSuccessor(keep, post)
BY ONLY WriteVocabulary, WriteValueEquation DEF V!WriteEdge, FlushImpSuccessor

THEOREM WriteEdgeExact ==
  ASSUME NEW keep
  PROVE V!WriteEdge(PairState, keep, Sm!vars') <=> (Sm!FlushImp /\ sncap' = keep)
BY ONLY WriteEdgeEquation, FlushImpSuccessorExact

\* Projection is conditional on the real driver write at this edge.
THEOREM KeptWriteEdgeProjection ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!FlushImp, Head(bimp).ref[2] \in KK,
         V!WriteEdge(PairState, bncap', Sm!vars')
  PROVE /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
        /\ sph' = bph'
        /\ PhL => PhL'
        /\ bncap' = FALSE => sskip' = {sg[x] : x \in bskip' \cap KI}
<1>1. FlushImpSuccessor(bncap', Sm!vars') BY WriteEdgeEquation
<1>. QED BY <1>1, KeptImportSuccessorProjection

====
