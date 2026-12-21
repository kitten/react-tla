---- MODULE FizzStreamLibrary ----
EXTENDS Naturals, Sequences
VARIABLES state, mode, pos
Fizz == INSTANCE FizzStreamContract WITH stream <- state, actions <- pos,
  Boundaries <- {}, MaxChunks <- 0, MaxActions <- 0
Regions == {"a","b"}
Opening == Fizz!Event("opening",{"b"})
Content == Fizz!Event("content",{"b"})
Available == Fizz!Event("available",{"b"})
PendingAbort == Fizz!Event("abort",{"b"})
Handoff == Fizz!Event("handoff",{"b"})
Aborted == mode \in {"abort","pending","resumedAbort"}
Word ==
  CASE mode = "abort" -> <<Opening, Fizz!Signal("abort"), Handoff, Fizz!Signal("end")>>
    [] mode = "pending" -> <<Opening, Available, PendingAbort, Handoff, Fizz!Signal("end")>>
    [] mode \in {"pendingPause","resumedAbort"} ->
         <<Available, Fizz!Event("pause",{"b"}), Opening, Fizz!Event("saved",{"b"}),
           Fizz!Signal("continue")>> \o
         (IF Aborted THEN <<PendingAbort, Handoff, Fizz!Signal("end")>>
                     ELSE <<Content, Fizz!Signal("end")>>)
    [] mode = "pause" -> <<Fizz!Signal("pause"), Opening, Fizz!Event("saved",{"b"}),
                            Fizz!Event("continue",{"b"}), Content, Fizz!Signal("end")>>
    [] OTHER -> <<Opening, Available, Content, Fizz!Signal("end")>>
Init ==
  /\ mode \in {"abort","pause","live","pending","pendingPause","resumedAbort"} /\ pos = 0
  /\ state = Fizz!Initial(IF mode \in {"pause","pendingPause","resumedAbort"} THEN "prelude" ELSE "live",Regions,{"a"},TRUE)
Next == pos < Len(Word) /\ Fizz!Offer(state,Word[pos+1],state') /\ pos' = pos+1 /\ UNCHANGED mode
Spec == Init /\ [][Next]_<<state,mode,pos>>

\* @ref LLP 0077#b5
StreamOutcome ==
  /\ pos < Len(Word) => ENABLED Next
  /\ pos = 0 => ~Fizz!Allows(state,Content)
  /\ Fizz!Terminal(state) = (pos = Len(Word))
  /\ Fizz!Successful(state) = (pos = Len(Word) /\ ~Aborted)
  /\ ("b" \in state.shown \/ state.stopped \/ state.paused) => ~Fizz!Allows(state,PendingAbort)
  /\ (state.stopped \/ state.paused) => ~Fizz!Allows(state,Content)
  /\ pos = Len(Word) =>
       /\ state.shown = (IF Aborted THEN {"a"} ELSE Regions)
       /\ ~Fizz!Allows(state,Fizz!Signal("end"))
====
