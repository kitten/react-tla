---- MODULE RefAttachmentBoundary ----
VARIABLE live, requested
vars == <<live, requested>>
Clear == "clear"
Init == live = Clear /\ requested = "none"

\* Commit owns the target from Begin through the last reader.
Request(kind) == requested' = kind /\ UNCHANGED live
Publish(id) == live' = id /\ UNCHANGED requested
Target(nodes) == IF DOMAIN nodes = {} THEN Clear ELSE nodes[1]
Replacing(nodes) == live # Target(nodes)
ReadForAttach == live
====
