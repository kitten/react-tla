---------------------- MODULE FlightSurplusLiveJoinProof ----------------------
\* LLP 0176 B9: a checked TLAPS proof that Joined of B8 holds with the live
\* count NSub in place of its transport premise. Under the live row
\* hypotheses and NReg = Done, in every state of Spec the first NSub live
\* entry rows are the pushed word and the rows of the decoded IDs are the
\* dispatched word. Checked by the historical TLAPS runner.
EXTENDS FlightSurplusDispatchBridgeProof

LB == INSTANCE FlightTransportBindingProof

\* The binding and the bound instance the same live core.
LEMMA SameSpec == BP!Spec <=> LB!Spec
BY DEF BP!Spec, LB!Spec, BP!Init, LB!Init, BP!Next, LB!Next, BP!vars, LB!vars,
  BP!StartRender, LB!StartRender, BP!Call, LB!Call, BP!RootRow, LB!RootRow,
  BP!Push, LB!Push, BP!Pipe, LB!Pipe, BP!Begin, LB!Begin,
  BP!HintEntry, LB!HintEntry, BP!HintDone, LB!HintDone,
  BP!RegEntry, LB!RegEntry, BP!RegDone, LB!RegDone, BP!End, LB!End,
  BP!Drain, LB!Drain, BP!Read, LB!Read, BP!QueueRow, LB!QueueRow,
  BP!Entry, LB!Entry, BP!Run, LB!Run, BP!After, LB!After, BP!Rets, LB!Rets,
  BP!Width, LB!Width, BP!Idle, LB!Idle, BP!FlushVars, LB!FlushVars,
  BP!Live, LB!Live, BP!Key, LB!Key, BP!Chunks, LB!Chunks, BP!Bytes, LB!Bytes,
  BP!Direct, LB!Direct, BP!HB, LB!HB, BP!PB, LB!PB, BP!RB, LB!RB,
  BP!Len100, LB!Len100, BP!Lead, LB!Lead

\* The transport state of LB is the transport state of TR.
LEMMA SameLiveTOK == ASSUME NEW n PROVE LB!TR!TOK(sub, n) = TR!TOK(sub, n)
BY DEF LB!TR!TOK, TR!TOK, LB!TR!Framed, TR!Framed, LB!TR!Whole, TR!Whole, LB!TR!Last,
  TR!Last, LB!TR!Bound, TR!Bound, LB!TR!ReadOK, TR!ReadOK, LB!TR!Chunk, TR!Chunk,
  LB!TR!Tags, TR!Tags, LB!TR!RegAt, TR!RegAt

\* Along the live Spec, with NReg = Done, the first NSub live entry rows are
\* pushed and the rows of the decoded IDs are dispatched.
THEOREM LiveJoined == ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done
  PROVE BP!Spec => [](InvOf(SubSeq(LW, 1, LB!NSub), ItAt(LB!NSub), WdAt(LB!NSub),
                            DnAt(LB!NSub), DRows))
<1>1 BP!Spec => [](\A n : TR!TOK(sub, n) =>
                     InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows))
  BY Joined
<1>2 BP!Spec => []LB!TR!TOK(sub, LB!NSub) BY SameSpec, LB!LiveBinding
<1>3 (\A n : TR!TOK(sub, n) => InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows))
     /\ LB!TR!TOK(sub, LB!NSub)
     => InvOf(SubSeq(LW, 1, LB!NSub), ItAt(LB!NSub), WdAt(LB!NSub), DnAt(LB!NSub), DRows)
  BY SameLiveTOK
<1> QED BY <1>1, <1>2, <1>3, PTL
=============================================================================
