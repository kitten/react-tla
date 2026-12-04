---- MODULE StoreWorkBoundary ----
EXTENDS Sequences
VARIABLES version, listening, samples

Init(initial) == version = initial /\ listening = FALSE /\ samples = <<>>
Write(value) == version' = value /\ UNCHANGED <<listening, samples>>
Clear == samples' = <<>> /\ UNCHANGED <<version, listening>>
Save(value, registered) ==
  /\ samples' = Append(samples, [value |-> value, registered |-> registered])
  /\ UNCHANGED <<version, listening>>
Activate ==
  /\ listening' = TRUE
  /\ UNCHANGED <<version, samples>>
ReviewSet ==
  { [before |-> samples[i].value, current |-> version] :
    i \in {j \in DOMAIN samples : samples[j].registered} }
Values == [i \in DOMAIN samples |-> samples[i].value]
====
