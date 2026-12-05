---- MODULE StreamReceipt ----
EXTENDS Naturals, Sequences
NextChunk(sent, received, chunk) ==
  /\ Len(received) < Len(sent)
  /\ chunk = sent[Len(received)+1]

Status(received, region) ==
  IF Len(received) = 0 THEN "unannounced"
  ELSE IF region \notin received[1].regions THEN "content"
  ELSE LET indices == {i \in 2..Len(received) : region \in received[i].regions}
       IN IF indices = {} THEN "waiting"
          ELSE received[CHOOSE i \in indices : TRUE].kind
====
