---- MODULE FabricSurfaceLibrary ----
EXTENDS Naturals, Sequences
VARIABLE history
Surface == INSTANCE FabricSurfaceContract WITH Tags <- {"a","b"}
Word == <<<<"a","b">>, <<"b","a">>, <<>>>>
Init == history = <<>>
Next == Len(history) < Len(Word) /\ Surface!Replace(history,Word[Len(history)+1],history')
Spec == Init /\ [][Next]_history

\* @ref LLP 0301#b2
DirectChildren ==
  /\ (Init => history = <<>>)
  /\ Len(history) < Len(Word) => ENABLED Next
  /\ ~Surface!Snapshot(<<"a","a">>) /\ ~Surface!Snapshot(<<"other">>)
  /\ history = SubSeq(Word,1,Len(history))
====
