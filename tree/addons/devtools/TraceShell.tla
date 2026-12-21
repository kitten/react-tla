---- MODULE TraceShell ----
EXTENDS Naturals, Sequences
CONSTANT Shell
VARIABLE index
Start == index = 1
Next == index = 1 /\ index' = 2

\* @ref LLP 0328#b16
ShellSelection ==
  /\ Shell.order = <<"install","frontend","activate","panel">>
  /\ Shell.seen = << <<2,"old">>, <<5,"new">> >>
  /\ Len(Shell.removed) = 2
  /\ Shell.removed[index] = 0
  /\ Shell.shutdown = 1
  /\ Shell.listeners = <<0,0>>
====
