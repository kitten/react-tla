---- MODULE ClassCommit ----
\* @ref LLP 0312#b3
WillUnmount(before, after) == before /\ ~after
DidUpdate(before, after, rendered) == before /\ after /\ rendered
====
