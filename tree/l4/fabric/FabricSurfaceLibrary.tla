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
  /\ (ENABLED Next) = (Len(history) < 3)
  /\ ~Surface!Snapshot(<<"a","a">>) /\ ~Surface!Snapshot(<<"other">>)
  /\ ~ENABLED (Next /\ Len(history') # Len(history) + 1)
  /\ Len(history) <= 3
  /\ (Len(history) >= 1 => history[1] = <<"a","b">>)
  /\ (Len(history) >= 2 => history[2] = <<"b","a">>)
  /\ (Len(history) = 3 => history[3] = <<>>)
====
