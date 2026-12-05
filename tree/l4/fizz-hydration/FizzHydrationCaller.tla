---- MODULE FizzHydrationCaller ----
EXTENDS FizzHydrationContract
VARIABLE pos
Regions == {"left","right"}
Word == <<ServerAction("pause",{}), ServerAction("opening",{"right"}), Consume, Attach,
          ServerAction("saved",{"right"}), ClientAction("select","right"),
          ClientAction("begin","left"), ClientAction("reuse","left"),
          ClientAction("settle","left"), ClientAction("deliver","left"),
          ServerAction("continue",{"right"}), ServerAction("content",{"right"}),
          ServerAction("end",{}), Consume, ClientAction("begin","right"),
          ClientAction("replace","right"), ClientAction("settle","right"),
          ClientAction("deliver","right"), ClientAction("deliver","left")>>
Begin ==
  /\ pairing = Initial("prelude",Regions,{"left"},TRUE,{"right"})
  /\ pos = 0 /\ actions = 0
Advance ==
  /\ pos < Len(Word) /\ Offer(pairing,Word[pos+1],pairing')
  /\ pos' = pos+1 /\ UNCHANGED actions
CallerSpec == Begin /\ [][Advance]_<<pairing,actions,pos>>

\* @ref LLP 0080#b6
CallerProgress == pos < Len(Word) => ENABLED Advance
====
