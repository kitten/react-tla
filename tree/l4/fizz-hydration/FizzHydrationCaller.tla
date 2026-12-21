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
CallerProgress ==
  /\ Len(Word) = 19 /\ pos \in 0..19 /\ actions = 0
  /\ (ENABLED Advance) = (pos < 19)
  /\ ~ENABLED (Advance /\ ~(pos' = 1 + pos /\ Offer(pairing, Word[pos+1], pairing')))
  /\ pairing.server.regions = {"left", "right"} /\ pairing.different = {"right"}
  /\ pairing.attached = (pos >= 4)
  /\ Len(pairing.received) = (IF pos < 3 THEN 0 ELSE IF pos < 14 THEN 1 ELSE 2)
  /\ ReceivedPrefix /\ Eligible /\ Origin /\ Settled /\ Interactive
  /\ pairing.client.wanted = (IF pos \in 6..16 THEN {"right"} ELSE {})
  /\ pairing.client.ready = (IF pos < 9 THEN {} ELSE IF pos < 17 THEN {"left"} ELSE Regions)
  /\ pairing.client.delivered = CASE pos < 10 -> <<>>
                                 [] pos < 18 -> <<"left">>
                                 [] pos = 18 -> <<"left", "right">>
                                 [] OTHER -> <<"left", "right", "left">>
  /\ (pos >= 13 => pairing.server.phase = "closed")
====
