---- MODULE FizzStreamLibrary ----
EXTENDS Naturals, Sequences
VARIABLES state, mode, pos
Fizz == INSTANCE FizzStreamContract WITH stream <- state, actions <- pos,
  Boundaries <- {}, MaxChunks <- 0, MaxActions <- 0
Regions == {"a","b"}
Opening == Fizz!Event("opening",{"b"})
Content == Fizz!Event("content",{"b"})
Word ==
  CASE mode = "abort" -> <<Opening, Fizz!Signal("abort"), Fizz!Event("handoff",{"b"}), Fizz!Signal("end")>>
    [] mode = "pause" -> <<Fizz!Signal("pause"), Opening, Fizz!Event("saved",{"b"}),
                            Fizz!Event("continue",{"b"}), Content, Fizz!Signal("end")>>
    [] OTHER -> <<Opening, Fizz!Event("available",{"b"}), Content, Fizz!Signal("end")>>
Init ==
  /\ mode \in {"abort","pause","live"} /\ pos = 0
  /\ state = Fizz!Initial(IF mode = "pause" THEN "prelude" ELSE "live",Regions,{"a"},TRUE)
Next == pos < Len(Word) /\ Fizz!Offer(state,Word[pos+1],state') /\ pos' = pos+1 /\ UNCHANGED mode
Spec == Init /\ [][Next]_<<state,mode,pos>>

\* @ref LLP 0077#b5
StreamOutcome ==
  /\ pos < Len(Word) => ENABLED Next
  /\ pos = 0 => ~Fizz!Allows(state,Content)
  /\ Fizz!Terminal(state) = (pos = Len(Word))
  /\ Fizz!Successful(state) = (pos = Len(Word) /\ mode # "abort")
  /\ pos = Len(Word) =>
       /\ state.shown = (IF mode = "abort" THEN {"a"} ELSE Regions)
       /\ ~Fizz!Allows(state,Fizz!Signal("end"))
====
