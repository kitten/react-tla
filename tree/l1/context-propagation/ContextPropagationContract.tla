---- MODULE ContextPropagationContract ----
\* A published root has a fixed provider-to-consumer assignment.
\* Only published frames are observable. A caller supplies actual versions.
EXTENDS Integers
VARIABLE visible

Empty == [id |-> 0, providers |-> <<>>, owners |-> <<>>, readings |-> <<>>]
Init == visible = Empty
Consistent(frame) ==
  /\ DOMAIN frame.owners = DOMAIN frame.readings
  /\ \A c \in DOMAIN frame.readings :
       /\ frame.owners[c] \in DOMAIN frame.providers
       /\ frame.readings[c] = frame.providers[frame.owners[c]]

Publish(frame) ==
  /\ frame.id = visible.id + 1
  /\ (visible.id # 0 => /\ frame.owners = visible.owners
                         /\ DOMAIN frame.providers = DOMAIN visible.providers)
  /\ Consistent(frame)
  /\ visible' = frame
====
