---- MODULE DOMDispatchContract ----
EXTENDS Sequences, Naturals

ReversePath(path) == [i \in 1..Len(path) |-> path[Len(path) - i + 1]]

(* Each route is a target-to-outermost host path after container matching.
   Native wrappers are supplied in browser delivery order. *)
Route(container, targetContainer, path, portalAncestors, bridges) ==
  CASE container = targetContainer -> path
    [] container \in portalAncestors -> <<>>
    [] container \in DOMAIN bridges -> bridges[container]
    [] OTHER -> <<>>

Handlers(wrapper) ==
  IF wrapper.phase = "capture" THEN ReversePath(wrapper.path)
  ELSE IF wrapper.direct THEN SubSeq(wrapper.path, 1, 1)
  ELSE wrapper.path

AllowedAfterStop(wrapperIndex, stopWrapper, syntheticStopped) ==
  stopWrapper = 0 \/ (wrapperIndex = stopWrapper /\ ~syntheticStopped)
====
