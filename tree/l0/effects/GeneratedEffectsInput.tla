---- MODULE GeneratedEffectsInput ----
EXTENDS Effects, GeneratedWords

VARIABLES word, cursor

InputInit == Init /\ word \in Words /\ cursor = 0

InputStep(symbol) ==
  CASE symbol = "mount" -> mount(1, 1, 1)
    [] symbol = "update" -> update(3 - dep0, 1, 3 - dep2)
    [] symbol = "unmount" -> unmount
    [] symbol = "flush" -> passive

InputNext ==
  /\ UNCHANGED word
  /\ IF ~arranged
     THEN /\ arrange("layout", "layout", "passive")
          /\ UNCHANGED cursor
     ELSE /\ cursor < Len(word)
          /\ InputStep(word[cursor + 1])
          /\ cursor' = cursor + 1

\* @ref LLP 0016#b6 @source DERIVED
NoInvalidWordCompletes == cursor < Len(word)
====
