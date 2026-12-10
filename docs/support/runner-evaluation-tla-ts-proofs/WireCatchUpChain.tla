---- MODULE WireCatchUpChain ----
EXTENDS WireCatchUpSuccessor, WireCatchUpExitSuccessor, WireCatchUpFlowSuccessor

USE Inst

V == INSTANCE WireCatchUpValues WITH KK <- KK, sg <- sg, FollowerRoot <- Sm!Root

\* Bridge only the audited complete value equations. The existing exact
\* transfer theorems relate these equations to live actions under their
\* respective live guards, not to transitions in a proved behavior.
THEOREM ValueEquations ==
  ASSUME NEW post
  PROVE /\ (post = V!ImpValue(PairState) <=> ImpDoneSuccessor(post))
        /\ (post = V!RegValue(PairState) <=> RegDoneSuccessor(post))
        /\ (post = V!EndValue(PairState) <=> FlushEndSuccessor(post))
        /\ (post = V!FlowValue(PairState) <=> FlowSuccessor(post))
<1>1. V!ImpValue(PairState) = ImpDonePost
  BY ONLY DEF V!ImpValue, V!ExitValue, V!WithPair, V!WithSchedule, V!WS, V!WGh, V!WC, V!WD,
              PairState, Sm!vars, Sm!callerV, Sm!schedV, Sm!ghostV,
              ImpDonePost, ExitPost, PairPost, SchedPost
<1>2. V!RegValue(PairState) = RegDonePost /\ V!EndValue(PairState) = FlushEndPost
  BY ONLY DEF V!RegValue, V!EndValue, V!ExitValue, V!WithPair, V!WithSchedule, V!WS, V!WGh, V!WC, V!WD,
              PairState, Sm!vars, Sm!callerV, Sm!schedV, Sm!ghostV,
              RegDonePost, FlushEndPost, ExitPost, PairPost, SchedPost
<1>3. V!FlowValue(PairState) = FlowPost
  BY ONLY DEF V!FlowValue, V!WithPair, V!WithSchedule, V!WS, V!WGh, V!WC, V!WD,
              PairState, Sm!vars, Sm!schedV, Sm!ghostV, Sm!clientV, Sm!dstate,
              FlowPost, PairPost, SchedPost, FlowHeld
<1>. QED BY ONLY <1>1, <1>2, <1>3 DEF ImpDoneSuccessor, RegDoneSuccessor,
    FlushEndSuccessor, FlowSuccessor, ImpDonePost, RegDonePost, FlushEndPost,
    ExitPost, FlowPost, PairPost, SchedPost, Sm!ghostV

\* Tuple predicates retain the nonclosed, Boolean piped, and kept-head
\* conditions but do not encode the live typing or transport relation.
THEOREM StartVocabulary ==
  /\ (V!OpenAt(PairState) <=>
        (scpc = "idle" /\ sst # "closed" /\ spiped \in BOOLEAN))
  /\ (V!DetachedAt(PairState, "imp") <=>
        (scpc = "idle" /\ sst # "closed" /\ spiped \in BOOLEAN
         /\ sph = "imp" /\ ~sdest /\ ~sfd))
  /\ (V!KeptAt(PairState) <=> KeptHead)
<1>1. V!WC(PairState)[3] = scpc
  BY ONLY DEF V!WC, PairState, Sm!vars, Sm!callerV
<1>2. V!WS(PairState)[1] = sst
  BY ONLY DEF V!WS, PairState, Sm!vars, Sm!schedV
<1>3. V!WS(PairState)[3] = spiped
  BY ONLY DEF V!WS, PairState, Sm!vars, Sm!schedV
<1>4. V!WS(PairState)[5] = sph
  BY ONLY DEF V!WS, PairState, Sm!vars, Sm!schedV
<1>5. V!WS(PairState)[2] = sdest
  BY ONLY DEF V!WS, PairState, Sm!vars, Sm!schedV
<1>6. V!WS(PairState)[6] = sfd
  BY ONLY DEF V!WS, PairState, Sm!vars, Sm!schedV
<1>7. PairState[1][1][17] = bimp
  BY ONLY DEF PairState, B!vars, B!callerV
<1>8. V!WC(PairState)[17] = simp
  BY ONLY DEF V!WC, PairState, Sm!vars, Sm!callerV
<1>9. V!OpenAt(PairState) <=>
       (scpc = "idle" /\ sst # "closed" /\ spiped \in BOOLEAN)
  BY ONLY <1>1, <1>2, <1>3 DEF V!OpenAt
<1>10. V!DetachedAt(PairState, "imp") <=>
        (scpc = "idle" /\ sst # "closed" /\ spiped \in BOOLEAN
         /\ sph = "imp" /\ ~sdest /\ ~sfd)
  BY ONLY <1>4, <1>5, <1>6, <1>9 DEF V!DetachedAt
<1>11. V!KeptAt(PairState) <=> KeptHead
  BY ONLY <1>7, <1>8 DEF V!KeptAt, KeptHead
<1>. QED BY ONLY <1>9, <1>10, <1>11

THEOREM StartScope ==
  Detached("imp") <=>
    (Ty /\ WRelP /\ V!DetachedAt(PairState, "imp") /\ V!KeptAt(PairState))
BY ONLY StartVocabulary DEF Detached, Carry

\* Existence here is of values from the actual start tuple, not of
\* actual actions or a paired behavior.
THEOREM DetachedTupleWitness ==
  ASSUME Detached("imp")
  PROVE \E reg, end, idle, flow : V!CatchUpValues(PairState, reg, end, idle, flow)
<1>1. Detached("imp") OBVIOUS
<1>2. V!DetachedAt(PairState, "imp") /\ V!KeptAt(PairState)
  BY ONLY <1>1, StartScope
<1>. QED BY ONLY <1>2, V!CatchUpWitness

====
