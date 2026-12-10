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

====
