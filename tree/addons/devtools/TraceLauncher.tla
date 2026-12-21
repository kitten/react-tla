---- MODULE TraceLauncher ----
EXTENDS Naturals, Sequences
CONSTANT Run
VARIABLE index
Start == index = 1
Next == index = 1 /\ index' = 2

\* @ref LLP 0328#b17
Launcher ==
  /\ Run.exits = <<0,7>>
  /\ Run.actions = <<"load","error","restart","quit">>
  /\ Run.listen = <<8999,8999,8999>>
  /\ Len(Run.pending) = 2
  /\ Run.pending[index] = IF index = 1 THEN 2 ELSE 1
====
