---- MODULE GeneratedRefsInput ----
EXTENDS Refs, GeneratedWords

VARIABLES word, cursor

InputInit == Init /\ word \in Words /\ cursor = 0

InputStep(symbol, imperative) ==
  CASE symbol = "mount" -> mount(IF imperative THEN "imperative" ELSE "object")
    [] symbol = "update" -> retarget("callback")
    [] symbol = "unmount" -> unmount \/ (~attached /\ UNCHANGED vars)
    [] symbol = "handle" ->
       IF kind # "imperative" \/ held = "h2"
       THEN attached /\ UNCHANGED vars
       ELSE replaceHandle("h2")

InputNext ==
  /\ cursor < Len(word)
  /\ UNCHANGED word
  /\ InputStep(word[cursor + 1], \E j \in DOMAIN word : word[j] = "handle")
  /\ cursor' = cursor + 1

NoInvalidWordCompletes == cursor < Len(word)
====
