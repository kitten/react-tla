---- MODULE FabricQueueContract ----
\* React Native EventQueue.cpp at react-native.sha.
EXTENDS Sequences, Naturals

NewestForTarget(queue, target) ==
  LET matches == {i \in DOMAIN queue : queue[i].target = target}
  IN CHOOSE i \in matches \cup {0} : \A j \in matches : j <= i

Enqueued(queue, event) ==
  LET i == NewestForTarget(queue, event.target)
  IN IF event.unique /\ i # 0
       THEN IF queue[i].unique /\ queue[i].kind = event.kind
            THEN [queue EXCEPT ![i] = event]
            ELSE Append(queue, event)
       ELSE Append(queue, event)

====
